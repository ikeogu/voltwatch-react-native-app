// src/screens/subscription/SubscriptionScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Linking, Alert, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { subscriptionApi } from '../../services/api';
import { Plan } from '../../types';
import { VoltButton, Badge, Card } from '../../components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../constants/theme';
import { useAppSelector } from '../../store';

const PLAN_FEATURES: Record<string, string[]> = {
  free: ['1 meter', 'Manual tracking', 'Basic alerts', '7-day trial included'],
  basic: ['Up to 3 meters', 'Shared meter / estate', 'All alert types', 'Usage history'],
  pro: ['Up to 5 meters', 'IoT device integration', 'Per-appliance live data', 'AI insights & weekly reports', 'Analytics export'],
  estate: ['Up to 20 meters', '5 IoT devices', 'Landlord billing dashboard', 'Tenant management', 'All Pro features'],
};

export default function SubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAppSelector(s => s.auth);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

  useEffect(() => {
    subscriptionApi.get().then(r => setPlans(Object.values(r.data.plans as any)));
  }, []);

  const handleCheckout = async (plan: string) => {
    setCheckoutLoading(plan);
    try {
      const res = await subscriptionApi.checkout(plan);
      await Linking.openURL(res.data.checkout_url);
    } catch {
      Alert.alert('Error', 'Failed to open checkout. Please try again.');
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Subscription',
      'Your access will continue until the end of your current billing period. Are you sure?',
      [
        { text: 'Keep Subscription', style: 'cancel' },
        { text: 'Cancel', style: 'destructive', onPress: async () => {
          await subscriptionApi.cancel();
          Alert.alert('Cancelled', 'Your subscription has been cancelled.');
        }},
      ]
    );
  };

  const currentPlan = user?.subscription?.plan ?? 'free';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Upgrade Plan</Text>
          <Text style={styles.pageSub}>Unlock real-time monitoring, IoT hardware, and AI insights</Text>
        </View>

        {/* Trial banner */}
        {user?.subscription?.is_on_trial && (
          <View style={styles.trialBanner}>
            <Text style={styles.trialIcon}>⏳</Text>
            <Text style={styles.trialText}>Free trial active — upgrade before it ends to keep all features</Text>
          </View>
        )}

        {/* Plan cards */}
        {(['basic', 'pro', 'estate'] as const).map((planKey) => {
          const plan = plans.find(p => p.plan === planKey);
          const isPopular = planKey === 'pro';
          const isCurrent = currentPlan === planKey;
          const features = PLAN_FEATURES[planKey] ?? [];

          return (
            <View key={planKey} style={[styles.planCard, isPopular && styles.planCardPopular, isCurrent && styles.planCardCurrent]}>
              {isPopular && !isCurrent && (
                <View style={styles.popularBadge}><Text style={styles.popularBadgeText}>MOST POPULAR</Text></View>
              )}
              {isCurrent && (
                <View style={[styles.popularBadge, { backgroundColor: Colors.green }]}>
                  <Text style={styles.popularBadgeText}>CURRENT PLAN</Text>
                </View>
              )}

              <Text style={styles.planName}>{planKey.toUpperCase()}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: Spacing.lg }}>
                <Text style={[styles.planPrice, isPopular && { color: Colors.volt }]}>
                  ₦{(plan?.amount_ngn ?? 0).toLocaleString()}
                </Text>
                <Text style={styles.planPeriod}>/month</Text>
              </View>

              {features.map(f => (
                <View key={f} style={styles.featureRow}>
                  <Text style={{ color: Colors.green, marginRight: 8 }}>✓</Text>
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}

              <VoltButton
                label={isCurrent ? '✓ Active' : `Upgrade to ${planKey.charAt(0).toUpperCase() + planKey.slice(1)}`}
                onPress={() => !isCurrent && handleCheckout(planKey)}
                variant={isCurrent ? 'secondary' : isPopular ? 'primary' : 'ghost'}
                disabled={isCurrent}
                loading={checkoutLoading === planKey}
                style={{ marginTop: Spacing.lg }}
              />
            </View>
          );
        })}

        {/* Payment note */}
        <View style={styles.paymentNote}>
          <Text style={styles.paymentNoteText}>💳 Powered by Paystack · Card, Bank Transfer & USSD accepted</Text>
        </View>

        {/* Cancel option */}
        {currentPlan !== 'free' && (
          <TouchableOpacity style={{ alignItems: 'center', marginTop: Spacing.xl }} onPress={handleCancel}>
            <Text style={{ color: Colors.red, fontSize: FontSize.sm, fontFamily: FontFamily.dm }}>Cancel subscription</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.xl },
  header: { marginBottom: Spacing.xl },
  pageTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text, marginBottom: 4 },
  pageSub: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm },
  trialBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.orangeSubtle, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.lg, borderWidth: 1, borderColor: 'rgba(249,115,22,0.3)' },
  trialIcon: { fontSize: 20 },
  trialText: { flex: 1, color: Colors.orange, fontSize: FontSize.sm, fontFamily: FontFamily.dm, lineHeight: 18 },
  planCard: { backgroundColor: Colors.bg3, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, padding: Spacing.xl, marginBottom: Spacing.lg, position: 'relative' },
  planCardPopular: { borderColor: Colors.voltBorder, backgroundColor: 'rgba(26,32,64,0.8)' },
  planCardCurrent: { borderColor: Colors.green, backgroundColor: Colors.greenSubtle },
  popularBadge: { position: 'absolute', top: -1, right: Spacing.lg, backgroundColor: Colors.volt, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  popularBadgeText: { color: Colors.black, fontSize: 9, fontFamily: FontFamily.syneExtraBold, letterSpacing: 0.5 },
  planName: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 2, marginBottom: Spacing.xs },
  planPrice: { color: Colors.text, fontSize: 36, fontFamily: FontFamily.syneExtraBold },
  planPeriod: { color: Colors.textMuted, fontSize: FontSize.md, fontFamily: FontFamily.dm, marginLeft: 4 },
  featureRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  featureText: { color: Colors.text, fontSize: FontSize.sm, fontFamily: FontFamily.dm },
  paymentNote: { alignItems: 'center', padding: Spacing.md },
  paymentNoteText: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, textAlign: 'center' },
});
