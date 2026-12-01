from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict

class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    notification_type: str
    severity: str
    target_role: str
    related_entity_type: Optional[str] = None
    related_entity_id: Optional[str] = None
    link_url: Optional[str] = None
    is_read: bool
    read_by: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class NotificationListResponse(BaseModel):
    unread_count: int
    total: int
    items: List[NotificationResponse]
