import re
import math
from datetime import datetime
from typing import List, Dict, Any, Tuple, Optional
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session

from app.models.grievance import Grievance
from app.models.analysis import RootCauseCluster
from app.models.recommendation import PreventiveRecommendation
from app.services.gemini_service import gemini_service
from app.utils.datetime_utils import utc_now

# Domain specific stopwords for MP CM Helpline context
CUSTOM_STOPWORDS = {
    "hai", "h", "tha", "thi", "the", "ko", "se", "me", "mein", "par", "ke", "ki", "ka",
    "kripya", "shikayat", "problem", "kare", "kripya", "sahab", "ji", "mp", "madhya", "pradesh",
    "cm", "helpline", "complaint", "karo", "raha", "rahi", "gaya", "gayi", "hona", "chahiye",
    "the", "and", "is", "in", "to", "of", "for", "a", "an", "on", "at", "by", "this", "that"
}

# Domain knowledge base for root-cause synthesis
DOMAIN_ROOT_CAUSE_PATTERNS = {
    "Water Supply": {
        "keywords": ["pipeline", "pressure", "muddy", "nal", "water", "tanker", "leakage", "ganda", "paani", "supply", "borewell", "motor"],
        "hypotheses": [
            "Aging distribution line sub-main rupture or valve failure causing regional supply starvation",
            "Cross-contamination in secondary pipeline network due to proximity with municipal drainage",
            "Submersible pump burnout or feeder phase loss at municipal booster pumping station",
            "Unscheduled water rationing schedule alteration without ward-level prior notification"
        ],
        "recommendations": [
            "Deploy ultrasonic leak detection team along main feeder line and repair ruptured sub-pipe joints",
            "Execute immediate pipeline flushing, water chlorination test, and pressure relief valve calibration",
            "Replace worn submersible pump impeller at booster pumping station with high-durability backup unit",
            "Establish public notification dashboard and dispatch emergency 5000L water tankers to affected wards"
        ]
    },
    "Electricity": {
        "keywords": ["voltage", "transformer", "trip", "power", "cut", "load", "bijli", "wire", "feeder", "fault", "meter", "current"],
        "hypotheses": [
            "Local distribution transformer (DTR) overloading due to peak summer/irrigation demand surges",
            "Faulty 11kV high-tension feeder insulator breakdown prone to repetitive thermal tripping",
            "Loose service drop conductors and oxidized bus-bar connections causing severe low-voltage fluctuation",
            "Smart meter synchronization or billing server latency leading to anomalous tariff spikes"
        ],
        "recommendations": [
            "Upgrade 100kVA transformer to 250kVA capacity and redistribute downstream phase loads",
            "Perform thermal imaging inspection of 11kV feeder lines and replace defective pin insulators",
            "Re-tension sagging overhead conductors and install insulated aerial bundled cables (ABC)",
            "Recalibrate disputed digital meters on-site with mobile testing bench in presence of consumers"
        ]
    },
    "Roads": {
        "keywords": ["pothole", "gaddha", "sadak", "road", "tar", "patch", "accident", "broken", "rain", "drain", "bitumen", "bridge"],
        "hypotheses": [
            "Bituminous pavement base layer degradation due to sub-surface water logging and inadequate camber",
            "Heavy commercial vehicle movement exceeding design axle-load capacity of urban arterial road",
            "Incomplete utility trench reinstatement (water/sewerage pipeline excavation left uncompacted)",
            "Wear-and-tear of seal coat from seasonal monsoon runoff combined with missing edge drainage"
        ],
        "recommendations": [
            "Carry out mechanized cold-mix pothole patching with sub-base compaction and tack coat application",
            "Construct side-drainage culverts to channel monsoon runoff away from road pavement edges",
            "Impose temporary axle-load restrictions and enforce 40km/h speed moderation in damaged corridors",
            "Mandate joint trench-refilling certification before municipal clearance of utility digging"
        ]
    },
    "Ration Distribution": {
        "keywords": ["ration", "fps", "dealer", "biometric", "pos", "anaj", "wheat", "rice", "shop", "stock", "machine", "e-pos"],
        "hypotheses": [
            "Biometric e-PoS device server synchronization latency and iris/fingerprint recognition failures",
            "Fair Price Shop (FPS) allocation discrepancies causing artificial stock deficits before month-end",
            "Discrepancy between automated depot dispatch and physical FPS warehouse inventory logging",
            "Unauthorized shop closure or irregular operational hours by fair price license holders"
        ],
        "recommendations": [
            "Authorize offline OTP fallback authentication mode on e-PoS devices for elderly beneficiaries",
            "Re-audit fair price shop physical inventory against State Food Portal allocations within 48 hours",
            "Enforce geotagged digital attendance and standardized 9 AM - 6 PM operating hours for fair price dealers",
            "Deploy mobile ration distribution van in wards with highest e-PoS biometric failure rates"
        ]
    },
    "Healthcare": {
        "keywords": ["doctor", "hospital", "medicine", "dawa", "clinic", "chc", "phc", "nurse", "emergency", "test", "bed", "ambulance"],
        "hypotheses": [
            "Essential medicine inventory depletion at PHC/CHC dispensaries due to supply chain replenishment delays",
            "Specialist physician/pediatrician duty roster absenteeism during scheduled OPD consultation hours",
            "Diagnostic pathology lab equipment downtime (X-ray/CBC analyzer out of calibration)",
            "108 Ambulance response latency exceeding benchmark time in rural and peri-urban clusters"
        ],
        "recommendations": [
            "Replenish critical drug stock from district warehouse buffer inventory via fast-track emergency indent",
            "Audit biometric doctor attendance rosters and institute rotation shifts for emergency care coverage",
            "Issue emergency repair order to biomedical equipment maintenance contractor with 24-hour SLA",
            "Reposition standby 108 ambulances at strategic highway nodes to cut response time below 15 minutes"
        ]
    },
    "Sanitation": {
        "keywords": ["garbage", "kachra", "drain", "nala", "smell", "cleaning", "safai", "dump", "sewer", "bin", "waste", "mosquito"],
        "hypotheses": [
            "Municipal solid waste collection vehicle route skipped or compromised due to compactor vehicle breakdown",
            "Open drainage canal blockage caused by unsegregated commercial polythene waste dumping",
            "Insufficient secondary trash transfer receptacles leading to localized overflow in residential areas",
            "Stagnant stormwater accumulation triggering mosquito breeding vectors in vacant urban plots"
        ],
        "recommendations": [
            "Re-route standby municipal tipper trucks to restore daily door-to-door morning waste collection",
            "Deploy mechanized super-sucker machine for desilting blocked arterial stormwater drains",
            "Install twin 1100L HDPE waste containers with lids at persistent community overflow spots",
            "Initiate immediate anti-larval chemical fogging and vector abatement drive across the sector"
        ]
    }
}

