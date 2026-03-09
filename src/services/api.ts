// src/services/api.ts
import axios, { AxiosInstance, AxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';
import {
  DashboardData, Meter, TariffBand, Recharge, RechargesSummary,
  ApplianceType, AnalyticsData, AnalyticsPeriod, AlertRule,
  Notification, EstateDashboard, IoTDevice, Plan, User,
} from '../types';

const BASE_URL =  process.env.EXPO_PUBLIC_API_URL ?? 'https://api.voltwatchapp.com/api/v1';
const TOKEN_KEY = 'voltwatch_token';

// ── Axios instance ────────────────────────────────────────────────────────

const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

// Request interceptor — attach token
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — handle 401
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      // Auth state handled by Redux — emit event or use navigation ref
    }
    return Promise.reject(error);
  }
);

// ── Token management ──────────────────────────────────────────────────────

export const tokenStorage = {
  save: (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
  get: () => SecureStore.getItemAsync(TOKEN_KEY),
  clear: () => SecureStore.deleteItemAsync(TOKEN_KEY),
};

// ── Auth ──────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: { name: string; email: string; phone: string; password: string; password_confirmation: string }) =>
    api.post<{ token: string; user: User }>('/auth/register', data),

  login: (data: { login: string; password: string }) =>
    api.post<{ token: string; user: User }>('/auth/login', data),

  logout: () => api.post('/auth/logout'),

  me: () => api.get<{ user: User }>('/auth/me'),

  updateProfile: (data: Partial<{ name: string; fcm_token: string; notifications_enabled: boolean }>) =>
    api.patch<{ user: User }>('/auth/me', data),

  changePassword: (data: { current_password: string; password: string; password_confirmation: string }) =>
    api.post('/auth/change-password', data),
};

// ── Reference data ────────────────────────────────────────────────────────

export const referenceApi = {
  tariffBands: () => api.get<{ tariff_bands: TariffBand[] }>('/tariff-bands'),
  applianceTypes: () => api.get<{ categories: Record<string, ApplianceType[]> }>('/appliance-types'),
};

// ── Dashboard ─────────────────────────────────────────────────────────────

export const dashboardApi = {
  get: () => api.get<DashboardData>('/dashboard'),
};

// ── Meters ────────────────────────────────────────────────────────────────

export const metersApi = {
  list: () => api.get<{ meters: Meter[] }>('/meters'),

  create: (data: {
    meter_number: string;
    nickname?: string;
    type: 'prepaid' | 'postpaid' | 'shared';
    tariff_band_id: number;
    disco?: string;
    current_units: number;
    tenant_count?: number;
  }) => api.post<{ meter: Meter }>('/meters', data),

  update: (meterId: number, data: Partial<{ nickname: string; tariff_band_id: number; current_units: number }>) =>
    api.patch<{ meter: Meter }>(`/meters/${meterId}`, data),

  delete: (meterId: number) => api.delete(`/meters/${meterId}`),
};

// ── Recharges ─────────────────────────────────────────────────────────────

export const rechargesApi = {
  list: (meterId: number, page = 1) =>
    api.get<{ recharges: Recharge[]; summary: RechargesSummary; pagination: any }>(
      `/meters/${meterId}/recharges?page=${page}`
    ),

  create: (meterId: number, data: {
    units_added: number;
    amount_paid: number;
    token_number?: string;
    recharged_at: string;
    notes?: string;
  }) => api.post<{ recharge: Recharge; new_balance: number; days_remaining: number }>(
    `/meters/${meterId}/recharges`, data
  ),

  delete: (rechargeId: number) => api.delete(`/recharges/${rechargeId}`),
};

// ── Appliances ────────────────────────────────────────────────────────────

export const appliancesApi = {
  list: (meterId: number) =>
    api.get<{ appliances: any[]; total_daily_kwh: number; total_daily_ngn: number; monthly_est_ngn: number }>(
      `/meters/${meterId}/appliances`
    ),

  create: (meterId: number, data: {
    appliance_type_id: number;
    nickname?: string;
    quantity: number;
    wattage?: number;
    daily_hours: number;
    is_always_on?: boolean;
  }) => api.post(`/meters/${meterId}/appliances`, data),

  update: (applianceId: number, data: any) => api.patch(`/appliances/${applianceId}`, data),
  delete: (applianceId: number) => api.delete(`/appliances/${applianceId}`),
};

// ── Analytics ─────────────────────────────────────────────────────────────

export const analyticsApi = {
  get: (meterId: number, period: AnalyticsPeriod = 'week') =>
    api.get<AnalyticsData>(`/meters/${meterId}/analytics?period=${period}`),
};

// ── Alerts ────────────────────────────────────────────────────────────────

export const alertsApi = {
  rules: (meterId: number) => api.get<{ alerts: AlertRule[] }>(`/meters/${meterId}/alerts`),

  createRule: (meterId: number, data: Partial<AlertRule>) =>
    api.post<{ alert: AlertRule }>(`/meters/${meterId}/alerts`, data),

  updateRule: (alertId: number, data: Partial<AlertRule>) =>
    api.patch<{ alert: AlertRule }>(`/alerts/${alertId}`, data),

  deleteRule: (alertId: number) => api.delete(`/alerts/${alertId}`),

  notifications: (page = 1) =>
    api.get<{ notifications: Notification[]; unread_count: number }>(`/notifications?page=${page}`),

  markRead: (logId: number) => api.post(`/notifications/${logId}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
};

// ── Estates ───────────────────────────────────────────────────────────────

export const estateApi = {
  create: (data: { name: string; address: string; city?: string; state?: string; max_tenants?: number }) =>
    api.post('/estates', data),

  join: (data: { invite_code: string; flat_label?: string; meter_id?: number }) =>
    api.post('/estates/join', data),

  dashboard: (estateId: number) =>
    api.get<EstateDashboard>(`/estates/${estateId}/dashboard`),
};

// ── IoT ───────────────────────────────────────────────────────────────────

export const iotApi = {
  list: () => api.get<{ devices: IoTDevice[] }>('/iot/devices'),

  pair: (data: { device_id: string; meter_id: number; nickname?: string; connection_type?: string }) =>
    api.post('/iot/devices/pair', data),

  live: (deviceId: number) => api.get(`/iot/devices/${deviceId}/live`),
};

// ── Subscriptions ─────────────────────────────────────────────────────────

export const subscriptionApi = {
  get: () => api.get<{ current: any; plans: Plan[] }>('/subscription'),
  checkout: (plan: string) => api.post<{ checkout_url: string; reference: string }>('/subscription/checkout', { plan }),
  cancel: () => api.post('/subscription/cancel'),
};

export default api;
