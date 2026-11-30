from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict

class SupportingEvidence(BaseModel):
    sample_complaints: List[dict]
    keywords: List[str]
    localities: List[str]
    time_window: str
    sample_size: int

class RootCauseClusterResponse(BaseModel):
    id: int
    cluster_name: str
    department: str
    district: str
    category: str
    complaint_count: int
    time_window: Optional[str]
    observed_pattern: str
    possible_root_cause: str
    supporting_evidence: Optional[Any] = None
    confidence_score: float
    status: str
    validated_by: Optional[str] = None
    validation_notes: Optional[str] = None
    validated_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ClusterValidationUpdate(BaseModel):
    status: str  # validated, rejected, hypothesis
    validation_notes: Optional[str] = None

class AnalysisRunRequest(BaseModel):
    department: Optional[str] = None
    district: Optional[str] = None
    similarity_threshold: float = 0.45
    min_cluster_size: int = 3
    use_gemini_if_available: bool = True

class AnalysisRunResponse(BaseModel):
    clusters_detected: int
    recurring_grievances_identified: int
    clusters: List[RootCauseClusterResponse]
    engine_used: str