def clean_text(text: str) -> str:
    """Cleans English and transliterated Hindi grievance text."""
    if not text:
        return ""
    # Lowercase
    text = text.lower()
    # Remove special characters and URLs
    text = re.sub(r"https?://\S+|www\.\S+", " ", text)
    text = re.sub(r"[^\w\s\u0900-\u097F]", " ", text)
    # Remove numbers
    text = re.sub(r"\d+", " ", text)
    # Multi-space collapse
    text = re.sub(r"\s+", " ", text).strip()
    return text

def extract_keywords(texts: List[str], top_n: int = 6) -> List[str]:
    """Extracts prominent n-grams / keywords using TF-IDF."""
    if not texts:
        return []
    cleaned_texts = [clean_text(t) for t in texts if clean_text(t)]
    if not cleaned_texts:
        return []
    
    try:
        vec = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            max_features=200,
            min_df=1
        )
        matrix = vec.fit_transform(cleaned_texts)
        feature_names = vec.get_feature_names_out()
        scores = np.asarray(matrix.sum(axis=0)).ravel()
        
        # Filter out custom stopwords
        scored_words = []
        for name, score in zip(feature_names, scores):
            parts = name.split()
            if any(p in CUSTOM_STOPWORDS or len(p) <= 2 for p in parts):
                continue
            scored_words.append((name, score))
            
        scored_words.sort(key=lambda x: x[1], reverse=True)
        return [w[0] for w in scored_words[:top_n]]
    except Exception:
        # Fallback keyword extraction
        words = []
        for t in cleaned_texts:
            for w in t.split():
                if len(w) > 3 and w not in CUSTOM_STOPWORDS:
                    words.append(w)
        from collections import Counter
        return [w for w, _ in Counter(words).most_common(top_n)]

