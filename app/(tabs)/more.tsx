import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Alert, Linking, Modal, Switch, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../../src/store';
import { logoutUser, setUser } from '../../src/store/slices/authSlice';
import { resetDashboard } from '../../src/store/slices/dashboardSlice';
import { authApi } from '../../src/services/api';
import { VoltButton, VoltInput, showSuccess, showError } from '../../src/components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../src/constants/theme';
import { planLabel } from '../../src/utils/format';

const MenuItem = ({ icon, label, sub, onPress, danger, isLast, right }: any) => (
  <TouchableOpacity
    style={[styles.menuItem, !isLast && styles.menuItemBorder]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={[styles.menuIcon, danger && { backgroundColor: Colors.redSubtle }]}>
      <Text style={{ fontSize: 18 }}>{icon}</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.menuLabel, danger && { color: Colors.red }]}>{label}</Text>
      {sub ? <Text style={styles.menuSub}>{sub}</Text> : null}
    </View>
    {right ?? (!danger ? <Text style={{ color: Colors.textSubtle, fontSize: 18 }}>›</Text> : null)}
  </TouchableOpacity>
);

export default function MoreScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useAppSelector(s => s.auth);
  const { data: dashData } = useAppSelector(s => s.dashboard);

  // Edit profile modal
  const [showProfile, setShowProfile] = useState(false);
  const [editName, setEditName] = useState(user?.name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password modal
  const [showPassword, setShowPassword] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => {
          await dispatch(logoutUser());
          dispatch(resetDashboard());
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const saveProfile = async () => {
    if (!editName.trim()) { showError('Name cannot be empty'); return; }
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile({ name: editName.trim() });
      dispatch(setUser(res.data.user));
      showSuccess('Profile updated');
      setShowProfile(false);
    } catch (e: any) {
      showError(e.response?.data?.message ?? 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) { showError('Please fill in all fields'); return; }
    if (newPw.length < 8) { showError('New password must be at least 8 characters'); return; }
    if (newPw !== confirmPw) { showError('Passwords do not match'); return; }
    setSavingPw(true);
    try {
      await authApi.changePassword({ current_password: currentPw, password: newPw, password_confirmation: confirmPw });
      showSuccess('Password changed successfully');
      setShowPassword(false);
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
    } catch (e: any) {
      const msg = e.response?.data?.errors?.current_password?.[0]
        ?? e.response?.data?.message
        ?? 'Failed to change password';
      showError(msg);
    } finally {
      setSavingPw(false);
    }
  };

  const TAB_BAR = 56 + insets.bottom;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: TAB_BAR + Spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>Account</Text>

        {/* Profile card */}
        <TouchableOpacity style={styles.profile} onPress={() => { setEditName(user?.name ?? ''); setShowProfile(true); }} activeOpacity={0.8}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() ?? 'U'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName} numberOfLines={1}>{user?.name ?? 'User'}</Text>
            <Text style={styles.profileSub} numberOfLines={1}>{user?.phone ?? user?.email ?? ''}</Text>
            <View style={styles.planBadge}>
              <Text style={styles.planBadgeText}>{planLabel(user?.plan ?? 'free').toUpperCase()} PLAN</Text>
            </View>
          </View>
          <Text style={{ color: Colors.volt, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium }}>Edit ›</Text>
        </TouchableOpacity>

        {/* Meter info */}
        {dashData?.meter && (
          <View style={styles.meterCard}>
            <Text style={styles.meterLabel}>ACTIVE METER</Text>
            <View style={styles.meterRow}>
              <Text style={{ fontSize: 22 }}>📟</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.meterName}>{dashData.meter.nickname ?? 'My Meter'}</Text>
                <Text style={styles.meterNum}>{dashData.meter.meter_number} · {dashData.meter.disco?.toUpperCase()}</Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/(onboarding)/meter-setup')} style={styles.addMeterBtn}>
                <Text style={styles.addMeterText}>+ Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <Text style={styles.sectionLabel}>MANAGE</Text>
        <View style={styles.menuGroup}>
          <MenuItem icon="🔌" label="Appliances" sub="Add or edit your device list" onPress={() => router.push('/appliances')} />
          <MenuItem icon="🔔" label="Alerts & Notifications" sub="Configure alert rules" onPress={() => router.push('/(tabs)/alerts')} />
          <MenuItem icon="📡" label="IoT Device" sub="Pair or manage hardware" onPress={() => router.push('/iot')} />
          <MenuItem icon="🏠" label="Estate Management" sub="Manage shared meters and tenants"
            onPress={() => Alert.alert('Coming Soon', 'Estate management is coming in the next update.')} isLast />
        </View>

        <Text style={styles.sectionLabel}>BILLING</Text>
        <View style={styles.menuGroup}>
          <MenuItem
            icon="⚡"
            label="Upgrade Plan"
            sub={'Currently on ' + planLabel(user?.plan ?? 'free') + ' plan'}
            onPress={() => router.push('/subscription')}
            isLast
          />
        </View>

        <Text style={styles.sectionLabel}>SECURITY</Text>
        <View style={styles.menuGroup}>
          <MenuItem icon="🔒" label="Change Password" sub="Update your account password" onPress={() => { setCurrentPw(''); setNewPw(''); setConfirmPw(''); setShowPassword(true); }} isLast />
        </View>

        <Text style={styles.sectionLabel}>SUPPORT</Text>
        <View style={styles.menuGroup}>
          <MenuItem icon="📩" label="Contact Support" sub="support@voltwatch.ng" onPress={() => Linking.openURL('mailto:support@voltwatch.ng?subject=VoltWatch Support')} />
          <MenuItem icon="📋" label="Terms & Privacy" onPress={() => Linking.openURL('https://voltwatch.ng/terms')} isLast />
        </View>

        <View style={[styles.menuGroup, { marginTop: Spacing.md }]}>
          <MenuItem icon="🚪" label="Sign Out" danger onPress={handleSignOut} isLast />
        </View>

        <Text style={styles.footer}>VoltWatch v1.0.0 · Made for Nigeria 🇳🇬</Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={showProfile} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowProfile(false)}>
        <View style={[styles.modal, { paddingTop: insets.top + Spacing.lg }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={() => setShowProfile(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalAvatar}>
            <Text style={{ fontFamily: FontFamily.syneExtraBold, fontSize: 36, color: Colors.black }}>
              {editName?.[0]?.toUpperCase() ?? 'U'}
            </Text>
          </View>

          <VoltInput
            label="FULL NAME"
            placeholder="Your full name"
            value={editName}
            onChangeText={setEditName}
            autoCapitalize="words"
          />

          <View style={[styles.readonlyField]}>
            <Text style={styles.readonlyLabel}>PHONE / EMAIL</Text>
            <Text style={styles.readonlyValue}>{user?.phone ?? user?.email ?? '—'}</Text>
            <Text style={styles.readonlyHint}>Contact support to change your phone or email</Text>
          </View>

          <VoltButton label="Save Changes" onPress={saveProfile} loading={savingProfile} style={{ marginTop: Spacing.xl }} />
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showPassword} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowPassword(false)}>
        <View style={[styles.modal, { paddingTop: insets.top + Spacing.lg }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Change Password</Text>
            <TouchableOpacity onPress={() => setShowPassword(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 80 }}>
            <VoltInput
              label="CURRENT PASSWORD"
              placeholder="Your current password"
              value={currentPw}
              onChangeText={setCurrentPw}
              secureTextEntry={!showCurrent}
              rightElement={
                <TouchableOpacity onPress={() => setShowCurrent(!showCurrent)}>
                  <Text style={{ color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm }}>
                    {showCurrent ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              }
            />
            <VoltInput
              label="NEW PASSWORD"
              placeholder="At least 8 characters"
              value={newPw}
              onChangeText={setNewPw}
              secureTextEntry={!showNew}
              rightElement={
                <TouchableOpacity onPress={() => setShowNew(!showNew)}>
                  <Text style={{ color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm }}>
                    {showNew ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              }
            />
            <VoltInput
              label="CONFIRM NEW PASSWORD"
              placeholder="Repeat new password"
              value={confirmPw}
              onChangeText={setConfirmPw}
              secureTextEntry
              error={confirmPw && newPw !== confirmPw ? 'Passwords do not match' : undefined}
            />
            <VoltButton label="Update Password" onPress={savePassword} loading={savingPw} style={{ marginTop: Spacing.sm }} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  pageTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text, marginBottom: Spacing.lg },

  profile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.xl, padding: Spacing.lg, backgroundColor: Colors.bg3, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border },
  avatar: { width: 52, height: 52, backgroundColor: Colors.volt, borderRadius: 26, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xl, color: Colors.black },
  profileName: { fontFamily: FontFamily.syne, fontSize: FontSize.lg, color: Colors.text },
  profileSub: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, marginTop: 2 },
  planBadge: { marginTop: Spacing.xs, backgroundColor: Colors.voltSubtle, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start', borderWidth: 1, borderColor: Colors.voltBorder },
  planBadgeText: { color: Colors.volt, fontSize: 9, fontFamily: FontFamily.syneExtraBold, letterSpacing: 0.5 },

  meterCard: { backgroundColor: Colors.bg3, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg, marginBottom: Spacing.xl },
  meterLabel: { color: Colors.textMuted, fontSize: 10, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1, marginBottom: Spacing.sm },
  meterRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  meterName: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmBold },
  meterNum: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },
  addMeterBtn: { backgroundColor: Colors.voltSubtle, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 5, borderWidth: 1, borderColor: Colors.voltBorder },
  addMeterText: { color: Colors.volt, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold },

  sectionLabel: { color: Colors.textSubtle, fontSize: 10, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: Spacing.sm, marginTop: Spacing.lg, paddingLeft: 2 },
  menuGroup: { backgroundColor: Colors.bg3, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  menuIcon: { width: 36, height: 36, backgroundColor: Colors.bg4, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  menuLabel: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmMedium },
  menuSub: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },

  footer: { color: Colors.textSubtle, fontSize: FontSize.xs, fontFamily: FontFamily.dm, textAlign: 'center', marginTop: Spacing.xl },

  modal: { flex: 1, backgroundColor: Colors.bg, paddingHorizontal: Spacing.xl },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xl },
  modalTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xl, color: Colors.text },
  modalClose: { color: Colors.textMuted, fontSize: FontSize.xl, padding: Spacing.sm },
  modalAvatar: { width: 72, height: 72, backgroundColor: Colors.volt, borderRadius: 36, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: Spacing.xl },

  readonlyField: { backgroundColor: Colors.bg4, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md, marginBottom: Spacing.lg },
  readonlyLabel: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 5 },
  readonlyValue: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dm },
  readonlyHint: { color: Colors.textSubtle, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 4 },
});
