from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey
from app.database import Base
from app.utils.datetime_utils import utc_now

class PreventiveRecommendation(Base):
    __tablename__ = "preventive_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    recommendation_id = Column(String(50), unique=True, index=True, nullable=False)
    cluster_id = Column(Integer, ForeignKey("root_cause_clusters.id", ondelete="SET NULL"), nullable=True)
    
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    observed_pattern = Column(Text, nullable=True)
    possible_root_cause = Column(Text, nullable=False)
    recommended_action = Column(Text, nullable=False)
    responsible_department = Column(String(100), index=True, nullable=False)
    target_district = Column(String(100), nullable=True)
    
    priority = Column(String(20), default="high")  # low, medium, high, critical
    expected_outcome = Column(Text, nullable=True)
    expected_reduction_pct = Column(Float, default=30.0)
    
    status = Column(String(50), default="pending_review")  # pending_review, accepted, rejected, in_progress, completed
    officer_feedback = Column(Text, nullable=True)
    reviewed_by = Column(String(255), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=utc_now)
