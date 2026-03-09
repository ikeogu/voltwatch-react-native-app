// src/screens/recharge/RechargeScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, RefreshControl, Alert, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { rechargesApi } from '../../services/api';
import { Recharge, RechargesSummary } from '../../types';
import { useAppSelector, useAppDispatch } from '../../store';
import { updateUnits } from '../../store/slices/dashboardSlice';
import { VoltButton, VoltInput, Card, SectionHeader, EmptyState } from '../../components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../constants/theme';
import { formatNGNFull, formatDate } from '../../utils/format';

const schema = z.object({
  units_added: z.string().min(1).refine(v => parseFloat(v) > 0, 'Enter valid units'),
  amount_paid: z.string().min(1).refine(v => parseFloat(v) > 0, 'Enter valid amount'),
  token_number: z.string().optional(),
  recharged_at: z.string().min(1, 'Select a date'),
  notes: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function RechargeScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { data: dashboard } = useAppSelector(s => s.dashboard);
  const [recharges, setRecharges] = useState<Recharge[]>([]);
  const [summary, setSummary] = useState<RechargesSummary | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const meterId = dashboard?.meter?.id;

  const { control, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { recharged_at: new Date().toISOString().split('T')[0] },
  });

  const loadRecharges = useCallback(async () => {
    if (!meterId) return;
    const res = await rechargesApi.list(meterId);
    console.log("SUMMARY:", res.data.summary);
    console.log("SUMMARY 2:", res.data?.data?.summary);
    setRecharges(res.data.recharges);
    setSummary(res.data.summary);
  }, [meterId]);

  useEffect(() => { loadRecharges().finally(() => setLoading(false)); }, [loadRecharges]);

  const onSubmit = async (data: FormData) => {
    if (!meterId) return;
    setSubmitting(true);
    try {
      const res = await rechargesApi.create(meterId, {
        units_added: parseFloat(data.units_added),
        amount_paid: parseFloat(data.amount_paid),
        token_number: data.token_number || undefined,
        recharged_at: data.recharged_at,
        notes: data.notes || undefined,
      });
      dispatch(updateUnits({ units: res.data.new_balance, days_remaining: res.data.days_remaining }));
      await loadRecharges();
      setShowModal(false);
      reset();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message ?? 'Failed to log recharge');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete Recharge', 'This will also reverse your unit balance. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await rechargesApi.delete(id);
        await loadRecharges();
      }},
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await loadRecharges(); setRefreshing(false); }} tintColor={Colors.volt} />}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>Recharge Log</Text>

        {/* Summary card */}
        {summary && (
          <View style={styles.summaryCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>SPENT THIS MONTH</Text>
              <Text style={styles.summaryBig}>{formatNGNFull(summary.this_month_spent)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={{ flex: 1, paddingLeft: Spacing.lg }}>
              <Text style={styles.summaryLabel}>TOTAL BOUGHT</Text>
              <Text style={styles.summaryVal}>{summary.total_units_bought.toFixed(1)} kWh</Text>
              <Text style={[styles.summaryVal, { color: Colors.textMuted, fontSize: FontSize.sm }]}>{summary.recharge_count} recharges</Text>
            </View>
          </View>
        )}

        {/* Add recharge button */}
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Text style={styles.addBtnIcon}>+</Text>
          <Text style={styles.addBtnText}>Log New Recharge</Text>
        </TouchableOpacity>

        {/* History */}
        <SectionHeader title="History" style={{ marginTop: Spacing.lg }} />

        {!loading && recharges.length === 0 && (
          <EmptyState icon="💳" title="No recharges yet" subtitle="Log your first recharge to start tracking your electricity spend." />
        )}

        {recharges.map((r, i) => (
          <TouchableOpacity
            key={r.id}
            style={styles.rechargeRow}
            onLongPress={() => handleDelete(r.id)}
            activeOpacity={0.75}
          >
            <View style={styles.rechargeLeft}>
              <View style={styles.rechargeDot} />
              <View>
                <Text style={styles.rechargeUnits}>+{r.units_added.toFixed(1)} kWh added</Text>
                <Text style={styles.rechargeDate}>{formatDate(r.recharged_at)}</Text>
                {r.masked_token && <Text style={styles.rechargeToken}>{r.masked_token}</Text>}
                {r.notes && <Text style={styles.rechargeNotes}>{r.notes}</Text>}
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.rechargeAmount}>{formatNGNFull(r.amount_paid)}</Text>
              <Text style={styles.rechargeCostPer}>₦{r.cost_per_unit}/kWh</Text>
              <Text style={[styles.rechargeSource, { color: r.source === 'manual' ? Colors.textSubtle : Colors.volt }]}>{r.source}</Text>
            </View>
          </TouchableOpacity>
        ))}

        <Text style={{ color: Colors.textSubtle, fontSize: FontSize.xs, fontFamily: FontFamily.dm, textAlign: 'center', marginTop: Spacing.xl }}>Long-press any entry to delete it</Text>
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Log Recharge Modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowModal(false)}>
        <View style={styles.modal}>
          <View style={styles.modalHandle} />
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xl }}>
              <Text style={styles.modalTitle}>Log Recharge</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Text style={{ color: Colors.textMuted, fontSize: FontSize.md, fontFamily: FontFamily.dm }}>Cancel</Text>
              </TouchableOpacity>
            </View>

            <Controller control={control} name="units_added"
              render={({ field: { onChange, value } }) => (
                <VoltInput label="UNITS ADDED (kWh)" placeholder="e.g. 50" value={value} onChangeText={onChange} keyboardType="decimal-pad" error={errors.units_added?.message} />
              )}
            />
            <Controller control={control} name="amount_paid"
              render={({ field: { onChange, value } }) => (
                <VoltInput label="AMOUNT PAID (₦)" placeholder="e.g. 4600" value={value} onChangeText={onChange} keyboardType="decimal-pad" error={errors.amount_paid?.message} />
              )}
            />
            <Controller control={control} name="token_number"
              render={({ field: { onChange, value } }) => (
                <VoltInput label="TOKEN NUMBER (OPTIONAL)" placeholder="1234-5678-9012-3456-7890" value={value ?? ''} onChangeText={onChange} keyboardType="numeric" />
              )}
            />
            <Controller control={control} name="recharged_at"
              render={({ field: { onChange, value } }) => (
                <VoltInput label="DATE RECHARGED" placeholder="YYYY-MM-DD" value={value} onChangeText={onChange} error={errors.recharged_at?.message} />
              )}
            />
            <Controller control={control} name="notes"
              render={({ field: { onChange, value } }) => (
                <VoltInput label="NOTES (OPTIONAL)" placeholder="Bought from agent, topped up via app..." value={value ?? ''} onChangeText={onChange} />
              )}
            />

            <View style={{ backgroundColor: Colors.voltSubtle, borderRadius: Radius.sm, padding: Spacing.md, marginBottom: Spacing.xl, borderWidth: 1, borderColor: Colors.voltBorder }}>
              <Text style={{ color: Colors.volt, fontSize: FontSize.xs, fontFamily: FontFamily.dm, lineHeight: 18 }}>
                💡 Your current meter balance will be updated automatically after logging this recharge.
              </Text>
            </View>

            <VoltButton label="Save Recharge" onPress={handleSubmit(onSubmit)} loading={submitting} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.xl },
  pageTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text, marginBottom: Spacing.lg },
  summaryCard: { flexDirection: 'row', backgroundColor: Colors.bg3, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.voltBorder, padding: Spacing.xl, marginBottom: Spacing.md },
  summaryLabel: { color: Colors.textMuted, fontSize: 9, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1, marginBottom: 4 },
  summaryBig: { color: Colors.volt, fontSize: FontSize.xxl, fontFamily: FontFamily.syneExtraBold },
  summaryDivider: { width: 1, backgroundColor: Colors.border, marginHorizontal: Spacing.lg },
  summaryVal: { color: Colors.text, fontSize: FontSize.lg, fontFamily: FontFamily.syne },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, backgroundColor: Colors.voltSubtle, borderWidth: 1.5, borderColor: Colors.voltBorder, borderStyle: 'dashed', borderRadius: Radius.md, padding: Spacing.lg },
  addBtnIcon: { color: Colors.volt, fontSize: FontSize.xl, fontFamily: FontFamily.syneExtraBold },
  addBtnText: { color: Colors.volt, fontSize: FontSize.md, fontFamily: FontFamily.syneExtraBold },
  rechargeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  rechargeLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, flex: 1 },
  rechargeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.green, marginTop: 5 },
  rechargeUnits: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmMedium },
  rechargeDate: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, marginTop: 2 },
  rechargeToken: { color: Colors.textSubtle, fontSize: FontSize.xs, fontFamily: 'monospace', marginTop: 2 },
  rechargeNotes: { color: Colors.textSubtle, fontSize: FontSize.xs, fontFamily: FontFamily.dm, fontStyle: 'italic', marginTop: 2 },
  rechargeAmount: { color: Colors.green, fontSize: FontSize.md, fontFamily: FontFamily.syne },
  rechargeCostPer: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },
  rechargeSource: { fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },
  modal: { flex: 1, backgroundColor: Colors.bg2, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginTop: Spacing.md },
  modalScroll: { padding: Spacing.xl },
  modalTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xl, color: Colors.text },
});
