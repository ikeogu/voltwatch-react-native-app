import React, { useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  TouchableOpacity, StatusBar, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../../store';
import { fetchDashboard, setRefreshing } from '../../store/slices/dashboardSlice';
import { UnitCard, WeeklyChart, ApplianceRow, LiveDataCard } from '../../components/dashboard';
import { Card, SectionHeader, Badge, EmptyState, VoltButton, showError } from '../../components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../constants/theme';
import { formatNGN } from '../../utils/format';

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { data, isLoading, isRefreshing, error } = useAppSelector(s => s.dashboard);
  const { user } = useAppSelector(s => s.auth);

  useEffect(() => {
    dispatch(fetchDashboard());
  }, []);

  useEffect(() => {
    if (error) showError(error, 'Dashboard Error');
  }, [error]);

  const onRefresh = useCallback(() => {
    dispatch(setRefreshing(true));
    dispatch(fetchDashboard());
  }, []);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  if (isLoading && !data) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator color={Colors.volt} size="large" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  if (!data?.has_meter) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.noMeterHeader}>
          <View style={styles.logoMark}><Text style={{ fontSize: 22 }}>⚡</Text></View>
          <Text style={styles.appTitle}>VoltWatch</Text>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', padding: Spacing.xl }}>
          <EmptyState
            icon="📟"
            title="Add your first meter"
            subtitle="Set up your prepaid meter to start tracking units, daily costs and getting low-unit alerts."
            action={
              <VoltButton
                label="Set Up Meter →"
                onPress={() => router.push('/(onboarding)/meter-setup')}
              />
            }
          />
        </View>
      </View>
    );
  }

  const { units, costs, top_consumers, weekly_usage, insights, alerts_preview, unread_alert_count, last_recharge, live_data, meter } = data!;
  const TAB_BAR_HEIGHT = 56 + insets.bottom;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: TAB_BAR_HEIGHT + Spacing.xl }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={Colors.volt} />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{greeting} 👋</Text>
            <Text style={styles.userName}>{user?.name?.split(' ')[0] ?? 'User'}</Text>
          </View>
          <View style={styles.headerRight}>
            {unread_alert_count > 0 && (
              <TouchableOpacity style={styles.bellBtn} onPress={() => router.push('/(tabs)/alerts')}>
                <Text style={styles.bellIcon}>🔔</Text>
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>{unread_alert_count > 9 ? '9+' : unread_alert_count}</Text>
                </View>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.avatar} onPress={() => router.push('/(tabs)/more')}>
              <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() ?? 'U'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Trial banner ── */}
        {user?.subscription?.is_on_trial && (
          <TouchableOpacity style={styles.trialBanner} onPress={() => router.push('/subscription')}>
            <Text style={styles.trialText}>⚡ Free trial active — Upgrade to unlock all features →</Text>
          </TouchableOpacity>
        )}

        {/* ── Unit card ── */}
        <UnitCard
          units={units.current}
          daysRemaining={units.days_remaining}
          dailyAvg={units.daily_avg}
          ratePerKwh={costs.rate_per_kwh}
          tariffBand={costs.tariff_band}
          isCritical={units.is_critically_low}
          dailyCostNgn={costs.daily_cost_ngn}
          onRecharge={() => router.push('/(tabs)/recharge')}
        />

        {/* ── Live IoT ── */}
        {live_data?.is_online && (
          <View style={styles.section}>
            <SectionHeader
              title="Live Monitor"
              action={{ label: 'View Device', onPress: () => router.push('/iot') }}
            />
            <LiveDataCard data={live_data} />
          </View>
        )}

        {/* ── Insights ── */}
        {insights?.length > 0 && (
          <View style={styles.section}>
            {insights.map((insight, i) => (
              <View key={i} style={styles.insightCard}>
                <Text style={styles.insightIcon}>{insight.icon}</Text>
                <Text style={styles.insightText}>{insight.message}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ── Weekly chart ── */}
        <View style={styles.section}>
          <SectionHeader
            title="This Week"
            action={{ label: 'Full Analytics →', onPress: () => router.push('/(tabs)/analytics') }}
          />
          <WeeklyChart data={weekly_usage ?? []} />
        </View>

        {/* ── Cost summary ── */}
        <View style={[styles.section, styles.costRow]}>
          <Card style={styles.costCard}>
            <Text style={styles.costLabel}>MONTHLY EST.</Text>
            <Text style={styles.costVal}>{formatNGN(costs.monthly_estimate_ngn)}</Text>
            <Text style={styles.costSub}>at current rate</Text>
          </Card>
          <Card style={styles.costCard}>
            <Text style={styles.costLabel}>LAST RECHARGE</Text>
            <Text style={[styles.costVal, { color: Colors.green }]}>
              {last_recharge ? formatNGN(last_recharge.amount_paid) : '—'}
            </Text>
            {last_recharge && (
              <Text style={styles.costSub}>+{last_recharge.units_added.toFixed(1)} kWh</Text>
            )}
          </Card>
        </View>

        {/* ── Top consumers ── */}
        <View style={styles.section}>
          <SectionHeader
            title="Top Consumers"
            action={{ label: 'Manage →', onPress: () => router.push('/appliances') }}
          />
          {top_consumers?.length > 0 ? (
            <Card>
              {top_consumers.map((item, i) => (
                <ApplianceRow
                  key={item.appliance_id}
                  item={item}
                  isLast={i === top_consumers.length - 1}
                />
              ))}
            </Card>
          ) : (
            <Card>
              <TouchableOpacity onPress={() => router.push('/appliances')} style={styles.addApplianceBtn}>
                <Text style={{ fontSize: 28, marginBottom: Spacing.sm }}>🔌</Text>
                <Text style={styles.addApplianceTitle}>No appliances added</Text>
                <Text style={styles.addApplianceSub}>Add your AC, fridge and other devices to get accurate burn rate predictions</Text>
                <Badge label="+ Add Appliances" variant="volt" style={{ marginTop: Spacing.md }} />
              </TouchableOpacity>
            </Card>
          )}
        </View>

        {/* ── Recent alerts ── */}
        {alerts_preview?.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              title="Recent Alerts"
              action={{ label: 'View All →', onPress: () => router.push('/(tabs)/alerts') }}
            />
            {alerts_preview.slice(0, 3).map(alert => (
              <TouchableOpacity
                key={alert.id}
                style={[styles.alertCard, {
                  borderColor: alert.severity === 'critical' ? Colors.redBorder
                    : alert.severity === 'warning' ? 'rgba(249,115,22,0.25)'
                    : Colors.border
                }]}
                onPress={() => router.push('/(tabs)/alerts')}
              >
                <View style={[styles.alertDot, {
                  backgroundColor: alert.severity === 'critical' ? Colors.red
                    : alert.severity === 'warning' ? Colors.orange : Colors.blue
                }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.alertTitle}>{alert.title}</Text>
                  <Text style={styles.alertTime}>{alert.time}</Text>
                </View>
                <Text style={{ color: Colors.textSubtle, fontSize: FontSize.lg }}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  centered: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: Colors.textMuted, marginTop: Spacing.md, fontFamily: FontFamily.dm, fontSize: FontSize.sm },
  scroll: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg },

  noMeterHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.xl, paddingBottom: 0 },
  logoMark: { width: 40, height: 40, backgroundColor: Colors.volt, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  appTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xl, color: Colors.text },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.lg },
  greeting: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm },
  userName: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text, marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },

  bellBtn: { width: 40, height: 40, backgroundColor: Colors.bg4, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  bellIcon: { fontSize: 17 },
  bellBadge: { position: 'absolute', top: -2, right: -2, width: 17, height: 17, borderRadius: 9, backgroundColor: Colors.red, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.bg },
  bellBadgeText: { color: Colors.white, fontSize: 9, fontFamily: FontFamily.syneExtraBold },

  avatar: { width: 40, height: 40, backgroundColor: Colors.volt, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.lg, color: Colors.black },

  trialBanner: { backgroundColor: Colors.voltSubtle, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.voltBorder, marginBottom: Spacing.lg },
  trialText: { color: Colors.volt, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium, textAlign: 'center' },

  section: { marginBottom: Spacing.xl },

  insightCard: { flexDirection: 'row', backgroundColor: Colors.bg3, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, marginBottom: Spacing.sm, gap: Spacing.md, alignItems: 'flex-start' },
  insightIcon: { fontSize: 18, marginTop: 1 },
  insightText: { flex: 1, color: Colors.text, fontSize: FontSize.sm, fontFamily: FontFamily.dm, lineHeight: 21 },

  costRow: { flexDirection: 'row', gap: Spacing.md },
  costCard: { flex: 1, paddingVertical: Spacing.md },
  costLabel: { color: Colors.textMuted, fontSize: 10, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1, marginBottom: Spacing.xs },
  costVal: { color: Colors.text, fontSize: FontSize.xl, fontFamily: FontFamily.syne },
  costSub: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },

  addApplianceBtn: { alignItems: 'center', padding: Spacing.md },
  addApplianceTitle: { color: Colors.text, fontFamily: FontFamily.dmMedium, fontSize: FontSize.md, marginBottom: Spacing.xs },
  addApplianceSub: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, textAlign: 'center', lineHeight: 20, maxWidth: 260 },

  alertCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg3, borderRadius: Radius.md, borderWidth: 1, padding: Spacing.md, marginBottom: Spacing.sm, gap: Spacing.md },
  alertDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  alertTitle: { color: Colors.text, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium },
  alertTime: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },
});
