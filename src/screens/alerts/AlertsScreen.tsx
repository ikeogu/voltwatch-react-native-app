import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar,
  ActivityIndicator, RefreshControl, Modal, Switch, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { alertsApi } from '../../services/api';
import { useAppDispatch, useAppSelector } from '../../store';
import { clearUnreadCount } from '../../store/slices/dashboardSlice';
import { showSuccess, showError, Card, VoltButton, VoltInput, Badge, Divider } from '../../components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../constants/theme';

const TABS = ['Notifications', 'Alert Rules'];

const SEVERITY_CONFIG: Record<string, { icon: string; color: string; bg: string }> = {
  critical: { icon: '🚨', color: Colors.red, bg: Colors.redSubtle },
  warning:  { icon: '⚠️',  color: Colors.orange, bg: Colors.orangeSubtle },
  info:     { icon: 'ℹ️',  color: Colors.blue, bg: Colors.blueSubtle },
};

const ALERT_TYPE_OPTIONS = [
  { value: 'low_units', label: 'Low Units', icon: '⚡', desc: 'Alert when units drop below threshold' },
  { value: 'daily_cost', label: 'Daily Cost', icon: '💸', desc: 'Alert when daily spend exceeds limit' },
  { value: 'voltage_drop', label: 'Voltage Drop', icon: '📉', desc: 'Alert when voltage drops (IoT only)' },
];

