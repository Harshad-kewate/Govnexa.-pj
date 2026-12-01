from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models.grievance import Grievance
from app.models.analysis import RootCauseCluster
from app.models.intervention import Intervention
from app.models.audit import AuditLog
from app.utils.datetime_utils import utc_now
from app.schemas.grievance import (
    GrievanceCreate,
    GrievanceUpdate,
    GrievanceResponse,
    GrievanceListResponse
)
from app.services.auth import get_current_user
from app.services.notification_service import notification_service
from app.models.user import User

router = APIRouter(prefix="/grievances", tags=["Grievance Management"])

@router.get("", response_model=GrievanceListResponse)
def list_grievances(
    department: Optional[str] = None,
    district: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    is_recurring: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: str = Query("submission_date"),
    sort_order: str = Query("desc"),
    db: Session = Depends(get_db)
):
    query = db.query(Grievance)

    if department:
        query = query.filter(Grievance.department == department)
    if district:
        query = query.filter(Grievance.district == district)
    if category:
        query = query.filter(Grievance.category == category)
    if status:
        query = query.filter(Grievance.status == status)
    if priority:
        query = query.filter(Grievance.priority == priority)
    if is_recurring is not None:
        query = query.filter(Grievance.is_recurring == is_recurring)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Grievance.grievance_id.ilike(search_filter),
                Grievance.title.ilike(search_filter),
                Grievance.description.ilike(search_filter),
                Grievance.locality.ilike(search_filter)
            )
        )

    total = query.count()
    total_pages = (total + page_size - 1) // page_size

    # Sorting
    sort_column = getattr(Grievance, sort_by, Grievance.submission_date)
    if sort_order.lower() == "asc":
        query = query.order_by(sort_column.asc())
    else:
        query = query.order_by(sort_column.desc())

    offset = (page - 1) * page_size
    items = query.offset(offset).limit(page_size).all()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "items": items
    }

@router.get("/meta/options")
def get_filter_options(db: Session = Depends(get_db)):
    """Returns dynamic lists of departments, districts, and categories present in DB."""
    departments = [d[0] for d in db.query(Grievance.department).distinct().order_by(Grievance.department).all() if d[0]]
    districts = [d[0] for d in db.query(Grievance.district).distinct().order_by(Grievance.district).all() if d[0]]
    categories = [c[0] for c in db.query(Grievance.category).distinct().order_by(Grievance.category).all() if c[0]]
    statuses = ["pending", "in_progress", "resolved", "escalated"]
    priorities = ["low", "medium", "high", "critical"]

    return {
        "departments": departments,
        "districts": districts,
        "categories": categories,
        "statuses": statuses,
        "priorities": priorities
    }

@router.get("/{id}")
def get_grievance_detail(id: int, db: Session = Depends(get_db)):
    grievance = db.query(Grievance).filter(Grievance.id == id).first()
    if not grievance:
        raise HTTPException(status_code=404, detail="Grievance not found")

    # Fetch similar grievances in same cluster or same category/district
    similar_grievances = []
    if grievance.cluster_id:
        similar = db.query(Grievance).filter(
            Grievance.cluster_id == grievance.cluster_id,
            Grievance.id != grievance.id
        ).limit(5).all()
        similar_grievances = [
            {
                "id": s.id,
                "grievance_id": s.grievance_id,
                "title": s.title,
                "locality": s.locality,
                "status": s.status,
                "submission_date": s.submission_date
            }
            for s in similar
        ]
    else:
        similar = db.query(Grievance).filter(
            Grievance.district == grievance.district,
            Grievance.category == grievance.category,
            Grievance.id != grievance.id
        ).limit(5).all()
        similar_grievances = [
            {
                "id": s.id,
                "grievance_id": s.grievance_id,
                "title": s.title,
                "locality": s.locality,
                "status": s.status,
                "submission_date": s.submission_date
            }
            for s in similar
        ]

    # Fetch cluster details if linked
    cluster_info = None
    if grievance.cluster_id:
        cluster = db.query(RootCauseCluster).filter(RootCauseCluster.id == grievance.cluster_id).first()
        if cluster:
            cluster_info = {
                "id": cluster.id,
                "cluster_name": cluster.cluster_name,
                "observed_pattern": cluster.observed_pattern,
                "possible_root_cause": cluster.possible_root_cause,
                "confidence_score": cluster.confidence_score,
                "status": cluster.status
            }

    # Fetch related intervention if any
    related_intervention = None
    itv = db.query(Intervention).filter(
        Intervention.district == grievance.district,
        Intervention.target_category == grievance.category
    ).first()
    if itv:
        related_intervention = {
            "id": itv.id,
            "intervention_id": itv.intervention_id,
            "title": itv.title,
            "status": itv.status,
            "start_date": itv.start_date,
            "observed_reduction_pct": itv.observed_reduction_pct
        }

    return {
        "grievance": grievance,
        "cluster_info": cluster_info,
        "similar_grievances": similar_grievances,
        "related_intervention": related_intervention
    }

