import io
import os
import csv
from datetime import datetime
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Response, status
from sqlalchemy.orm import Session
import pandas as pd

from app.config import settings
from app.database import get_db
from app.models.grievance import Grievance
from app.models.audit import AuditLog
from app.services.auth import get_current_user, require_role
from app.services.notification_service import notification_service
from app.models.user import User
from app.utils.datetime_utils import utc_now

router = APIRouter(prefix="/data", tags=["Data Import & Management"])

REQUIRED_COLUMNS = ["title", "description", "department", "category", "district"]

def validate_uploaded_csv(file: UploadFile, content: bytes):
    """Validates file extension, size limits, and sanitizes filename against path traversal."""
    sanitized_name = os.path.basename(file.filename or "")
    if not sanitized_name.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Security validation failed: Only .csv spreadsheet files are permitted."
        )

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"Uploaded file exceeds maximum permitted size of {settings.MAX_UPLOAD_SIZE_MB}MB."
        )

    if len(content.strip()) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty."
        )

    return sanitized_name

@router.get("/template")
def get_csv_template():
    """Download standard CSV template for Grievance Import."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "title", "description", "department", "category", "district",
        "locality", "latitude", "longitude", "submission_date", "priority", "status"
    ])
    writer.writerow([
        "Water supply disrupted for 3 days",
        "Pipeline leakage near Ward 12 water tank causing severe low water pressure.",
        "Public Health Engineering",
        "Water Supply",
        "Bhopal",
        "Nehru Nagar",
        "23.2599",
        "77.4126",
        utc_now().strftime("%Y-%m-%d"),
        "high",
        "pending"
    ])
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=govnexa_grievance_template.csv"}
    )

@router.post("/preview-csv")
async def preview_csv(file: UploadFile = File(...)):
    """Inspects uploaded CSV: auto-detects columns, rows preview, missing fields check."""
    content = await file.read()
    sanitized_filename = validate_uploaded_csv(file, content)

    try:
        df = pd.read_csv(io.BytesIO(content), encoding="utf-8")
    except UnicodeDecodeError:
        try:
            df = pd.read_csv(io.BytesIO(content), encoding="latin1")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse CSV file: {str(e)}")

    columns = list(df.columns)
    total_rows = len(df)
    preview_rows = df.head(5).fillna("").to_dict(orient="records")

    # Column mapping suggestions
    col_mapping = {}
    lower_cols = {c.lower().strip(): c for c in columns}
    for req in REQUIRED_COLUMNS:
        match = None
        for key, orig in lower_cols.items():
            if req in key or key in req:
                match = orig
                break
        col_mapping[req] = match

    missing_required = [req for req, mapped in col_mapping.items() if not mapped]

    return {
        "filename": sanitized_filename,
        "total_rows": total_rows,
        "detected_columns": columns,
        "suggested_mapping": col_mapping,
        "missing_required_columns": missing_required,
        "preview_data": preview_rows,
        "disclaimer": "DEMO DATA — SYNTHETIC RECORDS — NOT OFFICIAL CM HELPLINE DATA."
    }

@router.post("/import-csv")
async def import_csv(
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Form(None),  # JSON string of mapping
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "officer"]))
):
    """Imports validated CSV rows into the Grievance table."""
    content = await file.read()
    validate_uploaded_csv(file, content)

    try:
        df = pd.read_csv(io.BytesIO(content), encoding="utf-8")
    except UnicodeDecodeError:
        df = pd.read_csv(io.BytesIO(content), encoding="latin1")

    # Clean columns
    df.columns = [c.strip() for c in df.columns]
    
    # Apply mapping if provided
    import json
    mapping = {}
    if column_mapping:
        try:
            mapping = json.loads(column_mapping)
        except Exception:
            pass

    # Standardize column names
    for std_name, user_col in mapping.items():
        if user_col and user_col in df.columns:
            df.rename(columns={user_col: std_name}, inplace=True)

    # Validate required columns
    missing = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Missing required columns after mapping: {', '.join(missing)}"
        )

    # Clean & Insert records
    success_count = 0
    duplicate_count = 0
    error_count = 0
    errors = []

    count_in_db = db.query(Grievance).count()
    date_code = utc_now().strftime("%Y%m%d")

    records_to_insert = []
    for idx, row in df.iterrows():
        try:
            title = str(row.get("title", "")).strip()
            desc = str(row.get("description", "")).strip()
            dept = str(row.get("department", "")).strip()
            cat = str(row.get("category", "")).strip()
            dist = str(row.get("district", "")).strip()

            if not title or not desc or not dept or not cat or not dist:
                error_count += 1
                errors.append(f"Row {idx+1}: Missing essential fields.")
                continue

            # Check duplicate in batch
            existing = db.query(Grievance).filter(
                Grievance.title == title,
                Grievance.district == dist
            ).first()
            if existing:
                duplicate_count += 1
                continue

            gid = f"MP-{date_code}-{count_in_db + success_count + 1:04d}"
            
            # Dates
            sub_date = utc_now()
            if "submission_date" in row and pd.notna(row["submission_date"]):
                try:
                    sub_date = pd.to_datetime(row["submission_date"]).to_pydatetime()
                except Exception:
                    pass

            g = Grievance(
                grievance_id=gid,
                title=title,
                description=desc,
                department=dept,
                category=cat,
                district=dist,
                locality=str(row.get("locality", "")) if pd.notna(row.get("locality")) else None,
                latitude=float(row.get("latitude")) if pd.notna(row.get("latitude")) else None,
                longitude=float(row.get("longitude")) if pd.notna(row.get("longitude")) else None,
                submission_date=sub_date,
                status=str(row.get("status", "pending")).lower(),
                priority=str(row.get("priority", "medium")).lower(),
                is_recurring=False,
                recurrence_count=1
            )
            records_to_insert.append(g)
            success_count += 1
        except Exception as e:
            error_count += 1
            errors.append(f"Row {idx+1}: {str(e)}")

    if records_to_insert:
        db.bulk_save_objects(records_to_insert)
        db.commit()

    audit = AuditLog(
        user_email=current_user.email,
        action="IMPORT_CSV",
        entity_type="DATASET",
        entity_id=file.filename,
        details=f"Imported {success_count} records ({duplicate_count} skipped duplicates, {error_count} errors)."
    )
    db.add(audit)
    db.commit()

    if success_count > 0:
        notification_service.create_notification(
            db=db,
            title="Bulk CSV Data Import Completed",
            message=f"{success_count} new grievances imported from {file.filename} ({duplicate_count} duplicates skipped).",
            notification_type="system",
            severity="success",
            target_role="all",
            related_entity_type="system",
            related_entity_id=file.filename,
            link_url="/grievances"
        )

    return {
        "status": "success",
        "imported_records": success_count,
        "duplicate_records_skipped": duplicate_count,
        "error_records": error_count,
        "error_details": errors[:10],
        "disclaimer": "DEMO DATA — SYNTHETIC RECORDS — NOT OFFICIAL CM HELPLINE DATA."
    }
