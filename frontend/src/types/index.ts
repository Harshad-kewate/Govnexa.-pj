export type Role = 'admin' | 'officer' | 'analyst';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  department?: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  role: Role;
  full_name: string;
  email: string;
}

export interface Grievance {
  id: number;
  grievance_id: string;
  title: string;
  description: string;
  department: string;
  category: string;
  district: string;
  locality?: string;
  latitude?: number;
  longitude?: number;
  submission_date: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'escalated';
  priority: 'low' | 'medium' | 'high' | 'critical';
  is_recurring: boolean;
  recurrence_count: number;
  cluster_id?: number;
  resolution_date?: string;
  resolution_notes?: string;
  officer_feedback?: string;
  created_at: string;
}

export interface SupportingEvidence {
  sample_complaints: Array<{
    grievance_id: string;
    title: string;
    locality?: string;
    submission_date?: string;
  }>;
  keywords: string[];
  localities: string[];
  time_window: string;
  sample_size: number;
  average_semantic_similarity?: number;
}

export interface RootCauseCluster {
  id: number;
  cluster_name: string;
  department: string;
  district: string;
  category: string;
  complaint_count: number;
  time_window?: string;
  observed_pattern: string;
  possible_root_cause: string;
  supporting_evidence?: SupportingEvidence;
  confidence_score: number;
  status: 'hypothesis' | 'validated' | 'rejected';
  validated_by?: string;
  validation_notes?: string;
  validated_at?: string;
  created_at: string;
}

export interface PreventiveRecommendation {
  id: number;
  recommendation_id: string;
  cluster_id?: number;
  title: string;
  description: string;
  observed_pattern?: string;
  possible_root_cause: string;
  recommended_action: string;
  responsible_department: string;
  target_district?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  expected_outcome?: string;
  expected_reduction_pct: number;
  status: 'pending_review' | 'accepted' | 'rejected' | 'in_progress' | 'completed';
  officer_feedback?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
}

export interface InterventionUpdate {
  id: number;
  intervention_id: number;
  updated_by: string;
  status_change?: string;
  progress_percentage: number;
  notes: string;
  created_at: string;
}

export interface Intervention {
  id: number;
  intervention_id: string;
  recommendation_id?: number;
  title: string;
  description: string;
  department: string;
  district: string;
  target_category: string;
  start_date: string;
  target_end_date: string;
  actual_end_date?: string;
  status: 'pending' | 'approved' | 'in_progress' | 'under_review' | 'completed';
  baseline_count: number;
  post_intervention_count: number;
  observed_reduction_pct: number;
  evaluation_notes?: string;
  assigned_officer?: string;
  created_by?: string;
  created_at: string;
  updates?: InterventionUpdate[];
}

export interface PredictiveRiskItem {
  district: string;
  department: string;
  category: string;
  risk_level: 'High' | 'Medium' | 'Low';
  risk_color: string;
  composite_score: number;
  growth_rate_pct: number;
  recurrence_rate_pct: number;
  recent_count: number;
  projected_next_30d: number;
  supporting_indicators: string[];
  prediction_period: string;
  explanation: string;
}

export interface DashboardKPIs {
  total_grievances: number;
  resolved_grievances: number;
  pending_grievances: number;
  in_progress_grievances: number;
  recurring_grievances: number;
  recurrence_rate_pct: number;
  high_priority_issues: number;
  active_interventions: number;
  total_interventions: number;
  root_cause_clusters: number;
}

export interface DistrictPoint {
  district: string;
  total: number;
  recurring: number;
  pending: number;
  in_progress?: number;
  resolved?: number;
  lat: number;
  lng: number;
  recurrence_rate: number;
  risk_level: 'Critical' | 'High' | 'Medium' | 'Low' | 'No Data';
  top_categories?: Array<{ category: string; count: number }>;
  departments?: Array<{ department: string; count: number }>;
  has_data: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  notification_type:
    | 'new_grievance'
    | 'high_risk_grievance'
    | 'new_analysis'
    | 'intervention_assigned'
    | 'intervention_status'
    | 'critical_recurrence'
    | 'system';
  severity: 'info' | 'warning' | 'critical' | 'success';
  target_role: string;
  related_entity_type?: string;
  related_entity_id?: string;
  link_url?: string;
  is_read: boolean;
  read_by?: string;
  created_at: string;
}

export interface NotificationListResponse {
  unread_count: number;
  total: number;
  items: NotificationItem[];
}

export interface RecentActivity {
  id: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  actor: string;
  details: string;
  timestamp: string;
}

export interface GrievanceDetailResponse {
  grievance: Grievance;
  cluster_info?: {
    id: number;
    cluster_name: string;
    observed_pattern: string;
    possible_root_cause: string;
    confidence_score: number;
    status: string;
  } | null;
  similar_grievances: Array<{
    id: number;
    grievance_id: string;
    title: string;
    locality?: string;
    status: string;
    submission_date: string;
  }>;
  related_intervention?: {
    id: number;
    intervention_id: string;
    title: string;
    status: string;
    start_date: string;
    observed_reduction_pct: number;
  } | null;
}
