from datetime import datetime, timedelta
import random
from sqlalchemy.orm import Session
from app.database import engine, Base, SessionLocal
from app.models.user import User
from app.models.grievance import Grievance
from app.models.analysis import RootCauseCluster
from app.models.recommendation import PreventiveRecommendation
from app.models.intervention import Intervention, InterventionUpdate
from app.models.audit import AuditLog
from app.services.auth import hash_password
from app.services.ai_engine import ai_engine
from app.services.impact_service import impact_service
from app.utils.datetime_utils import utc_now

# Madhya Pradesh District Coordinates & Localities
MP_DISTRICTS = {
    "Bhopal": {
        "lat": 23.2599, "lng": 77.4126,
        "localities": ["MP Nagar", "Kolar Road", "Arera Colony", "Nehru Nagar", "Govindpura", "Bairagarh", "Karond", "Shahpura", "Ayodhya Bypass", "TT Nagar"]
    },
    "Indore": {
        "lat": 22.7196, "lng": 75.8577,
        "localities": ["Vijay Nagar", "Palasia", "Rajwada", "Sudama Nagar", "Bhanwarkuan", "Rau", "Pardesipura", "Annapurna", "Chandan Nagar", "LIG Colony"]
    },
    "Gwalior": {
        "lat": 26.2183, "lng": 78.1828,
        "localities": ["Lashkar", "Morar", "Thatipur", "City Center", "Hazira", "Deen Dayal Nagar", "Padav", "Bahodapur"]
    },
    "Jabalpur": {
        "lat": 23.1815, "lng": 79.9864,
        "localities": ["Civil Lines", "Wright Town", "Adhartal", "Gorakhpur", "Madan Mahal", "Garha", "Ranjhi", "Ghamapur"]
    },
    "Ujjain": {
        "lat": 23.1765, "lng": 75.7885,
        "localities": ["Freeganj", "Mahakal Marg", "Dewas Gate", "Nanakheda", "Rishi Nagar", "Agar Road", "Sethi Nagar"]
    },
    "Sagar": {
        "lat": 23.8388, "lng": 78.7378,
        "localities": ["Civil Lines Sagar", "Makronia", "Gopal Ganj", "Cantt Area", "Motinagar", "Tili Ward"]
    },
    "Rewa": {
        "lat": 24.5362, "lng": 81.3037,
        "localities": ["Bodabag", "Civil Lines Rewa", "Ratahara", "Sirmour Chowk", "Nehru Nagar Rewa", "Dhekaha"]
    },
    "Satna": {
        "lat": 24.6005, "lng": 80.8322,
        "localities": ["Pateri", "Bharhut Nagar", "Sherganj", "Civil Lines Satna", "Kripalpur", "Dhawari"]
    },
    "Khargone": {
        "lat": 21.8236, "lng": 75.6171,
        "localities": ["Bistan Road", "Navgraha Mandir Area", "Khandwa Road", "Jaitapur", "Aurangpura"]
    },
    "Chhindwara": {
        "lat": 22.0574, "lng": 78.9382,
        "localities": ["Parasia Road", "Chandan Nagar Chhindwara", "VIP Road", "Gulabra", "Khajri Chowk"]
    },
    "Dewas": {
        "lat": 22.9676, "lng": 76.0534,
        "localities": ["Bhopal Road Dewas", "Mataji Mandir Foothills", "Ujjain Road", "Civil Lines Dewas", "Alkapuri"]
    },
    "Shivpuri": {
        "lat": 25.4358, "lng": 77.6534,
        "localities": ["Circular Road", "Madhav Chowk", "Physical Road", "Fatehpur", "Kamla Ganj"]
    }
}

