from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict

class InterventionUpdateCreate(BaseModel):
    status_change: Optional[str] = None
    progress_percentage: int
    notes: str

class InterventionUpdateResponse(BaseModel):
    id: int
    intervention_id: int
    updated_by: str
    status_change: Optional[str]
    progress_percentage: int
    notes: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class InterventionCreate(BaseModel):
    recommendation_id: Optional[int] = None
    title: str
    description: str
    department: str
    district: str
    target_category: str
    target_end_date: datetime
    assigned_officer: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = "pending"

class InterventionStatusUpdate(BaseModel):
    status: str  # pending, approved, in_progress, under_review, completed
    notes: Optional[str] = None

class InterventionResponse(BaseModel):
    id: int
    intervention_id: str
    recommendation_id: Optional[int]
    title: str
    description: str
    department: str
    district: str
    target_category: str
    start_date: datetime
    target_end_date: datetime
    actual_end_date: Optional[datetime]
    status: str
    baseline_count: int
    post_intervention_count: int
    observed_reduction_pct: float
    evaluation_notes: Optional[str]
    assigned_officer: Optional[str]
    created_by: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class InterventionWithHistoryResponse(InterventionResponse):
    updates: List[InterventionUpdateResponse] = []
