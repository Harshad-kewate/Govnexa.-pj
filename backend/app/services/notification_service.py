from typing import Optional
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.grievance import Grievance
from app.models.analysis import RootCauseCluster
from app.models.intervention import Intervention

class NotificationService:
    """Service that persists event-driven governance notifications into SQLite."""

    def create_notification(
        self,
        db: Session,
        title: str,
        message: str,
        notification_type: str,
        severity: str = "info",
        target_role: str = "all",
        related_entity_type: Optional[str] = None,
        related_entity_id: Optional[str] = None,
        link_url: Optional[str] = None,
        commit: bool = True
    ) -> Notification:
        notif = Notification(
            title=title,
            message=message,
            notification_type=notification_type,
            severity=severity,
            target_role=target_role,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id,
            link_url=link_url,
            is_read=False
        )
        db.add(notif)
        if commit:
            db.commit()
            db.refresh(notif)
        return notif

    def bootstrap_initial_notifications(self, db: Session) -> int:
        """
        If the notifications table is empty, derive real initial notifications
        directly from existing high-priority grievances, clusters, and interventions
        in govnexa.db (never fabricates fake events).
        """
        existing = db.query(Notification).count()
        if existing > 0:
            return 0

        created = 0

        # 1. Critical recurrence clusters currently in database
        top_clusters = (
            db.query(RootCauseCluster)
            .filter(RootCauseCluster.complaint_count >= 12)
            .order_by(RootCauseCluster.complaint_count.desc())
            .limit(3)
            .all()
        )
        for c in top_clusters:
            self.create_notification(
                db,
                title=f"Critical Recurrence Alert: {c.district} ({c.category})",
                message=f"{c.complaint_count} recurring complaints clustered under {c.department}. Confidence: {int(round(c.confidence_score * 100))}%.",
                notification_type="critical_recurrence",
                severity="critical",
                target_role="all",
                related_entity_type="cluster",
                related_entity_id=str(c.id),
                link_url="/analysis",
                commit=False
            )
            created += 1

        # 2. Pending critical grievances requiring immediate attention
        crit_grievances = (
            db.query(Grievance)
            .filter(Grievance.priority == "critical", Grievance.status == "pending")
            .order_by(Grievance.submission_date.desc())
            .limit(2)
            .all()
        )
        for g in crit_grievances:
            self.create_notification(
                db,
                title=f"High-Risk Grievance: {g.grievance_id}",
                message=f"{g.title} ({g.district} - {g.department}) is pending critical review.",
                notification_type="high_risk_grievance",
                severity="warning",
                target_role="officer",
                related_entity_type="grievance",
                related_entity_id=str(g.id),
                link_url="/grievances",
                commit=False
            )
            created += 1

        # 3. Active field interventions assigned
        active_itvs = (
            db.query(Intervention)
            .order_by(Intervention.created_at.desc())
            .limit(2)
            .all()
        )
        for itv in active_itvs:
            self.create_notification(
                db,
                title=f"Intervention Active: {itv.intervention_id}",
                message=f"{itv.title} ({itv.district}) assigned to {itv.assigned_officer or itv.department}.",
                notification_type="intervention_assigned",
                severity="info",
                target_role="all",
                related_entity_type="intervention",
                related_entity_id=str(itv.id),
                link_url="/interventions",
                commit=False
            )
            created += 1

        # 4. System analytical status notification
        total_g = db.query(Grievance).count()
        if total_g > 0:
            self.create_notification(
                db,
                title="GOVNEXA Intelligence Pipeline Synchronized",
                message=f"{total_g} Madhya Pradesh grievance records indexed and available for analysis.",
                notification_type="system",
                severity="success",
                target_role="admin",
                related_entity_type="system",
                related_entity_id="startup",
                link_url="/dashboard",
                commit=False
            )
            created += 1

        if created > 0:
            db.commit()
        return created

notification_service = NotificationService()
