from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict

class RecommendationResponse(BaseModel):
    id: int
    recommendation_id: str
    cluster_id: Optional[int]
    title: str
    description: str
    observed_pattern: Optional[str]
    possible_root_cause: str
    recommended_action: str
    responsible_department: str
    target_district: Optional[str]
    priority: str
    expected_outcome: Optional[str]
    expected_reduction_pct: float
    status: str
    officer_feedback: Optional[str]
    reviewed_by: Optional[str]
    reviewed_at: Optional[datetime]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class RecommendationUpdate(BaseModel):
    status: str  # accepted, rejected, in_progress, completed
    officer_feedback: Optional[str] = None

class RecommendationCreate(BaseModel):
    cluster_id: Optional[int] = None
    title: str
    description: str
    observed_pattern: Optional[str] = None
    possible_root_cause: str
    recommended_action: str
    responsible_department: str
    target_district: Optional[str] = None
    priority: str = "high"
    expected_outcome: Optional[str] = None
    expected_reduction_pct: float = 30.0
