// src/screens/analytics/AnalyticsScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { analyticsApi } from '../../services/api';
import { AnalyticsData, AnalyticsPeriod } from '../../types';
import { useAppSelector } from '../../store';
import { Card, SectionHeader, EmptyState } from '../../components/common';
import { ApplianceRow } from '../../components/dashboard';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../constants/theme';
import { formatNGN, formatKwh, formatNGNFull } from '../../utils/format';

const PERIODS: { key: AnalyticsPeriod; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: '3months', label: '3 Months' },
  { key: 'year', label: 'Year' },
];

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const { data: dashboard } = useAppSelector(s => s.dashboard);
  const [period, setPeriod] = useState<AnalyticsPeriod>('week');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const meterId = dashboard?.meter?.id;

  useEffect(() => {
    if (!meterId) return;
    setLoading(true);
    analyticsApi.get(meterId, period).then(r => setAnalytics(r.data)).finally(() => setLoading(false));
  }, [meterId, period]);

  const chartMax = analytics ? Math.max(...analytics.chart_data.map(d => d.kwh), 1) : 1;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Analytics</Text>

        {/* Period tabs */}
        <View style={styles.tabs}>
          {PERIODS.map(p => (
            <TouchableOpacity key={p.key} style={[styles.tab, period === p.key && styles.tabActive]} onPress={() => setPeriod(p.key)}>
              <Text style={[styles.tabText, period === p.key && styles.tabTextActive]}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={{ paddingVertical: 60, alignItems: 'center' }}>
            <ActivityIndicator color={Colors.volt} />
          </View>
        ) : analytics ? (
          <>
            {/* Chart */}
            <Card style={{ marginBottom: Spacing.lg }}>
              <Text style={styles.chartTitle}>kWh / day</Text>
              <View style={styles.chartArea}>
                {analytics.chart_data.map((point, i) => {
                  const h = Math.max(8, (point.kwh / chartMax) * 100);
                  const isPeak = point.kwh === chartMax;
                  return (
                    <View key={point.full_date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                      <Text style={styles.barVal}>{point.kwh.toFixed(1)}</Text>
                      <View style={[styles.chartBar, {
                        height: h,
                        backgroundColor: isPeak ? Colors.volt : point.is_estimated ? 'rgba(245,197,24,0.2)' : 'rgba(245,197,24,0.45)',
                      }]} />
                      <Text style={styles.barDate}>{point.date}</Text>
                    </View>
                  );
                })}
              </View>
            </Card>

            {/* Summary stats */}
            <View style={styles.statsGrid}>
              {[
                { label: 'TOTAL kWh', val: formatKwh(analytics.summary.total_kwh), color: Colors.text },
                { label: 'TOTAL COST', val: formatNGN(analytics.summary.total_cost_ngn), color: Colors.orange },
                { label: 'DAILY AVG', val: formatKwh(analytics.summary.avg_daily_kwh), color: Colors.text },
                { label: 'AVG COST/DAY', val: formatNGN(analytics.summary.avg_daily_cost), color: Colors.text },
              ].map(({ label, val, color }) => (
                <Card key={label} style={styles.statCard}>
                  <Text style={styles.statLabel}>{label}</Text>
                  <Text style={[styles.statVal, { color }]}>{val}</Text>
                </Card>
              ))}
            </View>

            {/* Change indicator */}
            {analytics.summary.change_pct !== null && (
              <View style={[styles.changeBanner, { backgroundColor: analytics.summary.change_direction === 'up' ? Colors.redSubtle : Colors.greenSubtle }]}>
                <Text style={{ color: analytics.summary.change_direction === 'up' ? Colors.red : Colors.green, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium }}>
                  {analytics.summary.change_direction === 'up' ? '📈' : '📉'} {Math.abs(analytics.summary.change_pct)}% {analytics.summary.change_direction === 'up' ? 'more' : 'less'} usage vs previous period
                </Text>
              </View>
            )}

            {/* Insights */}
            {analytics.insights.length > 0 && (
              <View style={{ marginBottom: Spacing.lg }}>
                <SectionHeader title="Smart Insights" />
                {analytics.insights.map((ins, i) => (
                  <View key={i} style={styles.insightCard}>
                    <Text style={{ fontSize: 20 }}>{ins.icon}</Text>
                    <Text style={styles.insightText}>{ins.message}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Appliance breakdown */}
            {analytics.appliance_breakdown.length > 0 && (
              <View style={{ marginBottom: Spacing.lg }}>
                <SectionHeader title="Appliance Breakdown" />
                <Card>
                  {analytics.appliance_breakdown.map((item, i) => (
                    <ApplianceRow key={item.appliance_id} item={item} isLast={i === analytics.appliance_breakdown.length - 1} />
                  ))}
                </Card>
              </View>
            )}

            {/* Tariff info */}
            <Card style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.lg }}>
              <View>
                <Text style={styles.statLabel}>TARIFF BAND</Text>
                <Text style={{ color: Colors.volt, fontFamily: FontFamily.syne, fontSize: FontSize.lg }}>Band {analytics.tariff_info.band}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.statLabel}>RATE</Text>
                <Text style={{ color: Colors.text, fontFamily: FontFamily.syne, fontSize: FontSize.lg }}>₦{analytics.tariff_info.rate_kwh}/kWh</Text>
              </View>
            </Card>
          </>
        ) : (
          <EmptyState icon="📊" title="No data yet" subtitle="Add your appliances and log recharges to see analytics" />
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.xl },
  pageTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text, marginBottom: Spacing.lg },
  tabs: { flexDirection: 'row', backgroundColor: Colors.bg3, borderRadius: Radius.md, padding: 3, marginBottom: Spacing.lg },
  tab: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderRadius: Radius.sm - 2 },
  tabActive: { backgroundColor: Colors.volt },
  tabText: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.syne },
  tabTextActive: { color: Colors.black },
  chartTitle: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1, marginBottom: Spacing.md },
  chartArea: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 4 },
  chartBar: { width: '100%', borderRadius: 3 },
  barDate: { color: Colors.textSubtle, fontSize: 8, fontFamily: FontFamily.dm, marginTop: 3 },
  barVal: { color: Colors.textMuted, fontSize: 8, fontFamily: FontFamily.dm, marginBottom: 2 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.lg },
  statCard: { width: '48%', padding: Spacing.md },
  statLabel: { color: Colors.textMuted, fontSize: 9, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1, marginBottom: 4 },
  statVal: { fontSize: FontSize.lg, fontFamily: FontFamily.syne },
  changeBanner: { borderRadius: Radius.sm, padding: Spacing.md, marginBottom: Spacing.lg, alignItems: 'center' },
  insightCard: { flexDirection: 'row', backgroundColor: Colors.bg3, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, marginBottom: Spacing.sm, gap: Spacing.md, alignItems: 'flex-start' },
  insightText: { flex: 1, color: Colors.text, fontSize: FontSize.sm, fontFamily: FontFamily.dm, lineHeight: 20 },
});
