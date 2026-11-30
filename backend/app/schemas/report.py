from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class ReportFilter(BaseModel):
    department: Optional[str] = None
    district: Optional[str] = None
    category: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    report_type: str = "comprehensive"  # executive, recurring, intervention, comprehensive

class ReportSummaryResponse(BaseModel):
    title: str
    generated_at: datetime
    date_range: Dict[str, Optional[datetime]]
    total_grievances: int
    recurring_grievances: int
    recurrence_rate_pct: float
    resolved_count: int
    pending_count: int
    active_interventions: int
    average_reduction_observed_pct: float
    top_departments: List[Dict[str, Any]]
    top_districts: List[Dict[str, Any]]
    key_root_causes: List[Dict[str, Any]]
    recommendations_summary: List[Dict[str, Any]]
    disclaimer: str
