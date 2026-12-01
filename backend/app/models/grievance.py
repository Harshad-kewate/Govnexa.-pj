from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, Boolean, DateTime, Index
from app.database import Base
from app.utils.datetime_utils import utc_now

class Grievance(Base):
    __tablename__ = "grievances"

    id = Column(Integer, primary_key=True, index=True)
    grievance_id = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    department = Column(String(100), index=True, nullable=False)
    category = Column(String(100), index=True, nullable=False)
    district = Column(String(100), index=True, nullable=False)
    locality = Column(String(150), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    
    submission_date = Column(DateTime, index=True, nullable=False, default=utc_now)
    status = Column(String(50), index=True, default="pending")  # pending, in_progress, resolved, escalated
    priority = Column(String(20), index=True, default="medium")  # low, medium, high, critical
    
    # Recurrence & AI Pattern metadata
    is_recurring = Column(Boolean, default=False, index=True)
    recurrence_count = Column(Integer, default=1)
    cluster_id = Column(Integer, nullable=True, index=True)
    
    # Resolution metadata
    resolution_date = Column(DateTime, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    officer_feedback = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=utc_now)

    __table_args__ = (
        Index("idx_grievance_dept_dist", "department", "district"),
        Index("idx_grievance_cat_date", "category", "submission_date"),
    )
