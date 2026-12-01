import io
import csv
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.grievance import Grievance
from app.models.analysis import RootCauseCluster
from app.models.recommendation import PreventiveRecommendation
from app.models.intervention import Intervention
from app.utils.datetime_utils import utc_now

class ReportingService:
    def generate_csv_report(
        self,
        db: Session,
        report_type: str = "grievances",
        department: Optional[str] = None,
        district: Optional[str] = None
    ) -> str:
        output = io.StringIO()
        writer = csv.writer(output)

        if report_type == "grievances":
            writer.writerow([
                "Grievance ID", "Title", "Department", "Category", "District",
                "Locality", "Submission Date", "Status", "Priority", "Is Recurring", "Recurrence Count"
            ])
            q = db.query(Grievance)
            if department:
                q = q.filter(Grievance.department == department)
            if district:
                q = q.filter(Grievance.district == district)
            for g in q.limit(2000).all():
                writer.writerow([
                    g.grievance_id, g.title, g.department, g.category, g.district,
                    g.locality or "", g.submission_date.strftime("%Y-%m-%d") if g.submission_date else "",
                    g.status, g.priority, "Yes" if g.is_recurring else "No", g.recurrence_count
                ])

        elif report_type == "clusters":
            writer.writerow([
                "Cluster ID", "Name", "Department", "District", "Category",
                "Complaint Count", "Time Window", "Observed Pattern", "Possible Root Cause",
                "Confidence Score", "Status", "Validated By"
            ])
            q = db.query(RootCauseCluster)
            if department:
                q = q.filter(RootCauseCluster.department == department)
            if district:
                q = q.filter(RootCauseCluster.district == district)
            for c in q.all():
                writer.writerow([
                    c.id, c.cluster_name, c.department, c.district, c.category,
                    c.complaint_count, c.time_window or "", c.observed_pattern, c.possible_root_cause,
                    f"{c.confidence_score:.2f}", c.status, c.validated_by or ""
                ])

        elif report_type == "interventions":
            writer.writerow([
                "Intervention ID", "Title", "Department", "District", "Category",
                "Start Date", "Target End Date", "Status", "Baseline Complaints",
                "Post Complaints", "Observed Reduction %", "Assigned Officer"
            ])
            q = db.query(Intervention)
            if department:
                q = q.filter(Intervention.department == department)
            if district:
                q = q.filter(Intervention.district == district)
            for itv in q.all():
                writer.writerow([
                    itv.intervention_id, itv.title, itv.department, itv.district, itv.target_category,
                    itv.start_date.strftime("%Y-%m-%d") if itv.start_date else "",
                    itv.target_end_date.strftime("%Y-%m-%d") if itv.target_end_date else "",
                    itv.status, itv.baseline_count, itv.post_intervention_count,
                    f"{itv.observed_reduction_pct:.1f}%", itv.assigned_officer or ""
                ])

        return output.getvalue()

    def generate_executive_html_report(
        self,
        db: Session,
        department: Optional[str] = None,
        district: Optional[str] = None
    ) -> str:
        # Compute metrics
        g_query = db.query(Grievance)
        if department:
            g_query = g_query.filter(Grievance.department == department)
        if district:
            g_query = g_query.filter(Grievance.district == district)

        total_g = g_query.count()
        recurring_g = g_query.filter(Grievance.is_recurring == True).count()
        resolved_g = g_query.filter(Grievance.status == "resolved").count()
        pending_g = g_query.filter(Grievance.status == "pending").count()
        rec_rate = (recurring_g / total_g * 100.0) if total_g > 0 else 0.0

        clusters = db.query(RootCauseCluster).order_by(RootCauseCluster.complaint_count.desc()).limit(5).all()
        recs = db.query(PreventiveRecommendation).limit(5).all()
        itvs = db.query(Intervention).all()

        cluster_rows = "".join([
            f"""<tr>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0; font-weight: 600;">{c.cluster_name}</td>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0;">{c.district} ({c.department})</td>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0;">{c.complaint_count}</td>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0;">{c.possible_root_cause}</td>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0; font-weight: bold; color: #3730A3;">{int(c.confidence_score * 100)}%</td>
            </tr>"""
            for c in clusters
        ])

        itv_rows = "".join([
            f"""<tr>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0; font-weight: 600;">{i.title}</td>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0;">{i.district}</td>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0;"><span style="background: #E0E7FF; color: #3730A3; padding: 3px 8px; border-radius: 4px; font-size: 12px;">{i.status}</span></td>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0;">{i.baseline_count} -> {i.post_intervention_count}</td>
                <td style="padding: 10px; border-bottom: 1px solid #E5E7F0; font-weight: bold; color: {'#13B8A6' if i.observed_reduction_pct >= 0 else '#F06449'};">{i.observed_reduction_pct:+.1f}%</td>
            </tr>"""
            for i in itvs
        ])

        now_str = utc_now().strftime("%d %B %Y, %H:%M UTC")

        html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>GOVNEXA Executive Grievance Intelligence Report</title>
    <style>
        body {{
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 40px;
            color: #17243A;
            background-color: #FFFFFF;
        }}
        .header {{
            border-bottom: 3px solid #3730A3;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }}
        .title {{
            font-size: 26px;
            font-weight: 800;
            color: #3730A3;
            margin: 0;
        }}
        .subtitle {{
            font-size: 14px;
            color: #7B8798;
            margin-top: 5px;
        }}
        .kpi-grid {{
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
            margin-bottom: 30px;
        }}
        .kpi-card {{
            background: #F8FAFC;
            border: 1px solid #E5E7F0;
            border-radius: 8px;
            padding: 16px;
        }}
        .kpi-num {{
            font-size: 28px;
            font-weight: 800;
            color: #17243A;
            margin-top: 4px;
        }}
        .kpi-label {{
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #7B8798;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
            font-size: 13px;
        }}
        th {{
            background: #3730A3;
            color: white;
            text-align: left;
            padding: 12px 10px;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }}
        .section-title {{
            font-size: 18px;
            font-weight: 700;
            color: #17243A;
            margin-top: 30px;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
            gap: 8px;
        }}
        .disclaimer {{
            background: #F5F3FF;
            border-left: 4px solid #4568F5;
            padding: 12px 16px;
            font-size: 12px;
            color: #4B5563;
            margin-top: 40px;
            border-radius: 0 4px 4px 0;
        }}
        @media print {{
            body {{ margin: 15mm; }}
            .no-print {{ display: none; }}
        }}
    </style>
</head>
<body>
    <div class="header">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
                <h1 class="title">GOVNEXA INTELLIGENCE PLATFORM</h1>
                <div class="subtitle">Government of Madhya Pradesh | CM Helpline 181 Analytical Division</div>
                <div class="subtitle" style="margin-top: 8px;">Scope: {department or 'All Departments'} | {district or 'Statewide (All Districts)'}</div>
            </div>
            <div style="text-align: right;">
                <div style="font-weight: 700; color: #4568F5;">CONFIDENTIAL - EXECUTIVE BRIEF</div>
                <div style="font-size: 12px; color: #7B8798;">Generated: {now_str}</div>
            </div>
        </div>
    </div>

    <div class="kpi-grid">
        <div class="kpi-card">
            <div class="kpi-label">Total Grievances</div>
            <div class="kpi-num">{total_g:,}</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Recurring Complaints</div>
            <div class="kpi-num" style="color: #F06449;">{recurring_g:,}</div>
            <div style="font-size: 11px; color: #7B8798; margin-top: 2px;">Recurrence Rate: {rec_rate:.1f}%</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Resolved / Addressed</div>
            <div class="kpi-num" style="color: #13B8A6;">{resolved_g:,}</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Pending Backlog</div>
            <div class="kpi-num" style="color: #3730A3;">{pending_g:,}</div>
        </div>
    </div>

    <div class="section-title">High-Priority Recurring Grievance Clusters & Root Cause Hypotheses</div>
    <table>
        <thead>
            <tr>
                <th>Cluster Name</th>
                <th>District / Dept</th>
                <th>Complaints</th>
                <th>Hypothesized Root Cause</th>
                <th>Confidence</th>
            </tr>
        </thead>
        <tbody>
            {cluster_rows}
        </tbody>
    </table>

    <div class="section-title">Preventive Interventions & Impact Verification</div>
    <table>
        <thead>
            <tr>
                <th>Intervention Title</th>
                <th>District</th>
                <th>Status</th>
                <th>Pre -> Post Grievance Volume</th>
                <th>Observed Reduction</th>
            </tr>
        </thead>
        <tbody>
            {itv_rows}
        </tbody>
    </table>

    <div class="disclaimer">
        <strong>DATA DISCLOSURE & EVALUATION NOTICE:</strong>
        This report is generated from GOVNEXA analytical database records. Identified root causes represent evidence-backed hypotheses generated via local TF-IDF semantic clustering and require officer verification before regulatory action. Pre/post changes indicate observed shifts in grievance frequency within the specified monitoring window.
    </div>
</body>
</html>"""
        return html

reporting_service = ReportingService()
