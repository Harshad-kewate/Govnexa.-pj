from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, case

from app.database import get_db
from app.models.grievance import Grievance
from app.models.analysis import RootCauseCluster
from app.models.intervention import Intervention
from app.models.recommendation import PreventiveRecommendation

router = APIRouter(prefix="/dashboard", tags=["Dashboard Intelligence"])

@router.get("/kpis")
def get_kpis(
    department: Optional[str] = None,
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Grievance)
    if department:
        query = query.filter(Grievance.department == department)
    if district:
        query = query.filter(Grievance.district == district)

    total_count = query.count()
    resolved_count = query.filter(Grievance.status == "resolved").count()
    pending_count = query.filter(Grievance.status == "pending").count()
    in_progress_count = query.filter(Grievance.status == "in_progress").count()
    recurring_count = query.filter(Grievance.is_recurring == True).count()
    high_priority_count = query.filter(Grievance.priority.in_(["high", "critical"])).count()
    
    recurrence_rate = round((recurring_count / total_count * 100.0), 1) if total_count > 0 else 0.0

    itv_query = db.query(Intervention)
    if department:
        itv_query = itv_query.filter(Intervention.department == department)
    if district:
        itv_query = itv_query.filter(Intervention.district == district)
    active_interventions = itv_query.filter(Intervention.status.in_(["in_progress", "pending"])).count()
    total_interventions = itv_query.count()

    clusters_count = db.query(RootCauseCluster).count()

    return {
        "total_grievances": total_count,
        "resolved_grievances": resolved_count,
        "pending_grievances": pending_count,
        "in_progress_grievances": in_progress_count,
        "recurring_grievances": recurring_count,
        "recurrence_rate_pct": recurrence_rate,
        "high_priority_issues": high_priority_count,
        "active_interventions": active_interventions,
        "total_interventions": total_interventions,
        "root_cause_clusters": clusters_count
    }

