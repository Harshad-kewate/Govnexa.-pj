from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey
from app.database import Base
from app.utils.datetime_utils import utc_now

class Intervention(Base):
    __tablename__ = "interventions"

    id = Column(Integer, primary_key=True, index=True)
    intervention_id = Column(String(50), unique=True, index=True, nullable=False)
    recommendation_id = Column(Integer, ForeignKey("preventive_recommendations.id", ondelete="SET NULL"), nullable=True)
    
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    department = Column(String(100), index=True, nullable=False)
    district = Column(String(100), index=True, nullable=False)
    target_category = Column(String(100), nullable=False)
    
    start_date = Column(DateTime, nullable=False, default=utc_now)
    target_end_date = Column(DateTime, nullable=False)
    actual_end_date = Column(DateTime, nullable=True)
    
    status = Column(String(50), default="in_progress")  # pending, in_progress, under_review, completed
    
    # Impact tracking metrics
    baseline_count = Column(Integer, default=0)
    post_intervention_count = Column(Integer, default=0)
    observed_reduction_pct = Column(Float, default=0.0)
    evaluation_notes = Column(Text, nullable=True)
    
    assigned_officer = Column(String(255), nullable=True)
    created_by = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utc_now)

class InterventionUpdate(Base):
    __tablename__ = "intervention_updates"

    id = Column(Integer, primary_key=True, index=True)
    intervention_id = Column(Integer, ForeignKey("interventions.id", ondelete="CASCADE"), nullable=False)
    updated_by = Column(String(255), nullable=False)
    status_change = Column(String(50), nullable=True)
    progress_percentage = Column(Integer, default=0)
    notes = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utc_now)
