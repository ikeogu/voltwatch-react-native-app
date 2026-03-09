// src/types/index.ts
// ── Auth ──────────────────────────────────────────────────────────────────

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'user' | 'landlord' | 'admin';
  avatar_url: string | null;
  timezone: string;
  notifications_enabled: boolean;
  plan: PlanName;
  subscription: SubscriptionInfo | null;
  has_meter: boolean;
}

export interface SubscriptionInfo {
  plan: PlanName;
  status: 'active' | 'trial' | 'cancelled' | 'expired';
  is_on_trial: boolean;
  trial_ends_at: string | null;
  current_period_end: string | null;
  has_iot: boolean;
  has_shared_meter: boolean;
  has_ai_insights: boolean;
}

export type PlanName = 'free' | 'basic' | 'pro' | 'estate';

// ── Meter ─────────────────────────────────────────────────────────────────

export interface Meter {
  id: number;
  nickname: string;
  meter_number: string;
  type: 'prepaid' | 'postpaid' | 'shared';
  disco: string | null;
  is_primary: boolean;
  current_units: number;
  days_remaining: number | null;
  daily_cost_ngn: number;
  tariff_band: { code: string; rate: number };
  is_critically_low: boolean;
}

export type DiscoCode =
  | 'ikeja' | 'eko' | 'aedc' | 'enugu' | 'phed'
  | 'kedco' | 'ibedc' | 'benin' | 'jos' | 'kano' | 'yola';

export interface TariffBand {
  id: number;
  code: string;
  name: string;
  rate_per_kwh: number;
  min_supply_hours: number;
  description: string;
}

// ── Dashboard ─────────────────────────────────────────────────────────────

export interface DashboardData {
  has_meter: boolean;
  setup_required?: boolean;
  meter: { id: number; nickname: string; type: string; disco: string | null };
  units: {
    current: number;
    daily_avg: number;
    days_remaining: number | null;
    depletion_at: string | null;
    is_critically_low: boolean;
    units_last_updated_at: string | null;
  };
  costs: {
    tariff_band: string;
    rate_per_kwh: number;
    daily_cost_ngn: number;
    monthly_estimate_ngn: number;
  };
  last_recharge: { units_added: number; amount_paid: number; recharged_at: string } | null;
  top_consumers: ApplianceBreakdownItem[];
  unread_alert_count: number;
  alerts_preview: AlertPreview[];
  weekly_usage: WeeklyUsagePoint[];
  live_data: LiveData | null;
  insights: Insight[];
}

export interface ApplianceBreakdownItem {
  appliance_id: number;
  name: string;
  icon: string;
  quantity: number;
  wattage: number;
  daily_hours: number;
  daily_kwh: number;
  daily_cost_ngn: number;
  usage_percentage: number;
}

export interface WeeklyUsagePoint {
  date: string;
  full_date: string;
  kwh: number;
  cost_ngn: number;
  is_estimated: boolean;
}

export interface LiveData {
  is_online: boolean;
  voltage: number | null;
  current: number | null;
  power_watts: number | null;
  power_factor: number | null;
  last_seen_at: string | null;
}

export interface Insight {
  type: string;
  icon: string;
  message: string;
}

// ── Recharge ──────────────────────────────────────────────────────────────

export interface Recharge {
  id: number;
  units_added: number;
  amount_paid: number;
  cost_per_unit: number;
  masked_token: string | null;
  source: 'manual' | 'iot_scan' | 'api';
  notes: string | null;
  recharged_at: string;
  created_at: string;
}

export interface RechargesSummary {
  total_units_bought: number;
  total_spent_ngn: number;
  this_month_spent: number;
  recharge_count: number;
}

// ── Appliances ────────────────────────────────────────────────────────────

export interface ApplianceType {
  id: number;
  name: string;
  slug: string;
  icon_name: string;
  avg_wattage: number;
  is_always_on: boolean;
}

export interface Appliance extends ApplianceBreakdownItem {
  quantity: number;
  daily_hours: number;
  is_always_on: boolean;
  monthly_kwh: number;
  monthly_cost_ngn: number;
}

// ── Analytics ─────────────────────────────────────────────────────────────

export type AnalyticsPeriod = 'week' | 'month' | '3months' | 'year';

export interface AnalyticsData {
  period: AnalyticsPeriod;
  chart_data: ChartPoint[];
  summary: {
    total_kwh: number;
    total_cost_ngn: number;
    avg_daily_kwh: number;
    avg_daily_cost: number;
    peak_day: { date: string; kwh: number } | null;
    change_pct: number | null;
    change_direction: 'up' | 'down' | null;
  };
  appliance_breakdown: ApplianceBreakdownItem[];
  insights: Insight[];
  tariff_info: { band: string; rate_kwh: number };
}

export interface ChartPoint {
  date: string;
  full_date: string;
  kwh: number;
  cost_ngn: number;
  is_estimated: boolean;
}

// ── Alerts ────────────────────────────────────────────────────────────────

export type AlertType =
  | 'low_units'
  | 'high_daily_usage'
  | 'estimated_depletion'
  | 'voltage_drop'
  | 'power_surge'
  | 'recharge_reminder';

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface AlertRule {
  id: number;
  type: AlertType;
  threshold_value: number | null;
  threshold_days: number | null;
  severity: AlertSeverity;
  notify_push: boolean;
  notify_sms: boolean;
  is_active: boolean;
  cooldown_minutes: number;
  last_fired_at: string | null;
}

export interface AlertPreview {
  id: number;
  title: string;
  message: string;
  severity: AlertSeverity;
  time: string;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  severity: AlertSeverity;
  status: 'sent' | 'read' | 'dismissed';
  meter: string | null;
  time: string;
  read_at: string | null;
}

// ── Estate ────────────────────────────────────────────────────────────────

export interface EstateMember {
  member_id: number;
  flat_label: string;
  name: string;
  phone: string;
  role: string;
  meter_units: number | null;
  kwh_30d: number;
  days_remaining: number | null;
  usage_pct: number;
}

export interface EstateDashboard {
  estate: { id: number; name: string; address: string };
  totals: { member_count: number; total_units: number; total_kwh_30d: number };
  members: EstateMember[];
  invite_code: string;
}

// ── IoT ───────────────────────────────────────────────────────────────────

export interface IoTDevice {
  id: number;
  device_id: string;
  nickname: string;
  meter: string;
  status: 'online' | 'offline' | 'pairing' | 'error';
  is_online: boolean;
  last_voltage: number | null;
  last_current: number | null;
  last_power: number | null;
  last_seen: string | null;
  firmware: string | null;
}

// ── Subscription ──────────────────────────────────────────────────────────

export interface Plan {
  plan: PlanName;
  amount_ngn: number;
  max_meters: number;
  max_iot_devices: number;
  has_shared_meter: boolean;
  has_analytics_export: boolean;
  has_ai_insights: boolean;
}

// ── API ───────────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: { current_page: number; last_page: number };
}
