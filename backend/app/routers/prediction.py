from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.prediction_service import prediction_service

router = APIRouter(prefix="/prediction", tags=["Predictive Risk Intelligence"])

@router.get("/risks")
def get_predictive_risks(
    department: Optional[str] = None,
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return prediction_service.calculate_predictive_risks(
        db=db,
        department=department,
        district=district
    )
