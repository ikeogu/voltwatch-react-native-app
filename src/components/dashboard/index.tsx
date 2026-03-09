// src/components/dashboard/index.tsx
import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Animated, TouchableOpacity, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Defs, LinearGradient as SvgGradient, Stop, Rect } from 'react-native-svg';
import { Colors, Spacing, Radius, FontSize, FontFamily } from '../../constants/theme';
import { WeeklyUsagePoint, LiveData, ApplianceBreakdownItem } from '../../types';
import { formatNGN, formatKwh, formatDays } from '../../utils/format';

const { width: SCREEN_W } = Dimensions.get('window');

// ── UnitCard ──────────────────────────────────────────────────────────────

interface UnitCardProps {
  units: number;
  daysRemaining: number | null;
  dailyAvg: number;
  ratePerKwh: number;
  tariffBand: string;
  isCritical: boolean;
  dailyCostNgn: number;
  onRecharge: () => void;
}

export const UnitCard: React.FC<UnitCardProps> = ({
  units, daysRemaining, dailyAvg, ratePerKwh, tariffBand,
  isCritical, dailyCostNgn, onRecharge,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isCritical) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.6, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [isCritical]);

  const fillPct = Math.min(100, Math.max(0, (units / 100) * 100));
  const barColor = isCritical ? Colors.red : units < 30 ? Colors.orange : Colors.volt;

  return (
    <LinearGradient
      colors={isCritical ? ['#1a0a0a', '#0F1729'] : ['#1a2040', '#0F1729']}
      style={[styles.unitCard, { borderColor: isCritical ? 'rgba(239,68,68,0.35)' : Colors.voltBorder }]}
    >
      {/* Top row */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View>
          <Text style={styles.unitLabel}>REMAINING UNITS</Text>
          <Animated.Text style={[styles.unitBig, { color: barColor, opacity: isCritical ? pulseAnim : 1 }]}>
            {units.toFixed(1)}
          </Animated.Text>
          <Text style={styles.unitSub}>kWh</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={[styles.bandBadge, { backgroundColor: Colors.voltSubtle }]}>
            <Text style={[styles.bandText, { color: Colors.volt }]}>Band {tariffBand}</Text>
          </View>
          <Text style={[styles.bandSub, { marginTop: 6 }]}>₦{ratePerKwh}/kWh</Text>
        </View>
      </View>

      {/* Days remaining */}
      <View style={{ marginTop: Spacing.sm }}>
        {daysRemaining !== null ? (
          <Text style={[styles.daysText, { color: isCritical ? Colors.red : Colors.green }]}>
            {isCritical ? '🚨' : '⏱'} ~{formatDays(daysRemaining)} remaining at current usage
          </Text>
        ) : (
          <Text style={styles.daysText}>Add appliances to see estimated days</Text>
        )}
      </View>

      {/* Progress bar */}
      <View style={styles.progressBg}>
        <Animated.View style={[styles.progressFill, { width: `${fillPct}%` as any, backgroundColor: barColor }]} />
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>DAILY AVG</Text>
          <Text style={styles.statVal}>{formatKwh(dailyAvg)}</Text>
        </View>
        <View style={[styles.statItem, { borderLeftWidth: 1, borderLeftColor: Colors.border, paddingLeft: Spacing.md }]}>
          <Text style={styles.statLabel}>DAILY COST</Text>
          <Text style={[styles.statVal, { color: Colors.orange }]}>{formatNGN(dailyCostNgn)}</Text>
        </View>
        <TouchableOpacity onPress={onRecharge} style={styles.rechargeBtn}>
          <Text style={styles.rechargeBtnText}>+ Recharge</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
};

// ── WeeklyChart ───────────────────────────────────────────────────────────

interface WeeklyChartProps {
  data: WeeklyUsagePoint[];
}

export const WeeklyChart: React.FC<WeeklyChartProps> = ({ data }) => {
  if (!data.length) return null;

  const chartW = SCREEN_W - Spacing.xl * 2 - Spacing.lg * 2;
  const chartH = 80;
  const maxVal = Math.max(...data.map(d => d.kwh), 1);
  const barW = (chartW - (data.length - 1) * 6) / data.length;

  return (
    <View style={styles.chartContainer}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartH, gap: 6 }}>
        {data.map((point, i) => {
          const h = Math.max(8, (point.kwh / maxVal) * chartH);
          const isToday = i === data.length - 1;
          const isPeak = point.kwh === maxVal;
          return (
            <View key={point.full_date} style={{ flex: 1, alignItems: 'center' }}>
              <View style={[styles.bar, {
                height: h,
                backgroundColor: isPeak ? Colors.volt : isToday ? 'rgba(245,197,24,0.5)' : 'rgba(245,197,24,0.18)',
                borderRadius: 4,
              }]} />
              <Text style={styles.barLabel}>{point.date}</Text>
              {point.is_estimated && <View style={styles.estimatedDot} />}
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: Spacing.sm, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.volt }} />
          <Text style={styles.legendText}>Actual</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(245,197,24,0.3)', borderWidth: 1, borderColor: Colors.voltBorder }} />
          <Text style={styles.legendText}>Estimated</Text>
        </View>
      </View>
    </View>
  );
};

// ── ApplianceRow ──────────────────────────────────────────────────────────

interface ApplianceRowProps {
  item: ApplianceBreakdownItem;
  isLast?: boolean;
}

export const ApplianceRow: React.FC<ApplianceRowProps> = ({ item, isLast }) => {
  const pct = item.usage_percentage;
  const barColor = pct > 40 ? Colors.red : pct > 25 ? Colors.orange : Colors.volt;

  return (
    <View style={[styles.applianceRow, !isLast && { borderBottomWidth: 1, borderBottomColor: Colors.border }]}>
      <View style={styles.applianceIcon}>
        <Text style={{ fontSize: 18 }}>{iconMap[item.icon] ?? '⚡'}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: Spacing.md }}>
        <Text style={styles.applianceName}>{item.name}</Text>
        <Text style={styles.applianceSub}>{item.wattage}W · {item.daily_hours}hrs/day</Text>
        <View style={[styles.applianceBar, { marginTop: 4 }]}>
          <View style={[styles.applianceBarFill, { width: `${pct}%` as any, backgroundColor: barColor }]} />
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', marginLeft: Spacing.md }}>
        <Text style={[styles.appliancePct, { color: barColor }]}>{pct}%</Text>
        <Text style={styles.applianceCost}>{formatNGN(item.daily_cost_ngn)}/day</Text>
      </View>
    </View>
  );
};

