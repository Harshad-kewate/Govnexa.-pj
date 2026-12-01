from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.analysis import RootCauseCluster
from app.models.grievance import Grievance
from app.models.audit import AuditLog
from app.utils.datetime_utils import utc_now
from app.schemas.analysis import (
    RootCauseClusterResponse,
    ClusterValidationUpdate,
    AnalysisRunRequest,
    AnalysisRunResponse
)
from app.services.ai_engine import ai_engine
from app.services.auth import get_current_user, require_role
from app.services.notification_service import notification_service
from app.models.user import User

router = APIRouter(prefix="/analysis", tags=["Root Cause Intelligence Engine"])

@router.post("/run", response_model=AnalysisRunResponse)
def trigger_analysis(
    request: AnalysisRunRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = ai_engine.analyze_dataset(
        db=db,
        department=request.department,
        district=request.district,
        similarity_threshold=request.similarity_threshold,
        min_cluster_size=request.min_cluster_size,
        use_gemini=request.use_gemini_if_available
    )

    audit = AuditLog(
        user_email=current_user.email,
        action="TRIGGER_AI_ANALYSIS",
        entity_type="ANALYSIS_RUN",
        entity_id=str(result["clusters_detected"]),
        details=f"Ran AI clustering analysis: {result['clusters_detected']} clusters detected."
    )
    db.add(audit)
    db.commit()

    notification_service.create_notification(
        db=db,
        title="AI Pattern Clustering Completed",
        message=f"Detected {result['clusters_detected']} recurring clusters across {result.get('total_grievances_processed', 0)} records.",
        notification_type="new_analysis",
        severity="info",
        target_role="all",
        related_entity_type="cluster",
        related_entity_id=str(result["clusters_detected"]),
        link_url="/analysis"
    )

    return result

@router.get("/clusters", response_model=List[RootCauseClusterResponse])
def get_clusters(
    department: Optional[str] = None,
    district: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(RootCauseCluster)
    if department:
        query = query.filter(RootCauseCluster.department == department)
    if district:
        query = query.filter(RootCauseCluster.district == district)
    if category:
        query = query.filter(RootCauseCluster.category == category)
    if status:
        query = query.filter(RootCauseCluster.status == status)

    return query.order_by(RootCauseCluster.complaint_count.desc()).all()

@router.get("/clusters/{id}")
def get_cluster_detail(id: int, db: Session = Depends(get_db)):
    cluster = db.query(RootCauseCluster).filter(RootCauseCluster.id == id).first()
    if not cluster:
        raise HTTPException(status_code=404, detail="Cluster not found")

    linked_grievances = db.query(Grievance).filter(Grievance.cluster_id == id).all()

    return {
        "cluster": cluster,
        "grievances_count": len(linked_grievances),
        "grievances": [
            {
                "id": g.id,
                "grievance_id": g.grievance_id,
                "title": g.title,
                "locality": g.locality,
                "status": g.status,
                "priority": g.priority,
                "submission_date": g.submission_date
            }
            for g in linked_grievances
        ]
    }

@router.patch("/clusters/{id}/validate", response_model=RootCauseClusterResponse)
@router.post("/clusters/{id}/validate", response_model=RootCauseClusterResponse)
def validate_cluster(
    id: int,
    payload: ClusterValidationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "officer"]))
):
    cluster = db.query(RootCauseCluster).filter(RootCauseCluster.id == id).first()
    if not cluster:
        raise HTTPException(status_code=404, detail="Cluster not found")

    cluster.status = payload.status
    cluster.validation_notes = payload.validation_notes
    cluster.validated_by = current_user.full_name or current_user.email
    cluster.validated_at = utc_now()

    audit = AuditLog(
        user_email=current_user.email,
        action="VALIDATE_CLUSTER",
        entity_type="CLUSTER",
        entity_id=str(cluster.id),
        details=f"Officer {current_user.email} marked cluster {cluster.id} as {payload.status}"
    )
    db.add(audit)
    db.commit()
    db.refresh(cluster)

    if payload.status == "validated":
        notification_service.create_notification(
            db=db,
            title=f"Root Cause Validated: {cluster.district}",
            message=f"Officer validated '{cluster.cluster_name}' ({cluster.complaint_count} complaints).",
            notification_type="new_analysis",
            severity="success",
            target_role="all",
            related_entity_type="cluster",
            related_entity_id=str(cluster.id),
            link_url="/recommendations"
        )

    return cluster
