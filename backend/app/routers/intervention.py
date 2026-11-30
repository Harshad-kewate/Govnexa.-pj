from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.intervention import Intervention, InterventionUpdate
from app.models.recommendation import PreventiveRecommendation
from app.models.audit import AuditLog
from app.schemas.intervention import (
    InterventionResponse,
    InterventionWithHistoryResponse,
    InterventionCreate,
    InterventionUpdateCreate,
    InterventionUpdateResponse
)
from app.services.auth import get_current_user, require_role
from app.services.impact_service import impact_service
from app.models.user import User

router = APIRouter(prefix="/interventions", tags=["Intervention Management"])

@router.get("", response_model=List[InterventionResponse])
def get_interventions(
    department: Optional[str] = None,
    district: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Intervention)
    if department:
        query = query.filter(Intervention.department == department)
    if district:
        query = query.filter(Intervention.district == district)
    if status:
        query = query.filter(Intervention.status == status)

    return query.order_by(Intervention.created_at.desc()).all()

@router.get("/{id}", response_model=InterventionWithHistoryResponse)
def get_intervention_detail(id: int, db: Session = Depends(get_db)):
    intervention = db.query(Intervention).filter(Intervention.id == id).first()
    if not intervention:
        raise HTTPException(status_code=404, detail="Intervention not found")

    # Re-calculate live impact metrics
    impact_service.evaluate_intervention_impact(db, intervention.id)

    updates = db.query(InterventionUpdate).filter(
        InterventionUpdate.intervention_id == id
    ).order_by(InterventionUpdate.created_at.desc()).all()

    return {
        "id": intervention.id,
        "intervention_id": intervention.intervention_id,
        "recommendation_id": intervention.recommendation_id,
        "title": intervention.title,
        "description": intervention.description,
        "department": intervention.department,
        "district": intervention.district,
        "target_category": intervention.target_category,
        "start_date": intervention.start_date,
        "target_end_date": intervention.target_end_date,
        "actual_end_date": intervention.actual_end_date,
        "status": intervention.status,
        "baseline_count": intervention.baseline_count,
        "post_intervention_count": intervention.post_intervention_count,
        "observed_reduction_pct": intervention.observed_reduction_pct,
        "evaluation_notes": intervention.evaluation_notes,
        "assigned_officer": intervention.assigned_officer,
        "created_by": intervention.created_by,
        "created_at": intervention.created_at,
        "updates": updates
    }

@router.post("", response_model=InterventionResponse)
def create_intervention(
    payload: InterventionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "officer"]))
):
    count = db.query(Intervention).count()
    dist_code = payload.district[:3].upper() if payload.district else "MP"
    itv_id = f"ITV-{dist_code}-{datetime.utcnow().strftime('%y%m')}-{count + 1:03d}"

    intervention = Intervention(
        intervention_id=itv_id,
        recommendation_id=payload.recommendation_id,
        title=payload.title,
        description=payload.description,
        department=payload.department,
        district=payload.district,
        target_category=payload.target_category,
        start_date=datetime.utcnow(),
        target_end_date=payload.target_end_date,
        status="in_progress",
        assigned_officer=payload.assigned_officer or current_user.full_name or current_user.email,
        created_by=current_user.full_name or current_user.email,
        evaluation_notes=payload.notes
    )
    db.add(intervention)
    db.flush()

    # Link to recommendation and mark recommendation as in_progress
    if payload.recommendation_id:
        rec = db.query(PreventiveRecommendation).filter(
            PreventiveRecommendation.id == payload.recommendation_id
        ).first()
        if rec:
            rec.status = "in_progress"

    # Add initial update entry
    initial_update = InterventionUpdate(
        intervention_id=intervention.id,
        updated_by=current_user.full_name or current_user.email,
        status_change="in_progress",
        progress_percentage=10,
        notes=f"Intervention initiated: {payload.title}"
    )
    db.add(initial_update)
    db.commit()

    # Calculate baseline
    impact_service.evaluate_intervention_impact(db, intervention.id)
    db.refresh(intervention)

    audit = AuditLog(
        user_email=current_user.email,
        action="CREATE_INTERVENTION",
        entity_type="INTERVENTION",
        entity_id=itv_id,
        details=f"Launched intervention {itv_id} for {payload.department} in {payload.district}"
    )
    db.add(audit)
    db.commit()

    return intervention

@router.post("/{id}/updates", response_model=InterventionUpdateResponse)
def add_intervention_update(
    id: int,
    payload: InterventionUpdateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "officer"]))
):
    intervention = db.query(Intervention).filter(Intervention.id == id).first()
    if not intervention:
        raise HTTPException(status_code=404, detail="Intervention not found")

    if payload.status_change:
        intervention.status = payload.status_change
        if payload.status_change == "completed":
            intervention.actual_end_date = datetime.utcnow()
            if intervention.recommendation_id:
                rec = db.query(PreventiveRecommendation).filter(
                    PreventiveRecommendation.id == intervention.recommendation_id
                ).first()
                if rec:
                    rec.status = "completed"

    update_entry = InterventionUpdate(
        intervention_id=id,
        updated_by=current_user.full_name or current_user.email,
        status_change=payload.status_change,
        progress_percentage=payload.progress_percentage,
        notes=payload.notes
    )
    db.add(update_entry)
    db.commit()
    db.refresh(update_entry)

    # Recalculate impact metrics
    impact_service.evaluate_intervention_impact(db, id)

    return update_entry