class GrievanceIntelligenceEngine:
    """
    Core Analytical Pipeline:
    1. Text Processing & Normalization
    2. Semantic TF-IDF Vectorization & Cosine Similarity Matrix
    3. Graph-based cluster identification for recurring complaints
    4. Root-cause hypothesis generation (Local Domain AI + Optional Gemini)
    5. Evidence compilation & Explainability scoring
    """

    def analyze_dataset(
        self,
        db: Session,
        department: Optional[str] = None,
        district: Optional[str] = None,
        similarity_threshold: float = 0.40,
        min_cluster_size: int = 3,
        use_gemini: bool = True
    ) -> Dict[str, Any]:
        query = db.query(Grievance)
        if department:
            query = query.filter(Grievance.department == department)
        if district:
            query = query.filter(Grievance.district == district)

        grievances = query.all()
        if len(grievances) < min_cluster_size:
            return {
                "clusters_detected": 0,
                "recurring_grievances_identified": 0,
                "clusters": [],
                "engine_used": "Insufficient data (minimum records required: 3)"
            }

        # Group grievances by (Department, District, Category)
        groups: Dict[Tuple[str, str, str], List[Grievance]] = {}
        for g in grievances:
            key = (g.department, g.district, g.category)
            if key not in groups:
                groups[key] = []
            groups[key].append(g)

        detected_clusters = []
        total_recurring_count = 0
        engine_used = "GOVNEXA Local Semantic TF-IDF Engine"

        for (dept, dist, cat), group_items in groups.items():
            if len(group_items) < min_cluster_size:
                continue

            # Build text corpus for this subgroup
            corpus = [f"{g.title} {g.description}" for g in group_items]
            cleaned_corpus = [clean_text(doc) for doc in corpus]

            try:
                vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), min_df=1)
                tfidf_mat = vectorizer.fit_transform(cleaned_corpus)
                sim_matrix = cosine_similarity(tfidf_mat)
            except Exception:
                continue

            # Identify connected components above similarity threshold
            n = len(group_items)
            visited = [False] * n
            
            for i in range(n):
                if visited[i]:
                    continue
                
                # Breadth-first search / component collection
                cluster_indices = [i]
                visited[i] = True
                queue = [i]
                
                while queue:
                    curr = queue.pop(0)
                    for j in range(n):
                        if not visited[j] and sim_matrix[curr][j] >= similarity_threshold:
                            visited[j] = True
                            cluster_indices.append(j)
                            queue.append(j)

                if len(cluster_indices) >= min_cluster_size:
                    cluster_grievances = [group_items[idx] for idx in cluster_indices]
                    
                    # Extract cluster statistics
                    complaint_count = len(cluster_grievances)
                    total_recurring_count += complaint_count
                    
                    # Mark grievances as recurring in DB
                    for cg in cluster_grievances:
                        cg.is_recurring = True
                        cg.recurrence_count = complaint_count

                    # Extract extracted keywords and localities
                    cluster_texts = [f"{cg.title} {cg.description}" for cg in cluster_grievances]
                    keywords = extract_keywords(cluster_texts, top_n=6)
                    localities = list({cg.locality for cg in cluster_grievances if cg.locality})
                    dates = [cg.submission_date for cg in cluster_grievances if cg.submission_date]
                    
                    time_window = "Recent 30 days"
                    if dates:
                        earliest = min(dates).strftime("%d %b %Y")
                        latest = max(dates).strftime("%d %b %Y")
                        time_window = f"{earliest} to {latest}"

                    # Calculate evidence-strength / confidence score
                    # Based on cluster size (log scale) + avg pairwise similarity
                    cluster_sims = []
                    for idx_a in cluster_indices:
                        for idx_b in cluster_indices:
                            if idx_a != idx_b:
                                cluster_sims.append(sim_matrix[idx_a][idx_b])
                    avg_sim = float(np.mean(cluster_sims)) if cluster_sims else 0.5
                    confidence = round(min(0.96, max(0.65, 0.50 + 0.30 * avg_sim + 0.05 * math.log(complaint_count, 2))), 2)

                    # Synthesize Pattern and Hypothesis
                    top_kw_str = ", ".join(keywords[:4]) if keywords else cat.lower()
                    loc_str = f"in {localities[0]} and surrounding wards" if localities else f"across {dist}"
                    
                    observed_pattern = (
                        f"Cluster of {complaint_count} recurring grievances concentrated {loc_str} "
                        f"concerning {cat.lower()} issues involving {top_kw_str} ({time_window})."
                    )

                    # Determine possible root cause from domain KB
                    domain_info = DOMAIN_ROOT_CAUSE_PATTERNS.get(cat, DOMAIN_ROOT_CAUSE_PATTERNS.get("Water Supply"))
                    hypothesis_idx = hash(f"{dist}-{top_kw_str}") % len(domain_info["hypotheses"])
                    possible_root_cause = domain_info["hypotheses"][hypothesis_idx]
                    recommended_action = domain_info["recommendations"][hypothesis_idx]

                    # If Gemini API is configured and requested, augment root cause synthesis
                    if use_gemini and gemini_service.is_configured and complaint_count >= 5:
                        try:
                            gemini_out = gemini_service.analyze_grievance_cluster_sync(
                                cluster_name=f"{dist}: Recurring {cat} Issue",
                                department=dept,
                                district=dist,
                                category=cat,
                                complaints_sample=cluster_texts,
                                keywords=keywords
                            )
                            if gemini_out and "possible_root_cause" in gemini_out:
                                possible_root_cause = gemini_out["possible_root_cause"]
                                if "observed_pattern" in gemini_out:
                                    observed_pattern = gemini_out["observed_pattern"]
                                if "preventive_recommendation" in gemini_out:
                                    recommended_action = gemini_out["preventive_recommendation"]
                                if "confidence_score" in gemini_out:
                                    confidence = float(gemini_out["confidence_score"])
                                engine_used = "Hybrid TF-IDF + Gemini 1.5 Flash"
                        except Exception:
                            # Graceful fallback to verified domain KB
                            pass

                    # Supporting evidence object
                    sample_complaints = [
                        {
                            "grievance_id": cg.grievance_id,
                            "title": cg.title,
                            "locality": cg.locality,
                            "submission_date": cg.submission_date.strftime("%Y-%m-%d") if cg.submission_date else None
                        }
                        for cg in cluster_grievances[:4]
                    ]

                    supporting_evidence = {
                        "sample_complaints": sample_complaints,
                        "keywords": keywords,
                        "localities": localities[:6],
                        "time_window": time_window,
                        "sample_size": complaint_count,
                        "average_semantic_similarity": round(avg_sim, 3)
                    }

                    cluster_name = f"{dist}: Recurring {cat} Issue ({top_kw_str.split(',')[0].strip().title()})"

                    # Check if cluster already exists in DB to prevent duplicates
                    existing_cluster = db.query(RootCauseCluster).filter(
                        RootCauseCluster.cluster_name == cluster_name,
                        RootCauseCluster.district == dist,
                        RootCauseCluster.category == cat
                    ).first()

                    if not existing_cluster:
                        db_cluster = RootCauseCluster(
                            cluster_name=cluster_name,
                            department=dept,
                            district=dist,
                            category=cat,
                            complaint_count=complaint_count,
                            time_window=time_window,
                            observed_pattern=observed_pattern,
                            possible_root_cause=possible_root_cause,
                            supporting_evidence=supporting_evidence,
                            confidence_score=confidence,
                            status="hypothesis"
                        )
                        db.add(db_cluster)
                        db.flush()  # get id
                        cluster_id = db_cluster.id
                        
                        # Assign cluster_id to grievances
                        for cg in cluster_grievances:
                            cg.cluster_id = cluster_id

                        # Also generate an initial preventive recommendation
                        rec_id = f"REC-{dist[:3].upper()}-{utc_now().strftime('%y%m')}-{cluster_id:03d}"
                        recommendation = PreventiveRecommendation(
                            recommendation_id=rec_id,
                            cluster_id=cluster_id,
                            title=f"Preventive Remediation: {cluster_name}",
                            description=f"Actionable intervention to address recurring {cat.lower()} failures in {dist}.",
                            observed_pattern=observed_pattern,
                            possible_root_cause=possible_root_cause,
                            recommended_action=recommended_action,
                            responsible_department=dept,
                            target_district=dist,
                            priority="high" if complaint_count > 6 else "medium",
                            expected_outcome=f"Target 35-45% reduction in recurring complaints within 21 days of execution.",
                            expected_reduction_pct=38.0,
                            status="pending_review"
                        )
                        db.add(recommendation)
                        detected_clusters.append(db_cluster)
                    else:
                        existing_cluster.complaint_count = complaint_count
                        existing_cluster.supporting_evidence = supporting_evidence
                        existing_cluster.confidence_score = confidence
                        for cg in cluster_grievances:
                            cg.cluster_id = existing_cluster.id
                        detected_clusters.append(existing_cluster)

        db.commit()

        # Query all clusters in the database matching filter
        cluster_query = db.query(RootCauseCluster)
        if department:
            cluster_query = cluster_query.filter(RootCauseCluster.department == department)
        if district:
            cluster_query = cluster_query.filter(RootCauseCluster.district == district)
        all_clusters = cluster_query.order_by(RootCauseCluster.complaint_count.desc()).all()

        return {
            "clusters_detected": len(all_clusters),
            "recurring_grievances_identified": total_recurring_count,
            "clusters": all_clusters,
            "engine_used": engine_used
        }

ai_engine = GrievanceIntelligenceEngine()
