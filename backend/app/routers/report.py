from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.grievance import Grievance
from app.models.analysis import RootCauseCluster
from app.models.intervention import Intervention
from app.models.recommendation import PreventiveRecommendation
from app.schemas.report import ReportSummaryResponse
from app.services.reporting_service import reporting_service
from app.utils.datetime_utils import utc_now

router = APIRouter(prefix="/reports", tags=["Report Generation"])

@router.get("/summary", response_model=ReportSummaryResponse)
def get_report_summary(
    department: Optional[str] = None,
    district: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Grievance)
    if department:
        query = query.filter(Grievance.department == department)
    if district:
        query = query.filter(Grievance.district == district)
    if category:
        query = query.filter(Grievance.category == category)

    total_g = query.count()
    recurring_g = query.filter(Grievance.is_recurring == True).count()
    resolved_g = query.filter(Grievance.status == "resolved").count()
    pending_g = query.filter(Grievance.status == "pending").count()
    rec_rate = (recurring_g / total_g * 100.0) if total_g > 0 else 0.0

    # Top departments
    dept_rows = db.query(
        Grievance.department,
        func.count(Grievance.id).label("total")
    ).group_by(Grievance.department).order_by(func.count(Grievance.id).desc()).limit(5).all()
    top_depts = [{"department": r.department, "count": r.total} for r in dept_rows]

    # Top districts
    dist_rows = db.query(
        Grievance.district,
        func.count(Grievance.id).label("total")
    ).group_by(Grievance.district).order_by(func.count(Grievance.id).desc()).limit(5).all()
    top_dists = [{"district": r.district, "count": r.total} for r in dist_rows]

    # Key clusters
    clusters = db.query(RootCauseCluster).order_by(RootCauseCluster.complaint_count.desc()).limit(5).all()
    key_root_causes = [
        {
            "cluster_name": c.cluster_name,
            "district": c.district,
            "complaints": c.complaint_count,
            "root_cause": c.possible_root_cause,
            "confidence": c.confidence_score
        }
        for c in clusters
    ]

    # Interventions summary
    itvs = db.query(Intervention).all()
    active_itvs = sum(1 for i in itvs if i.status == "in_progress")
    reductions = [i.observed_reduction_pct for i in itvs if i.observed_reduction_pct is not None]
    avg_reduction = round(sum(reductions) / len(reductions), 1) if reductions else 0.0

    # Recommendations summary
    recs = db.query(PreventiveRecommendation).limit(5).all()
    recommendations_summary = [
        {
            "recommendation_id": r.recommendation_id,
            "title": r.title,
            "department": r.responsible_department,
            "status": r.status,
            "priority": r.priority
        }
        for r in recs
    ]

    scope_title = f"Grievance Intelligence Report - {department or 'All Departments'} ({district or 'All Districts'})"

    return {
        "title": scope_title,
        "generated_at": utc_now(),
        "date_range": {"start": None, "end": None},
        "total_grievances": total_g,
        "recurring_grievances": recurring_g,
        "recurrence_rate_pct": round(rec_rate, 1),
        "resolved_count": resolved_g,
        "pending_count": pending_g,
        "active_interventions": active_itvs,
        "average_reduction_observed_pct": avg_reduction,
        "top_departments": top_depts,
        "top_districts": top_dists,
        "key_root_causes": key_root_causes,
        "recommendations_summary": recommendations_summary,
        "disclaimer": "DEMO DATA — SYNTHETIC RECORDS — NOT OFFICIAL CM HELPLINE DATA."
    }

@router.get("/export-csv")
def export_csv(
    report_type: str = "grievances",
    department: Optional[str] = None,
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    csv_data = reporting_service.generate_csv_report(
        db=db,
        report_type=report_type,
        department=department,
        district=district
    )
    filename = f"govnexa_{report_type}_{utc_now().strftime('%Y%m%d_%H%M')}.csv"
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/export-html")
def export_html(
    department: Optional[str] = None,
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    html_content = reporting_service.generate_executive_html_report(
        db=db,
        department=department,
        district=district
    )
    return Response(
        content=html_content,
        media_type="text/html"
    )
