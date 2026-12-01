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
from app.models.audit import AuditLog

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
        func.sum(case((Grievance.status == "pending", 1), else_=0)).label("pending"),
        func.sum(case((Grievance.status == "in_progress", 1), else_=0)).label("in_progress"),
        func.sum(case((Grievance.status == "resolved", 1), else_=0)).label("resolved"),
        func.avg(Grievance.latitude).label("lat"),
        func.avg(Grievance.longitude).label("lng")
    )
    if department:
        query = query.filter(Grievance.department == department)

    rows = query.group_by(Grievance.district).order_by(func.count(Grievance.id).desc()).all()

    # Fetch category counts per district
    cat_query = db.query(
        Grievance.district,
        Grievance.category,
        func.count(Grievance.id).label("cat_count")
    )
    if department:
        cat_query = cat_query.filter(Grievance.department == department)
    cat_rows = cat_query.group_by(Grievance.district, Grievance.category).all()

    cats_by_dist: Dict[str, List[Dict[str, Any]]] = {}
    for cr in cat_rows:
        cats_by_dist.setdefault(cr.district, []).append({"category": cr.category, "count": cr.cat_count})
    for dist_name in cats_by_dist:
        cats_by_dist[dist_name].sort(key=lambda x: x["count"], reverse=True)

    # Fetch department counts per district
    dept_query = db.query(
        Grievance.district,
        Grievance.department,
        func.count(Grievance.id).label("dept_count")
    )
    if department:
        dept_query = dept_query.filter(Grievance.department == department)
    dept_rows = dept_query.group_by(Grievance.district, Grievance.department).all()

    depts_by_dist: Dict[str, List[Dict[str, Any]]] = {}
    for dr in dept_rows:
        depts_by_dist.setdefault(dr.district, []).append({"department": dr.department, "count": dr.dept_count})
    for dist_name in depts_by_dist:
        depts_by_dist[dist_name].sort(key=lambda x: x["count"], reverse=True)

    result = []
    for r in rows:
        recurring = int(r.recurring or 0)
        pending = int(r.pending or 0)
        in_progress = int(r.in_progress or 0)
        resolved = int(r.resolved or 0)
        rec_rate = round((recurring / r.total * 100.0), 1) if r.total > 0 else 0.0

        # 4-tier visual risk classification aligned with map legend
        if rec_rate >= 90.0 or (rec_rate >= 82.0 and pending >= 30):
            risk_level = "Critical"
        elif rec_rate >= 78.0:
            risk_level = "High"
        elif rec_rate >= 55.0:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        result.append({
            "district": r.district,
            "total": r.total,
            "recurring": recurring,
            "pending": pending,
            "in_progress": in_progress,
            "resolved": resolved,
            "lat": round(float(r.lat), 5) if r.lat is not None else None,
            "lng": round(float(r.lng), 5) if r.lng is not None else None,
            "recurrence_rate": rec_rate,
            "risk_level": risk_level,
            "top_categories": cats_by_dist.get(r.district, [])[:4],
            "departments": depts_by_dist.get(r.district, [])[:5],
            "has_data": True
        })
    return result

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

@router.get("/activities")
def get_recent_activities(limit: int = 8, db: Session = Depends(get_db)):
    """Returns real recent operational audit & grievance activities from DB."""
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(limit).all()
    activities = [
        {
            "id": f"audit-{log.id}",
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "actor": log.user_email or "System",
            "details": log.details or log.action.replace("_", " ").title(),
            "timestamp": log.timestamp.strftime("%d %b %Y, %H:%M") if log.timestamp else ""
        }
        for log in logs
    ]
    if len(activities) < 4:
        # Supplement with real recent grievance filings from DB
        recent_g = db.query(Grievance).order_by(Grievance.submission_date.desc()).limit(limit - len(activities)).all()
        for g in recent_g:
            activities.append({
                "id": f"grv-{g.id}",
                "action": "GRIEVANCE_FILED",
                "entity_type": "GRIEVANCE",
                "entity_id": g.grievance_id,
                "actor": g.district,
                "details": f"{g.title} ({g.department})",
                "timestamp": g.submission_date.strftime("%d %b %Y, %H:%M") if g.submission_date else ""
            })
    return activities