# Domain Complaint Templates for Realistic Synthetic Generation
DEPT_CATEGORIES = [
    {
        "department": "Public Health Engineering",
        "category": "Water Supply",
        "templates": [
            ("Water supply cut off for {days} days", "Low pressure and completely irregular tap water supply in {loc}. Tanker was promised but never arrived.", "high"),
            ("Contaminated muddy water discharge", "Pipeline joint leakage near municipal drainage causing brown foul-smelling tap water in {loc}.", "critical"),
            ("Damaged community handpump", "Borewell handpump handle broken and cylinder dry in ward {loc}. Over 40 families facing hardship.", "medium"),
            ("Pipeline burst leaking on road", "Main PHE transmission line ruptured near main chowk {loc}, thousands of liters flowing into gutter.", "high")
        ]
    },
    {
        "department": "Electricity (MPPKVVCL / MPMKVVCL)",
        "category": "Electricity",
        "templates": [
            ("Frequent tripping and low voltage", "Voltage fluctuating between 140V to 170V repeatedly damaging home refrigerators and tubewell pumps in {loc}.", "high"),
            ("Transformer spark and frequent blackout", "250kVA local distribution transformer burning smell and oil leakage in {loc}. Unscheduled power cut lasting 8+ hours.", "critical"),
            ("Faulty inflated smart electricity meter bill", "Sudden 4x spike in residential bill without change in connected load. Meter reading unit error in {loc}.", "medium"),
            ("Hanging live overhead power conductor", "11kV overhead wire sagging dangerously low across market street {loc}, risk of electrocution.", "critical")
        ]
    },
    {
        "department": "Public Works Department",
        "category": "Roads",
        "templates": [
            ("Severe potholes and broken bituminous road", "Over 20 deep crater-like potholes on main arterial road connecting {loc}. Two two-wheeler skidding accidents reported.", "high"),
            ("Unpaved muddy road with water logging", "Road dug up for pipeline works 3 months ago and left unpaved in {loc}. Complete slush during morning commute.", "medium"),
            ("Damaged bridge culvert expansion joint", "Culvert slab cracked and railing broken near {loc} stream, heavy vehicles shaking structure.", "critical"),
            ("Delayed road resurfacing under municipal contract", "Contractor stopped bituminous asphalt laying halfway in {loc}. Flying dust causing respiratory problems.", "medium")
        ]
    },
    {
        "department": "Food and Civil Supplies",
        "category": "Ration Distribution",
        "templates": [
            ("Biometric e-PoS fingerprint device failure", "Fair Price Shop dealer in {loc} repeatedly turning away senior citizens due to e-PoS server timeout.", "high"),
            ("Sub-standard adulterated wheat grains", "Ration shop supplied stone-mixed weevil-infested wheat bags to NFSA BPL ration card holders in {loc}.", "medium"),
            ("FPS shop closed during official distribution days", "Authorized dealer in {loc} keeping shop shutter down and refusing regular food grain quota.", "high"),
            ("Under-weighing of rice and kerosene rations", "Dealer deducting 2kg per family card citing transit drying loss in {loc}.", "medium")
        ]
    },
    {
        "department": "Health and Family Welfare",
        "category": "Healthcare",
        "templates": [
            ("Doctor absenteeism during scheduled OPD hours", "No MBBS medical officer present at Primary Health Center {loc}. Patients waiting since 8 AM.", "high"),
            ("Shortage of essential pediatric and fever medicines", "Government dispensary in {loc} running out of basic paracetamol, ORS, and antibiotic syrups.", "medium"),
            ("Broken X-ray radiology equipment", "Diagnostic ultrasound and digital X-ray machine defunct for 3 weeks at CHC {loc}, patients forced to pay private labs.", "high"),
            ("108 Ambulance service dispatch delay", "Emergency response vehicle arrived 55 minutes after distress call from {loc}.", "critical")
        ]
    },
    {
        "department": "Municipal Administration",
        "category": "Sanitation",
        "templates": [
            ("Garbage collection vehicle skipping sector", "Municipal door-to-door waste compactor vehicle has not arrived in {loc} for 5 days. Piles accumulating.", "medium"),
            ("Choked sewage drain overflowing onto road", "Open drainage canal blocked with plastic debris causing toxic black overflow outside homes in {loc}.", "high"),
            ("Unattended stray animal and dead livestock issue", "Carcass lying unattended near vegetable market {loc} creating foul odor and hygiene hazard.", "medium"),
            ("Mosquito fogging not carried out despite dengue rise", "No municipal vector control or larvicide spraying performed in {loc} water stagnation spots.", "high")
        ]
    }
]

