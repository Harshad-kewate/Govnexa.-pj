from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.recommendation import PreventiveRecommendation
from app.models.audit import AuditLog
from app.utils.datetime_utils import utc_now
from app.schemas.recommendation import (
    RecommendationResponse,
    RecommendationUpdate,
    RecommendationCreate
)
from app.services.auth import get_current_user, require_role
from app.models.user import User

router = APIRouter(prefix="/recommendations", tags=["Preventive Recommendations"])

@router.get("", response_model=List[RecommendationResponse])
def get_recommendations(
    department: Optional[str] = None,
    district: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(PreventiveRecommendation)
    if department:
        query = query.filter(PreventiveRecommendation.responsible_department == department)
    if district:
        query = query.filter(PreventiveRecommendation.target_district == district)
    if status:
        query = query.filter(PreventiveRecommendation.status == status)
    if priority:
        query = query.filter(PreventiveRecommendation.priority == priority)

    return query.order_by(PreventiveRecommendation.created_at.desc()).all()

@router.get("/{id}", response_model=RecommendationResponse)
def get_recommendation(id: int, db: Session = Depends(get_db)):
    rec = db.query(PreventiveRecommendation).filter(PreventiveRecommendation.id == id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    return rec

@router.patch("/{id}", response_model=RecommendationResponse)
def update_recommendation(
    id: int,
    payload: RecommendationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "officer"]))
):
    rec = db.query(PreventiveRecommendation).filter(PreventiveRecommendation.id == id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")

    rec.status = payload.status
    if payload.officer_feedback is not None:
        rec.officer_feedback = payload.officer_feedback
    rec.reviewed_by = current_user.full_name or current_user.email
    rec.reviewed_at = utc_now()

    audit = AuditLog(
        user_email=current_user.email,
        action="UPDATE_RECOMMENDATION",
        entity_type="RECOMMENDATION",
        entity_id=rec.recommendation_id,
        details=f"Updated status={payload.status}, feedback={payload.officer_feedback}"
    )
    db.add(audit)
    db.commit()
    db.refresh(rec)

    return rec

@router.post("", response_model=RecommendationResponse)
def create_recommendation(
    payload: RecommendationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "officer"]))
):
    count = db.query(PreventiveRecommendation).count()
    rec_id = f"REC-MANUAL-{utc_now().strftime('%y%m')}-{count + 1:03d}"

    rec = PreventiveRecommendation(
        recommendation_id=rec_id,
        cluster_id=payload.cluster_id,
        title=payload.title,
        description=payload.description,
        observed_pattern=payload.observed_pattern,
        possible_root_cause=payload.possible_root_cause,
        recommended_action=payload.recommended_action,
        responsible_department=payload.responsible_department,
        target_district=payload.target_district,
        priority=payload.priority,
        expected_outcome=payload.expected_outcome,
        expected_reduction_pct=payload.expected_reduction_pct,
        status="pending_review"
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    return rec
