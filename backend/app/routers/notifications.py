from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models.notification import Notification
from app.models.user import User
from app.models.audit import AuditLog
from app.schemas.notification import NotificationResponse, NotificationListResponse
from app.services.auth import get_current_user, require_role

router = APIRouter(prefix="/notifications", tags=["Notifications"])

def _role_filter_query(db: Session, role: str):
    """Admins see all notifications; officers & analysts see 'all' + their own role."""
    query = db.query(Notification)
    if role != "admin":
        query = query.filter(or_(Notification.target_role == "all", Notification.target_role == role))
    return query

@router.get("", response_model=NotificationListResponse)
def list_notifications(
    unread_only: bool = Query(False),
    notification_type: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    base_query = _role_filter_query(db, current_user.role)
    unread_count = base_query.filter(Notification.is_read == False).count()

    filtered_query = base_query
    if unread_only:
        filtered_query = filtered_query.filter(Notification.is_read == False)
    if notification_type:
        filtered_query = filtered_query.filter(Notification.notification_type == notification_type)

    total = filtered_query.count()
    items = filtered_query.order_by(Notification.created_at.desc()).limit(limit).all()

    return {
        "unread_count": unread_count,
        "total": total,
        "items": items
    }

@router.patch("/{id}/read", response_model=NotificationResponse)
def mark_notification_read(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notif = db.query(Notification).filter(Notification.id == id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")

    if current_user.role != "admin" and notif.target_role not in ("all", current_user.role):
        raise HTTPException(status_code=403, detail="Access forbidden for this role")

    notif.is_read = True
    notif.read_by = current_user.email
    db.commit()
    db.refresh(notif)
    return notif

@router.post("/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = _role_filter_query(db, current_user.role).filter(Notification.is_read == False)
    updated_count = query.update(
        {"is_read": True, "read_by": current_user.email},
        synchronize_session=False
    )
    db.commit()
    return {"status": "success", "marked_read": updated_count}

@router.delete("/clear")
def clear_notifications(
    read_only: bool = Query(True),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "officer"]))
):
    query = _role_filter_query(db, current_user.role)
    if read_only:
        query = query.filter(Notification.is_read == True)
    deleted_count = query.delete(synchronize_session=False)

    audit = AuditLog(
        user_email=current_user.email,
        action="CLEAR_NOTIFICATIONS",
        entity_type="NOTIFICATION",
        entity_id=str(deleted_count),
        details=f"Cleared {deleted_count} notifications (read_only={read_only})"
    )
    db.add(audit)
    db.commit()
    return {"status": "success", "cleared_count": deleted_count}