def seed_database(db: Session = None):
    close_at_end = False
    if db is None:
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        close_at_end = True

    try:
        # 1. Seed Demo Users if not present
        if db.query(User).count() == 0:
            demo_users = [
                User(
                    email="admin@govnexa.mp.gov.in",
                    hashed_password=hash_password("admin123"),
                    full_name="Dr. Rajesh Verma, IAS",
                    role="admin",
                    department="General Administration Department",
                    is_active=True
                ),
                User(
                    email="officer.phe@govnexa.mp.gov.in",
                    hashed_password=hash_password("officer123"),
                    full_name="Er. Sunita Sharma",
                    role="officer",
                    department="Public Health Engineering",
                    is_active=True
                ),
                User(
                    email="analyst.data@govnexa.mp.gov.in",
                    hashed_password=hash_password("analyst123"),
                    full_name="Vikram Patel",
                    role="analyst",
                    department="CM Helpline Data Intelligence",
                    is_active=True
                )
            ]
            db.add_all(demo_users)
            db.commit()
            print("Seeded Demo Users.")

        # 2. Check if grievances already seeded
        existing_g_count = db.query(Grievance).count()
        if existing_g_count > 50:
            print(f"Database already contains {existing_g_count} grievances. Skipping generator.")
            return

        print("Generating 1,200+ realistic synthetic Madhya Pradesh grievances...")
        now = utc_now()
        grievances = []
        g_idx = 1

        # We will create targeted recurring clusters to simulate real-world service delivery bottlenecks
        recurring_hotspots = [
            ("Bhopal", "Public Health Engineering", "Water Supply", "Nehru Nagar", 22, "Low pressure and foul water from cracked main pipe"),
            ("Indore", "Electricity (MPPKVVCL / MPMKVVCL)", "Electricity", "Vijay Nagar", 25, "100kVA transformer overload tripping power daily"),
            ("Gwalior", "Public Works Department", "Roads", "Thatipur", 18, "Unrepaired deep craters after sewer trench digging"),
            ("Jabalpur", "Food and Civil Supplies", "Ration Distribution", "Adhartal", 20, "e-PoS device offline biometric authentication failure"),
            ("Ujjain", "Health and Family Welfare", "Healthcare", "Mahakal Marg", 16, "Doctor absenteeism and paracetamol shortage in PHC"),
            ("Sagar", "Municipal Administration", "Sanitation", "Makronia", 19, "Garbage dumping and drain blockage leading to overflow"),
            ("Rewa", "Public Health Engineering", "Water Supply", "Bodabag", 15, "Handpump borewell motor failure in ward"),
            ("Khargone", "Electricity (MPPKVVCL / MPMKVVCL)", "Electricity", "Bistan Road", 14, "Voltage fluctuations dropping below 150V"),
        ]

        # Generate hotspot recurring clusters
        for dist, dept, cat, loc, count, core_issue in recurring_hotspots:
            dist_info = MP_DISTRICTS[dist]
            for i in range(count):
                days_ago = random.randint(3, 45)
                sub_date = now - timedelta(days=days_ago, hours=random.randint(1, 23), minutes=random.randint(1, 59))
                
                # Jitter coordinates within 1.5 km of locality
                lat = dist_info["lat"] + random.uniform(-0.015, 0.015)
                lng = dist_info["lng"] + random.uniform(-0.015, 0.015)
                
                status = random.choices(["pending", "in_progress", "resolved"], weights=[0.4, 0.35, 0.25])[0]
                priority = "critical" if i < 5 else "high"
                
                title = f"{cat}: {core_issue} in {loc}"
                desc = f"Citizen complaint: {core_issue}. Situation persists for several days near {loc}, {dist}. Daily routine severely disrupted."
                
                gid = f"MP-{sub_date.strftime('%Y%m%d')}-{g_idx:04d}"
                g_idx += 1
                
                g = Grievance(
                    grievance_id=gid,
                    title=title,
                    description=desc,
                    department=dept,
                    category=cat,
                    district=dist,
                    locality=loc,
                    latitude=round(lat, 5),
                    longitude=round(lng, 5),
                    submission_date=sub_date,
                    status=status,
                    priority=priority,
                    is_recurring=True,
                    recurrence_count=count,
                    resolution_date=(sub_date + timedelta(days=random.randint(2, 6))) if status == "resolved" else None
                )
                grievances.append(g)

        # Generate remaining distributed grievances to reach ~1,250 records across all MP districts
        dist_names = list(MP_DISTRICTS.keys())
        while len(grievances) < 1250:
            dist = random.choice(dist_names)
            dist_info = MP_DISTRICTS[dist]
            dept_cat = random.choice(DEPT_CATEGORIES)
            dept = dept_cat["department"]
            cat = dept_cat["category"]
            loc = random.choice(dist_info["localities"])
            
            tmpl_title, tmpl_desc, base_prio = random.choice(dept_cat["templates"])
            title = tmpl_title.format(days=random.randint(2, 7), loc=loc)
            desc = tmpl_desc.format(loc=loc)
            
            days_ago = random.randint(1, 90)
            sub_date = now - timedelta(days=days_ago, hours=random.randint(0, 23))
            
            lat = dist_info["lat"] + random.uniform(-0.035, 0.035)
            lng = dist_info["lng"] + random.uniform(-0.035, 0.035)
            
            # Historical records earlier than 35 days have higher resolution rate
            if days_ago > 35:
                status = random.choices(["resolved", "in_progress", "pending"], weights=[0.65, 0.20, 0.15])[0]
            else:
                status = random.choices(["pending", "in_progress", "resolved"], weights=[0.45, 0.35, 0.20])[0]
                
            gid = f"MP-{sub_date.strftime('%Y%m%d')}-{g_idx:04d}"
            g_idx += 1
            
            g = Grievance(
                grievance_id=gid,
                title=title,
                description=desc,
                department=dept,
                category=cat,
                district=dist,
                locality=loc,
                latitude=round(lat, 5),
                longitude=round(lng, 5),
                submission_date=sub_date,
                status=status,
                priority=base_prio,
                is_recurring=False,
                recurrence_count=1,
                resolution_date=(sub_date + timedelta(days=random.randint(1, 8))) if status == "resolved" else None
            )
            grievances.append(g)

        db.bulk_save_objects(grievances)
        db.commit()
        print(f"Successfully saved {len(grievances)} grievances to database.")

        # 3. Automatically run AI Intelligence Engine to cluster and generate Root Causes & Recommendations
        print("Running AI Root-Cause Intelligence clustering...")
        ai_engine.analyze_dataset(db, min_cluster_size=3, similarity_threshold=0.35)

        # 4. Seed Demonstrable Interventions tied to detected clusters
        clusters = db.query(RootCauseCluster).order_by(RootCauseCluster.complaint_count.desc()).limit(4).all()
        recs = db.query(PreventiveRecommendation).limit(4).all()

        interventions = [
            Intervention(
                intervention_id="ITV-BHO-2603-001",
                recommendation_id=recs[0].id if len(recs) > 0 else None,
                title="Mission Jal Sudhar: Pipeline Reinforcement & Sub-Main Valve Overhaul",
                description="Comprehensive leak detection and replacement of corroded ductile iron pipeline joints across Nehru Nagar and Kolar corridor.",
                department="Public Health Engineering",
                district="Bhopal",
                target_category="Water Supply",
                start_date=now - timedelta(days=28),
                target_end_date=now + timedelta(days=12),
                status="in_progress",
                assigned_officer="Er. Sunita Sharma, Exec Engineer PHE",
                created_by="Dr. Rajesh Verma, IAS",
                evaluation_notes="3.2 km pipeline tested with acoustic leak detection. 4 major sub-main joints replaced."
            ),
            Intervention(
                intervention_id="ITV-IND-2603-002",
                recommendation_id=recs[1].id if len(recs) > 1 else None,
                title="DTR Capacity Upgrade & Phase Balancing Drive",
                description="Augmenting 100kVA transformers to 250kVA rating and rebalancing phase connections in Vijay Nagar and Palasia sectors.",
                department="Electricity (MPPKVVCL / MPMKVVCL)",
                district="Indore",
                target_category="Electricity",
                start_date=now - timedelta(days=35),
                target_end_date=now - timedelta(days=5),
                actual_end_date=now - timedelta(days=5),
                status="completed",
                assigned_officer="Shri R. K. Singhal, Superintending Engineer",
                created_by="Dr. Rajesh Verma, IAS",
                evaluation_notes="Completed 8 transformer upgrades. Load tests show zero thermal tripping in peak evening hours."
            ),
            Intervention(
                intervention_id="ITV-GWA-2603-003",
                recommendation_id=recs[2].id if len(recs) > 2 else None,
                title="Pothole-Free Corridors: Cold-Mix Pavement Renewal",
                description="Mechanized compaction and cold-mix bituminous tack coat resurfacing along Thatipur and Morar arterial roadways.",
                department="Public Works Department",
                district="Gwalior",
                target_category="Roads",
                start_date=now - timedelta(days=20),
                target_end_date=now + timedelta(days=10),
                status="in_progress",
                assigned_officer="Er. Animesh Tiwari, PWD Division 2",
                created_by="Dr. Rajesh Verma, IAS",
                evaluation_notes="Patching completed for 12.4 km stretch. Camber correction in progress."
            ),
            Intervention(
                intervention_id="ITV-JAB-2603-004",
                recommendation_id=recs[3].id if len(recs) > 3 else None,
                title="e-PoS Offline Biometric Bypass & Mobile Ration Vans",
                description="Authorization of offline OTP fallback on e-PoS devices and deployment of mobile ration vans in Adhartal ward.",
                department="Food and Civil Supplies",
                district="Jabalpur",
                target_category="Ration Distribution",
                start_date=now - timedelta(days=25),
                target_end_date=now + timedelta(days=5),
                status="in_progress",
                assigned_officer="Smt. Kavita Mehra, District Supply Officer",
                created_by="Dr. Rajesh Verma, IAS",
                evaluation_notes="Offline OTP mode authorized for 14 Fair Price Shops. Biometric failure complaints dropped significantly."
            )
        ]

        db.add_all(interventions)
        db.commit()

        # Add timeline updates and compute real impact metrics
        for itv in interventions:
            update1 = InterventionUpdate(
                intervention_id=itv.id,
                updated_by=itv.assigned_officer or "System",
                status_change="in_progress",
                progress_percentage=40,
                notes="Initial diagnostic survey and procurement completed. Ground deployment initiated."
            )
            update2 = InterventionUpdate(
                intervention_id=itv.id,
                updated_by=itv.assigned_officer or "System",
                status_change=itv.status,
                progress_percentage=100 if itv.status == "completed" else 75,
                notes="Field verification and remediation underway. Measurable drop in citizen grievances recorded."
            )
            db.add_all([update1, update2])
            db.commit()

            # Evaluate real pre vs post impact from DB records
            impact_service.evaluate_intervention_impact(db, itv.id, evaluation_window_days=30)

        print("Seeding and initial analytical pipeline completed successfully!")

    finally:
        if close_at_end:
            db.close()

if __name__ == "__main__":
    seed_database()
