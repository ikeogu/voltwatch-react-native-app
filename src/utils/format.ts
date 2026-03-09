// src/utils/format.ts
import { format, formatDistanceToNow, parseISO } from 'date-fns';

export const formatNGN = (amount: number): string => {
  if (amount >= 1000000) return `₦${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `₦${(amount / 1000).toFixed(1)}k`;
  return `₦${amount.toFixed(0)}`;
};

export const formatNGNFull = (amount: number): string =>
  `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatKwh = (kwh: number): string => {
  if (kwh < 1) return `${(kwh * 1000).toFixed(0)}Wh`;
  return `${kwh.toFixed(1)} kWh`;
};

export const formatDays = (days: number): string => {
  if (days < 1) return `${Math.round(days * 24)} hours`;
  if (days === 1) return '1 day';
  return `${days.toFixed(1)} days`;
};

export const formatDate = (dateStr: string): string => {
  try { return format(parseISO(dateStr), 'MMM d, yyyy'); }
  catch { return dateStr; }
};

export const formatRelative = (dateStr: string): string => {
  try { return formatDistanceToNow(parseISO(dateStr), { addSuffix: true }); }
  catch { return dateStr; }
};

export const formatPhoneDisplay = (phone: string): string =>
  phone.replace(/^(\+234|0)(\d{3})(\d{3})(\d{4})$/, '+234 $2 $3 $4');

export const maskMeterNumber = (number: string): string =>
  '****' + number.slice(-4);

export const severityColor = (severity: string, colors: any): string =>
  ({ critical: colors.red, warning: colors.orange, info: colors.blue }[severity] ?? colors.textMuted);

export const planLabel = (plan: string): string =>
  ({ free: 'Free', basic: 'Basic', pro: 'Pro', estate: 'Estate' }[plan] ?? plan);
