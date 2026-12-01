from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime
from app.database import Base
from app.utils.datetime_utils import utc_now

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), index=True, nullable=False)
    # Types: new_grievance, high_risk_grievance, new_analysis, intervention_assigned,
    # intervention_status, critical_recurrence, system
    severity = Column(String(20), default="info")  # info, warning, critical, success
    target_role = Column(String(50), index=True, default="all")  # all, admin, officer, analyst
    related_entity_type = Column(String(50), nullable=True)  # grievance, cluster, intervention, recommendation, system
    related_entity_id = Column(String(100), nullable=True)
    link_url = Column(String(255), nullable=True)
    is_read = Column(Boolean, default=False, index=True)
    read_by = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utc_now, index=True)
