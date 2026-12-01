from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, JSON
from app.database import Base
from app.utils.datetime_utils import utc_now

class RootCauseCluster(Base):
    __tablename__ = "root_cause_clusters"

    id = Column(Integer, primary_key=True, index=True)
    cluster_name = Column(String(255), nullable=False)
    department = Column(String(100), index=True, nullable=False)
    district = Column(String(100), index=True, nullable=False)
    category = Column(String(100), index=True, nullable=False)
    
    complaint_count = Column(Integer, nullable=False, default=1)
    time_window = Column(String(100), nullable=True)  # e.g., "Last 14 days"
    
    observed_pattern = Column(Text, nullable=False)
    possible_root_cause = Column(Text, nullable=False)
    supporting_evidence = Column(JSON, nullable=True)  # list of key indicators, keywords, localities
    confidence_score = Column(Float, nullable=False, default=0.75)  # 0.0 to 1.0
    
    status = Column(String(50), default="hypothesis")  # hypothesis, validated, rejected
    validated_by = Column(String(255), nullable=True)
    validation_notes = Column(Text, nullable=True)
    validated_at = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=utc_now)