export default function AlertsScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { data: dashData } = useAppSelector(s => s.dashboard);
  const meterId = dashData?.meter?.id;

  const [activeTab, setActiveTab] = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [editRule, setEditRule] = useState<any | null>(null);
  const [ruleType, setRuleType] = useState('low_units');
  const [ruleThreshold, setRuleThreshold] = useState('20');
  const [rulePush, setRulePush] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const notifRes = await alertsApi.notifications();
      setNotifications(notifRes.data.notifications ?? []);
      dispatch(clearUnreadCount());

      if (meterId) {
        const rulesRes = await alertsApi.rules(meterId);
        setRules(rulesRes.data.alerts ?? []);
      }
    } catch {
      showError('Could not load alerts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadAll();
  }, []);

  const markRead = async (id: number) => {
    try {
      await alertsApi.markRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, status: 'read' } : n));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await alertsApi.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, status: 'read' })));
      showSuccess('All notifications marked as read');
    } catch {
      showError('Failed to mark all as read');
    }
  };

  const openAddRule = () => {
    setEditRule(null);
    setRuleType('low_units');
    setRuleThreshold('20');
    setRulePush(true);
    setShowRuleModal(true);
  };

  const openEditRule = (rule: any) => {
    setEditRule(rule);
    setRuleType(rule.type);
    setRuleThreshold(String(rule.threshold_value));
    setRulePush(rule.notify_push ?? true);
    setShowRuleModal(true);
  };

  const saveRule = async () => {
    const threshold = parseFloat(ruleThreshold);
    if (isNaN(threshold) || threshold <= 0) { showError('Enter a valid threshold value'); return; }

    setSaving(true);
    try {
      if (editRule) {
        await alertsApi.updateRule(editRule.id, {
          threshold_value: threshold,
          notify_push: rulePush,
        });
        showSuccess('Alert rule updated');
      } else {
        await alertsApi.createRule({
          meterId,
          type: ruleType,
          threshold_value: threshold,
          severity: ruleType === 'low_units' && threshold <= 10 ? 'critical' : 'warning',
          notify_push: rulePush,
          cooldown_minutes: 120,
        });
        showSuccess('Alert rule created');
      }
      setShowRuleModal(false);
      loadAll();
    } catch (e: any) {
      showError(e.response?.data?.message ?? 'Failed to save rule');
    } finally {
      setSaving(false);
    }
  };

  const deleteRule = (rule: any) => {
    Alert.alert(
      'Delete Rule',
      `Delete this ${rule.type.replace('_', ' ')} alert?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            setDeleting(rule.id);
            try {
              await alertsApi.deleteRule(rule.id);
              showSuccess('Alert rule deleted');
              loadAll();
            } catch {
              showError('Failed to delete rule');
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
  };

  const toggleRule = async (rule: any) => {
    try {
      await alertsApi.updateRule(rule.id, { is_active: !rule.is_active });
      setRules(prev => prev.map(r => r.id === rule.id ? { ...r, is_active: !r.is_active } : r));
    } catch {
      showError('Failed to update rule');
    }
  };

  const unreadCount = notifications.filter(n => n.status !== 'read').length;
  const TAB_BAR = 56 + insets.bottom;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Alerts</Text>
        {activeTab === 0 && unreadCount > 0 && (
          <TouchableOpacity onPress={markAllRead} style={styles.markAllBtn}>
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        )}
        {activeTab === 1 && (
          <TouchableOpacity onPress={openAddRule} style={styles.addBtn}>
            <Text style={styles.addBtnText}>+ Rule</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {TABS.map((tab, i) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === i && styles.tabActive]}
            onPress={() => setActiveTab(i)}
          >
            <Text style={[styles.tabText, activeTab === i && styles.tabTextActive]}>
              {tab}
              {i === 0 && unreadCount > 0 && (
                <Text style={{ color: Colors.volt }}> {unreadCount}</Text>
              )}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.volt} size="large" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: TAB_BAR + Spacing.xl }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.volt} />}
          showsVerticalScrollIndicator={false}
        >

          {/* ── Tab 0: Notifications ── */}
          {activeTab === 0 && (
            notifications.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={{ fontSize: 48, marginBottom: Spacing.lg }}>🔔</Text>
                <Text style={styles.emptyTitle}>No notifications yet</Text>
                <Text style={styles.emptySub}>You'll see low unit alerts, voltage drops, and daily cost warnings here.</Text>
              </View>
            ) : (
              notifications.map(n => {
                const s = SEVERITY_CONFIG[n.severity] ?? SEVERITY_CONFIG.info;
                const isUnread = n.status !== 'read';
                return (
                  <TouchableOpacity
                    key={n.id}
                    onPress={() => isUnread && markRead(n.id)}
                    activeOpacity={isUnread ? 0.7 : 1}
                  >
                    <View style={[styles.notifCard, isUnread && styles.notifUnread]}>
                      <View style={[styles.notifIconWrap, { backgroundColor: s.bg }]}>
                        <Text style={{ fontSize: 18 }}>{s.icon}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                          <Text style={[styles.notifTitle, isUnread && { color: Colors.text }]}>{n.title}</Text>
                          {isUnread && <View style={styles.unreadDot} />}
                        </View>
                        <Text style={styles.notifMsg}>{n.message}</Text>
                        <Text style={styles.notifTime}>{n.time ?? n.created_at}</Text>
                      </View>
                    </View>
                    <Divider />
                  </TouchableOpacity>
                );
              })
            )
          )}

          {/* ── Tab 1: Alert Rules ── */}
          {activeTab === 1 && (
            <View>
              <Text style={styles.rulesInfo}>
                Rules trigger push notifications when your meter hits the set threshold.
              </Text>

              {rules.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={{ fontSize: 48, marginBottom: Spacing.lg }}>⚙️</Text>
                  <Text style={styles.emptyTitle}>No alert rules</Text>
                  <Text style={styles.emptySub}>Create rules to get notified when units are low or costs are high.</Text>
                  <VoltButton label="+ Create Rule" onPress={openAddRule} style={{ marginTop: Spacing.xl }} />
                </View>
              ) : (
                rules.map(rule => {
                  const typeInfo = ALERT_TYPE_OPTIONS.find(t => t.value === rule.type);
                  return (
                    <Card key={rule.id} style={[styles.ruleCard, !rule.is_active && { opacity: 0.55 }]}>
                      <View style={styles.ruleRow}>
                        <Text style={{ fontSize: 22 }}>{typeInfo?.icon ?? '🔔'}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.ruleTitle}>{typeInfo?.label ?? rule.type}</Text>
                          <Text style={styles.ruleMeta}>
                            Threshold: <Text style={{ color: Colors.volt }}>{rule.threshold_value} {rule.type === 'low_units' ? 'kWh' : '₦'}</Text>
                            {'  ·  '}
                            <Badge
                              label={rule.severity}
                              variant={rule.severity === 'critical' ? 'red' : rule.severity === 'warning' ? 'orange' : 'blue'}
                              style={{ transform: [{ scale: 0.85 }] }}
                            />
                          </Text>
                        </View>
                        <Switch
                          value={rule.is_active}
                          onValueChange={() => toggleRule(rule)}
                          trackColor={{ false: Colors.bg5, true: Colors.voltSubtle }}
                          thumbColor={rule.is_active ? Colors.volt : Colors.textMuted}
                        />
                      </View>
                      <Divider style={{ marginVertical: Spacing.sm }} />
                      <View style={styles.ruleActions}>
                        <TouchableOpacity onPress={() => openEditRule(rule)} style={styles.ruleActionBtn}>
                          <Text style={styles.ruleEditText}>✏ Edit</Text>
                        </TouchableOpacity>
                        {deleting === rule.id
                          ? <ActivityIndicator color={Colors.red} size="small" />
                          : <TouchableOpacity onPress={() => deleteRule(rule)} style={styles.ruleActionBtn}>
                              <Text style={styles.ruleDeleteText}>✕ Delete</Text>
                            </TouchableOpacity>
                        }
                      </View>
                    </Card>
                  );
                })
              )}
            </View>
          )}

        </ScrollView>
      )}

      {/* Add / Edit Rule Modal */}
      <Modal visible={showRuleModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowRuleModal(false)}>
        <View style={[styles.modal, { paddingTop: insets.top + Spacing.lg }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editRule ? 'Edit Rule' : 'New Alert Rule'}</Text>
            <TouchableOpacity onPress={() => setShowRuleModal(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 60 }}>

            {/* Type selector — only on new rule */}
            {!editRule && (
              <View style={{ marginBottom: Spacing.xl }}>
                <Text style={styles.fieldLabel}>ALERT TYPE</Text>
                {ALERT_TYPE_OPTIONS.map(opt => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.typeOption, ruleType === opt.value && styles.typeOptionSelected]}
                    onPress={() => setRuleType(opt.value)}
                  >
                    <Text style={{ fontSize: 22 }}>{opt.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.typeOptionLabel, ruleType === opt.value && { color: Colors.volt }]}>{opt.label}</Text>
                      <Text style={styles.typeOptionDesc}>{opt.desc}</Text>
                    </View>
                    <View style={[styles.radio, ruleType === opt.value && styles.radioSelected]}>
                      {ruleType === opt.value && <View style={styles.radioDot} />}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <VoltInput
              label={ruleType === 'low_units' ? 'THRESHOLD (kWh)' : ruleType === 'daily_cost' ? 'THRESHOLD (₦)' : 'THRESHOLD (V)'}
              placeholder={ruleType === 'low_units' ? 'e.g. 20' : ruleType === 'daily_cost' ? 'e.g. 5000' : 'e.g. 180'}
              value={ruleThreshold}
              onChangeText={setRuleThreshold}
              keyboardType="numeric"
              hint={
                ruleType === 'low_units' ? 'Notify me when units drop below this value' :
                ruleType === 'daily_cost' ? 'Notify me when daily spend exceeds this amount' :
                'Notify me when voltage drops below this level'
              }
            />

            {/* Push notification toggle */}
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleLabel}>Push Notifications</Text>
                <Text style={styles.toggleSub}>Receive a push notification on your phone</Text>
              </View>
              <Switch
                value={rulePush}
                onValueChange={setRulePush}
                trackColor={{ false: Colors.bg5, true: Colors.voltSubtle }}
                thumbColor={rulePush ? Colors.volt : Colors.textMuted}
              />
            </View>

            {/* Severity preview */}
            {ruleType === 'low_units' && ruleThreshold && (
              <Card style={{ marginBottom: Spacing.lg, flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
                <Text style={{ fontSize: 24 }}>
                  {parseFloat(ruleThreshold) <= 10 ? '🚨' : '⚠️'}
                </Text>
                <View>
                  <Text style={{ color: Colors.text, fontFamily: FontFamily.dmMedium, fontSize: FontSize.sm }}>
                    Severity: <Text style={{ color: parseFloat(ruleThreshold) <= 10 ? Colors.red : Colors.orange }}>
                      {parseFloat(ruleThreshold) <= 10 ? 'Critical' : 'Warning'}
                    </Text>
                  </Text>
                  <Text style={{ color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 }}>
                    Auto-set based on threshold value
                  </Text>
                </View>
              </Card>
            )}

            <VoltButton
              label={saving ? 'Saving...' : editRule ? 'Save Changes' : 'Create Rule'}
              onPress={saveRule}
              loading={saving}
              style={{ marginTop: Spacing.sm }}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.md },
  title: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text },
  markAllBtn: { paddingHorizontal: Spacing.md, paddingVertical: 6 },
  markAllText: { color: Colors.volt, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium },
  addBtn: { backgroundColor: Colors.volt, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 6 },
  addBtnText: { color: Colors.black, fontSize: FontSize.sm, fontFamily: FontFamily.syneExtraBold },

  tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Colors.border, marginHorizontal: Spacing.xl },
  tab: { flex: 1, paddingVertical: Spacing.md, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.volt },
  tabText: { color: Colors.textMuted, fontSize: FontSize.md, fontFamily: FontFamily.dmMedium },
  tabTextActive: { color: Colors.volt, fontFamily: FontFamily.dmBold },

  scroll: { padding: Spacing.xl },

  notifCard: { flexDirection: 'row', gap: Spacing.md, paddingVertical: Spacing.md, opacity: 0.75 },
  notifUnread: { opacity: 1 },
  notifIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  notifTitle: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dmBold, flex: 1 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.volt, flexShrink: 0 },
  notifMsg: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, marginTop: 2, lineHeight: 19 },
  notifTime: { color: Colors.textSubtle, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 4 },

  rulesInfo: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, lineHeight: 20, marginBottom: Spacing.lg },
  ruleCard: { marginBottom: Spacing.md, padding: Spacing.md },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  ruleTitle: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmBold },
  ruleMeta: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 3 },
  ruleActions: { flexDirection: 'row', justifyContent: 'space-between' },
  ruleActionBtn: { paddingVertical: 4, paddingHorizontal: Spacing.sm },
  ruleEditText: { color: Colors.blue, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium },
  ruleDeleteText: { color: Colors.red, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium },

  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyTitle: { color: Colors.text, fontSize: FontSize.lg, fontFamily: FontFamily.syne, marginBottom: Spacing.sm },
  emptySub: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, textAlign: 'center', lineHeight: 22, maxWidth: 280 },

  modal: { flex: 1, backgroundColor: Colors.bg, paddingHorizontal: Spacing.xl },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xl },
  modalTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xl, color: Colors.text },
  modalClose: { color: Colors.textMuted, fontSize: FontSize.xl, padding: Spacing.sm },

  fieldLabel: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: Spacing.sm },
  typeOption: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.bg3, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.sm },
  typeOptionSelected: { borderColor: Colors.volt, backgroundColor: Colors.voltSubtle },
  typeOptionLabel: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmBold },
  typeOptionDesc: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: Colors.volt },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.volt },

  toggleRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg3, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg, marginBottom: Spacing.lg },
  toggleLabel: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmMedium },
  toggleSub: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },
});
