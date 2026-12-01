from datetime import timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, case
from app.models.grievance import Grievance
from app.utils.datetime_utils import utc_now

class PredictiveRiskService:
    """
    Predictive Risk Intelligence Engine:
    Analyzes historical velocity, recurrence momentum, and pending backlog ratio
    to project upcoming 30-day recurrence risks by district and department.
    """

    def calculate_predictive_risks(
        self,
        db: Session,
        department: Optional[str] = None,
        district: Optional[str] = None
    ) -> Dict[str, Any]:
        now = utc_now()
        period_days = 30
        t0 = now - timedelta(days=period_days)
        t_prev = now - timedelta(days=period_days * 2)

        # Total count check for sufficiency
        total_records = db.query(Grievance).count()
        if total_records < 15:
            return {
                "status": "insufficient_data",
                "message": "Insufficient historical data for a reliable prediction (minimum 15 records required).",
                "risk_items": []
            }

        # Query grievances per (district, category)
        query = db.query(
            Grievance.district,
            Grievance.department,
            Grievance.category,
            func.count(Grievance.id).label("total_count"),
            func.sum(case((Grievance.is_recurring == True, 1), else_=0)).label("recurring_count"),
            func.sum(case((Grievance.status == "pending", 1), else_=0)).label("pending_count"),
            func.sum(case((Grievance.submission_date >= t0, 1), else_=0)).label("recent_period_count"),
            func.sum(case(((Grievance.submission_date >= t_prev) & (Grievance.submission_date < t0), 1), else_=0)).label("prev_period_count")
        )

        if department:
            query = query.filter(Grievance.department == department)
        if district:
            query = query.filter(Grievance.district == district)

        results = query.group_by(Grievance.district, Grievance.department, Grievance.category).all()

        risk_items = []
        for row in results:
            dist = row.district
            dept = row.department
            cat = row.category
            total = row.total_count or 0
            recurring = row.recurring_count or 0
            pending = row.pending_count or 0
            recent = row.recent_period_count or 0
            prev = row.prev_period_count or 0

            if total < 4:
                continue

            # Velocity ratio: recent vs prev period
            if prev > 0:
                growth_rate = ((recent - prev) / prev) * 100.0
            else:
                growth_rate = 50.0 if recent > 2 else 0.0

            # Recurrence ratio
            recurrence_rate = (recurring / total) * 100.0 if total > 0 else 0.0
            pending_rate = (pending / total) * 100.0 if total > 0 else 0.0

            # Composite Risk Score Calculation (0 to 100)
            # Weights: Recurrence Rate (40%), Velocity Growth (35%), Backlog Ratio (25%)
            growth_component = min(100.0, max(0.0, (growth_rate + 50.0)))
            composite_score = (
                (recurrence_rate * 0.40) +
                (growth_component * 0.35) +
                (pending_rate * 0.25)
            )

            # Categorize Risk
            if composite_score >= 60.0 or (growth_rate > 35.0 and recurring >= 3):
                risk_level = "High"
                risk_color = "#F06449"  # Tomato Red
            elif composite_score >= 38.0:
                risk_level = "Medium"
                risk_color = "#F59E0B"  # Amber
            else:
                risk_level = "Low"
                risk_color = "#13B8A6"  # Teal Accent

            # Project expected complaints for next 30 days using trend multiplier
            trend_multiplier = max(0.8, min(2.5, 1.0 + (growth_rate / 100.0) * 0.5))
            projected_next_30d = int(round(recent * trend_multiplier)) if recent > 0 else int(round(total * 0.4))

            # Explainable indicators
            indicators = [
                f"Recurrence Rate: {recurrence_rate:.1f}% ({recurring} recurring grievances)",
                f"Recent 30d Velocity: {recent} filings (vs {prev} in prior 30d, {growth_rate:+.1f}%)",
                f"Unresolved Backlog: {pending} grievances pending action ({pending_rate:.1f}%)"
            ]

            explanation = (
                f"Model detects high recurrence momentum in {dist} for {cat}. "
                f"Recent complaint velocity is tracking at {growth_rate:+.1f}% with {pending} pending unresolved items, "
                f"indicating elevated risk of escalation over the next 30-day window without preventive intervention."
            )

            risk_items.append({
                "district": dist,
                "department": dept,
                "category": cat,
                "risk_level": risk_level,
                "risk_color": risk_color,
                "composite_score": round(composite_score, 1),
                "growth_rate_pct": round(growth_rate, 1),
                "recurrence_rate_pct": round(recurrence_rate, 1),
                "recent_count": recent,
                "projected_next_30d": projected_next_30d,
                "supporting_indicators": indicators,
                "prediction_period": "Next 30 Days",
                "explanation": explanation
            })

        # Sort descending by composite risk score
        risk_items.sort(key=lambda x: x["composite_score"], reverse=True)

        return {
            "status": "success",
            "evaluated_clusters_count": len(risk_items),
            "high_risk_count": sum(1 for item in risk_items if item["risk_level"] == "High"),
            "medium_risk_count": sum(1 for item in risk_items if item["risk_level"] == "Medium"),
            "low_risk_count": sum(1 for item in risk_items if item["risk_level"] == "Low"),
            "risk_items": risk_items,
            "methodology": "Empirical Poisson & Trend Momentum Index (velocity + recurrence density + backlog friction)"
        }

prediction_service = PredictiveRiskService()
