from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.impact_service import impact_service

router = APIRouter(prefix="/impact", tags=["Impact Monitoring"])

@router.get("/summary")
def get_impact_summary(
    department: Optional[str] = None,
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return impact_service.get_overall_impact_summary(
        db=db,
        department=department,
        district=district
    )

@router.get("/interventions/{id}")
def get_intervention_impact(
    id: int,
    window_days: int = 30,
    db: Session = Depends(get_db)
):
    result = impact_service.evaluate_intervention_impact(
        db=db,
        intervention_id=id,
        evaluation_window_days=window_days
    )
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result