@router.post("", response_model=GrievanceResponse)
def create_grievance(
    payload: GrievanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Auto-generate grievance ID: MP-YYYYMMDD-XXXX
    count_today = db.query(Grievance).count()
    date_code = utc_now().strftime("%Y%m%d")
    gid = f"MP-{date_code}-{count_today + 1:04d}"

    grievance = Grievance(
        grievance_id=gid,
        title=payload.title,
        description=payload.description,
        department=payload.department,
        category=payload.category,
        district=payload.district,
        locality=payload.locality,
        latitude=payload.latitude,
        longitude=payload.longitude,
        submission_date=payload.submission_date or utc_now(),
        status=payload.status or "pending",
        priority=payload.priority or "medium",
        is_recurring=False,
        recurrence_count=1
    )
    db.add(grievance)
    db.commit()
    db.refresh(grievance)

    # Audit log
    audit = AuditLog(
        user_email=current_user.email,
        action="CREATE_GRIEVANCE",
        entity_type="GRIEVANCE",
        entity_id=gid,
        details=f"Created grievance {gid}: {payload.title}"
    )
    db.add(audit)
    db.commit()

    is_high_risk = (grievance.priority or "").lower() in ("high", "critical")
    notification_service.create_notification(
        db=db,
        title=f"{'High-Risk ' if is_high_risk else ''}New Grievance: {gid}",
        message=f"{grievance.title} in {grievance.district} ({grievance.department}).",
        notification_type="high_risk_grievance" if is_high_risk else "new_grievance",
        severity="warning" if is_high_risk else "info",
        target_role="all",
        related_entity_type="grievance",
        related_entity_id=str(grievance.id),
        link_url="/grievances"
    )

    return grievance

@router.patch("/{id}", response_model=GrievanceResponse)
def update_grievance(
    id: int,
    payload: GrievanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    grievance = db.query(Grievance).filter(Grievance.id == id).first()
    if not grievance:
        raise HTTPException(status_code=404, detail="Grievance not found")

    if payload.status:
        grievance.status = payload.status
        if payload.status == "resolved" and not grievance.resolution_date:
            grievance.resolution_date = utc_now()
    if payload.priority:
        grievance.priority = payload.priority
    if payload.resolution_notes is not None:
        grievance.resolution_notes = payload.resolution_notes
    if payload.officer_feedback is not None:
        grievance.officer_feedback = payload.officer_feedback
    if payload.title:
        grievance.title = payload.title
    if payload.description:
        grievance.description = payload.description

    db.commit()
    db.refresh(grievance)

    # Audit log
    audit = AuditLog(
        user_email=current_user.email,
        action="UPDATE_GRIEVANCE",
        entity_type="GRIEVANCE",
        entity_id=grievance.grievance_id,
        details=f"Updated status={payload.status}, priority={payload.priority}"
    )
    db.add(audit)
    db.commit()

    if payload.status or payload.priority:
        notification_service.create_notification(
            db=db,
            title=f"Grievance Updated: {grievance.grievance_id}",
            message=f"Status is now '{grievance.status}' ({grievance.district} - {grievance.department}).",
            notification_type="high_risk_grievance" if grievance.priority == "critical" else "new_grievance",
            severity="success" if grievance.status == "resolved" else "info",
            target_role="all",
            related_entity_type="grievance",
            related_entity_id=str(grievance.id),
            link_url="/grievances"
        )

    return grievance