// ── LiveDataCard ──────────────────────────────────────────────────────────

export const LiveDataCard: React.FC<{ data: LiveData }> = ({ data }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (data.is_online) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.3, duration: 1200, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [data.is_online]);

  return (
    <View style={styles.liveCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md }}>
        <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
        <Text style={styles.liveLabel}>LIVE · IoT Device</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: Spacing.md }}>
        {[
          { label: 'VOLTAGE', val: data.voltage ? `${data.voltage}V` : '--', color: Colors.blue },
          { label: 'CURRENT', val: data.current ? `${data.current}A` : '--', color: Colors.orange },
          { label: 'POWER', val: data.power_watts ? `${(data.power_watts / 1000).toFixed(2)}kW` : '--', color: Colors.volt },
        ].map(({ label, val, color }) => (
          <View key={label} style={{ flex: 1 }}>
            <Text style={styles.liveMetricLabel}>{label}</Text>
            <Text style={[styles.liveMetricVal, { color }]}>{val}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

// ── Icon map ──────────────────────────────────────────────────────────────

const iconMap: Record<string, string> = {
  Snowflake: '❄️', Wind: '💨', Square: '🧊', Box: '📦',
  Flame: '🔥', Zap: '⚡', Droplets: '💧', Coffee: '☕',
  RefreshCw: '🔄', Lightbulb: '💡', Minus: '➖', Monitor: '🖥',
  Wifi: '📡', Laptop: '💻', Smartphone: '📱', Battery: '🔋',
};

// ── Styles ────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  unitCard: { borderRadius: Radius.xl, borderWidth: 1, padding: Spacing.xl, marginBottom: Spacing.lg },
  unitLabel: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1.5 },
  unitBig: { fontSize: 52, fontFamily: FontFamily.syneExtraBold, lineHeight: 56 },
  unitSub: { color: Colors.textMuted, fontSize: FontSize.md, fontFamily: FontFamily.dm, marginTop: -4 },
  bandBadge: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  bandText: { fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 0.5 },
  bandSub: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm },
  daysText: { color: Colors.green, fontSize: FontSize.sm, fontFamily: FontFamily.dm },
  progressBg: { height: 5, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 3, marginTop: Spacing.md, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.md, gap: Spacing.md },
  statItem: { flex: 1 },
  statLabel: { color: Colors.textMuted, fontSize: 9, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1 },
  statVal: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.syne, marginTop: 2 },
  rechargeBtn: { backgroundColor: Colors.voltSubtle, borderWidth: 1, borderColor: Colors.voltBorder, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  rechargeBtnText: { color: Colors.volt, fontSize: FontSize.sm, fontFamily: FontFamily.syneExtraBold },

  chartContainer: { backgroundColor: Colors.bg4, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg },
  bar: { width: '100%' },
  barLabel: { color: Colors.textMuted, fontSize: 9, fontFamily: FontFamily.dm, marginTop: 4 },
  estimatedDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: Colors.textSubtle, marginTop: 2 },
  legendText: { color: Colors.textSubtle, fontSize: 10, fontFamily: FontFamily.dm },

  applianceRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.md },
  applianceIcon: { width: 36, height: 36, backgroundColor: Colors.bg5, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  applianceName: { color: Colors.text, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium },
  applianceSub: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 1 },
  applianceBar: { height: 3, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' },
  applianceBarFill: { height: '100%', borderRadius: 2 },
  appliancePct: { fontSize: FontSize.md, fontFamily: FontFamily.syne },
  applianceCost: { color: Colors.textMuted, fontSize: 10, fontFamily: FontFamily.dm, marginTop: 2 },

  liveCard: { backgroundColor: Colors.bg4, borderWidth: 1, borderColor: 'rgba(59,130,246,0.25)', borderRadius: Radius.lg, padding: Spacing.lg },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.green, marginRight: 6, shadowColor: Colors.green, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 4 },
  liveLabel: { color: Colors.green, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1 },
  liveMetricLabel: { color: Colors.textMuted, fontSize: 9, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1 },
  liveMetricVal: { fontSize: FontSize.xl, fontFamily: FontFamily.syneExtraBold, marginTop: 2 },
});
