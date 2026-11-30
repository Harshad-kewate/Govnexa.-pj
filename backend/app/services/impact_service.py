from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.intervention import Intervention
from app.models.grievance import Grievance

class ImpactMonitoringService:
    """
    Calculates empirical pre vs post intervention recurring grievance trends
    from actual database records.
    """

    def evaluate_intervention_impact(
        self,
        db: Session,
        intervention_id: int,
        evaluation_window_days: int = 30
    ) -> Dict[str, Any]:
        intervention = db.query(Intervention).filter(Intervention.id == intervention_id).first()
        if not intervention:
            return {"error": "Intervention not found"}

        start_date = intervention.start_date
        window_start = start_date - timedelta(days=evaluation_window_days)
        window_end = start_date + timedelta(days=evaluation_window_days)

        # Baseline: grievances filed in window_start to start_date
        baseline_query = db.query(Grievance).filter(
            Grievance.department == intervention.department,
            Grievance.district == intervention.district,
            Grievance.category == intervention.target_category,
            Grievance.submission_date >= window_start,
            Grievance.submission_date < start_date
        )
        baseline_count = baseline_query.count()
        baseline_recurring = baseline_query.filter(Grievance.is_recurring == True).count()

        # Post-intervention: grievances filed in start_date to window_end
        post_query = db.query(Grievance).filter(
            Grievance.department == intervention.department,
            Grievance.district == intervention.district,
            Grievance.category == intervention.target_category,
            Grievance.submission_date >= start_date,
            Grievance.submission_date <= window_end
        )
        post_count = post_query.count()
        post_recurring = post_query.filter(Grievance.is_recurring == True).count()

        # Calculate percentage change
        if baseline_count > 0:
            reduction_pct = round(((baseline_count - post_count) / baseline_count) * 100.0, 1)
        else:
            reduction_pct = 0.0

        if baseline_recurring > 0:
            recurring_reduction_pct = round(((baseline_recurring - post_recurring) / baseline_recurring) * 100.0, 1)
        else:
            recurring_reduction_pct = 0.0

        # Update intervention record with live calculated numbers
        intervention.baseline_count = baseline_count
        intervention.post_intervention_count = post_count
        intervention.observed_reduction_pct = reduction_pct
        db.commit()

        return {
            "intervention_id": intervention.intervention_id,
            "title": intervention.title,
            "department": intervention.department,
            "district": intervention.district,
            "category": intervention.target_category,
            "evaluation_window_days": evaluation_window_days,
            "baseline_count": baseline_count,
            "baseline_recurring": baseline_recurring,
            "post_intervention_count": post_count,
            "post_recurring": post_recurring,
            "observed_reduction_pct": reduction_pct,
            "recurring_reduction_pct": recurring_reduction_pct,
            "status": intervention.status,
            "disclaimer": "Observed change in complaint frequency. External factors and reporting dynamics may contribute."
        }

    def get_overall_impact_summary(
        self,
        db: Session,
        department: Optional[str] = None,
        district: Optional[str] = None
    ) -> Dict[str, Any]:
        query = db.query(Intervention)
        if department:
            query = query.filter(Intervention.department == department)
        if district:
            query = query.filter(Intervention.district == district)

        interventions = query.all()
        
        # Calculate impact for each intervention
        details = []
        total_baseline = 0
        total_post = 0
        reductions = []

        for itv in interventions:
            res = self.evaluate_intervention_impact(db, itv.id, evaluation_window_days=30)
            details.append(res)
            total_baseline += res.get("baseline_count", 0)
            total_post += res.get("post_intervention_count", 0)
            if res.get("baseline_count", 0) > 0:
                reductions.append(res.get("observed_reduction_pct", 0.0))

        avg_reduction = round(sum(reductions) / len(reductions), 1) if reductions else 0.0

        return {
            "total_interventions_evaluated": len(interventions),
            "completed_interventions": sum(1 for itv in interventions if itv.status == "completed"),
            "active_interventions": sum(1 for itv in interventions if itv.status == "in_progress"),
            "aggregate_baseline_complaints": total_baseline,
            "aggregate_post_complaints": total_post,
            "average_reduction_pct": avg_reduction,
            "interventions_impact": details
        }

impact_service = ImpactMonitoringService()
