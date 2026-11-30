from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict

class GrievanceBase(BaseModel):
    title: str
    description: str
    department: str
    category: str
    district: str
    locality: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: Optional[str] = "pending"
    priority: Optional[str] = "medium"

class GrievanceCreate(GrievanceBase):
    submission_date: Optional[datetime] = None

class GrievanceUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    resolution_notes: Optional[str] = None
    officer_feedback: Optional[str] = None

class GrievanceResponse(GrievanceBase):
    id: int
    grievance_id: str
    submission_date: datetime
    is_recurring: bool
    recurrence_count: int
    cluster_id: Optional[int] = None
    resolution_date: Optional[datetime] = None
    resolution_notes: Optional[str] = None
    officer_feedback: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class GrievanceListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    total_pages: int
    items: List[GrievanceResponse]

class GrievanceFilter(BaseModel):
    department: Optional[str] = None
    district: Optional[str] = None
    category: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    is_recurring: Optional[bool] = None
    search: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    page: int = 1
    page_size: int = 20