@router.get("/trends")
def get_trends(
    department: Optional[str] = None,
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(
        func.date(Grievance.submission_date).label("date_str"),
        func.count(Grievance.id).label("total"),
        func.sum(case((Grievance.is_recurring == True, 1), else_=0)).label("recurring"),
        func.sum(case((Grievance.status == "resolved", 1), else_=0)).label("resolved")
    )
    if department:
        query = query.filter(Grievance.department == department)
    if district:
        query = query.filter(Grievance.district == district)

    rows = query.group_by("date_str").order_by("date_str").all()

    # Format into standard series
    data = []
    for r in rows:
        if r.date_str:
            data.append({
                "date": r.date_str,
                "total": r.total,
                "recurring": r.recurring or 0,
                "resolved": r.resolved or 0
            })
    return data

@router.get("/departments")
def get_department_distribution(
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(
        Grievance.department,
        func.count(Grievance.id).label("total"),
        func.sum(case((Grievance.is_recurring == True, 1), else_=0)).label("recurring"),
        func.sum(case((Grievance.status == "resolved", 1), else_=0)).label("resolved")
    )
    if district:
        query = query.filter(Grievance.district == district)

    rows = query.group_by(Grievance.department).order_by(func.count(Grievance.id).desc()).all()
    return [
        {
            "department": r.department,
            "total": r.total,
            "recurring": r.recurring or 0,
            "resolved": r.resolved or 0,
            "recurrence_rate": round(((r.recurring or 0) / r.total * 100.0), 1) if r.total > 0 else 0
        }
        for r in rows
    ]

@router.get("/districts")
def get_district_distribution(
    department: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(
        Grievance.district,
        func.count(Grievance.id).label("total"),
        func.sum(case((Grievance.is_recurring == True, 1), else_=0)).label("recurring"),
        func.avg(Grievance.latitude).label("lat"),
        func.avg(Grievance.longitude).label("lng")
    )
    if department:
        query = query.filter(Grievance.department == department)

    rows = query.group_by(Grievance.district).order_by(func.count(Grievance.id).desc()).all()
    return [
        {
            "district": r.district,
            "total": r.total,
            "recurring": r.recurring or 0,
            "lat": r.lat,
            "lng": r.lng,
            "recurrence_rate": round(((r.recurring or 0) / r.total * 100.0), 1) if r.total > 0 else 0
        }
        for r in rows
    ]

@router.get("/categories")
def get_category_distribution(
    department: Optional[str] = None,
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(
        Grievance.category,
        func.count(Grievance.id).label("total"),
        func.sum(case((Grievance.is_recurring == True, 1), else_=0)).label("recurring")
    )
    if department:
        query = query.filter(Grievance.department == department)
    if district:
        query = query.filter(Grievance.district == district)

    rows = query.group_by(Grievance.category).order_by(func.count(Grievance.id).desc()).all()
    return [
        {
            "category": r.category,
            "total": r.total,
            "recurring": r.recurring or 0
        }
        for r in rows
    ]

@router.get("/feed")
def get_intelligence_feed(db: Session = Depends(get_db)):
    """Dynamic AI Intelligence feed synthesizing patterns, hypotheses, and evidence."""
    clusters = db.query(RootCauseCluster).order_by(RootCauseCluster.complaint_count.desc()).limit(6).all()
    feed_items = []
    
    for c in clusters:
        feed_items.append({
            "id": c.id,
            "cluster_name": c.cluster_name,
            "department": c.department,
            "district": c.district,
            "category": c.category,
            "complaint_count": c.complaint_count,
            "confidence_score": c.confidence_score,
            "observed_pattern": c.observed_pattern,
            "ai_hypothesis": c.possible_root_cause,
            "validation_status": c.status,
            "timestamp": c.created_at.strftime("%d %b %Y, %H:%M")
        })
    return feed_items

@router.get("/alerts")
def get_active_alerts(db: Session = Depends(get_db)):
    """Alerts center: high-recurrence spikes, overdue issues, pending recommendations."""
    alerts = []
    
    # 1. Clusters with >= 8 recurring grievances
    high_clusters = db.query(RootCauseCluster).filter(RootCauseCluster.complaint_count >= 8).all()
    for hc in high_clusters:
        alerts.append({
            "id": f"alt-cluster-{hc.id}",
            "severity": "critical",
            "type": "RECURRENCE_SPIKE",
            "title": f"High Recurrence Spike: {hc.district} ({hc.category})",
            "message": f"{hc.complaint_count} identical grievances detected. Hypothesized Cause: {hc.possible_root_cause[:90]}...",
            "department": hc.department,
            "district": hc.district,
            "action_url": f"/analysis?cluster={hc.id}"
        })

    # 2. Critical grievances still pending
    critical_pending = db.query(Grievance).filter(
        Grievance.priority == "critical",
        Grievance.status == "pending"
    ).count()
    if critical_pending > 0:
        alerts.append({
            "id": "alt-crit-pending",
            "severity": "warning",
            "type": "CRITICAL_BACKLOG",
            "title": f"{critical_pending} Critical Grievances Pending Action",
            "message": "Immediate operational assignment required to avert public escalation.",
            "department": "Multi-Department",
            "district": "Statewide",
            "action_url": "/grievances?priority=critical&status=pending"
        })

    # 3. Recommendations pending officer review
    pending_recs = db.query(PreventiveRecommendation).filter(
        PreventiveRecommendation.status == "pending_review"
    ).count()
    if pending_recs > 0:
        alerts.append({
            "id": "alt-pending-recs",
            "severity": "info",
            "type": "RECOMMENDATION_REVIEW",
            "title": f"{pending_recs} Preventive Recommendations Awaiting Review",
            "message": "Action plans ready for departmental sign-off and intervention launch.",
            "department": "Administration",
            "district": "Statewide",
            "action_url": "/recommendations"
        })

    return alerts
