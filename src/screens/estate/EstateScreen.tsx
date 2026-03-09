// src/screens/estate/EstateScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Share, Alert, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { estateApi } from '../../services/api';
import { EstateDashboard, EstateMember } from '../../types';
import { Card, SectionHeader, VoltButton, EmptyState } from '../../components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius, AvatarColors } from '../../constants/theme';
import { useAppSelector } from '../../store';
import { formatNGN } from '../../utils/format';

export default function EstateScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAppSelector(s => s.auth);
  const [estate, setEstate] = useState<EstateDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const isLandlord = user?.role === 'landlord';

  useEffect(() => {
    // Fetch estate dashboard — in prod, store estate ID from join/create response
    // For now, assume user has one estate and its ID is stored in AsyncStorage
    // estateApi.dashboard(estateId).then(r => setEstate(r.data));
    setLoading(false);
  }, []);

  const shareInviteCode = () => {
    if (!estate) return;
    Share.share({
      message: `Join my estate on VoltWatch! Use invite code: ${estate.invite_code}\nDownload at voltwatchapp.com`,
      title: 'VoltWatch Estate Invite',
    });
  };

  const totalKwh = estate?.totals.total_kwh_30d ?? 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Estate / Shared Meter</Text>

        {!estate ? (
          <View>
            {isLandlord ? (
              <EmptyState
                icon="🏠"
                title="Create your estate"
                subtitle="Set up a shared meter for your compound or building. Tenants join with an invite code."
                action={<VoltButton label="Create Estate" onPress={() => {}} />}
              />
            ) : (
              <>
                <EmptyState
                  icon="🔑"
                  title="Join an estate"
                  subtitle="Ask your landlord for the VoltWatch invite code to join your compound's shared meter."
                  action={<VoltButton label="Enter Invite Code" onPress={() => {}} />}
                />
              </>
            )}
          </View>
        ) : (
          <>
            {/* Estate header */}
            <Card style={styles.estateHeader} glow>
              <Text style={styles.estateName}>{estate.estate.name}</Text>
              <Text style={styles.estateAddress}>{estate.estate.address}</Text>
              <View style={styles.estateTotals}>
                {[
                  { label: 'TENANTS', val: estate.totals.member_count.toString() },
                  { label: 'UNITS LEFT', val: estate.totals.total_units.toFixed(1) },
                  { label: '30D SPEND', val: formatNGN(estate.totals.total_kwh_30d * 225) },
                ].map(({ label, val }) => (
                  <View key={label} style={{ flex: 1 }}>
                    <Text style={styles.totalLabel}>{label}</Text>
                    <Text style={styles.totalVal}>{val}</Text>
                  </View>
                ))}
              </View>
            </Card>

            {/* Invite code */}
            {isLandlord && (
              <TouchableOpacity style={styles.inviteCard} onPress={shareInviteCode}>
                <View>
                  <Text style={styles.inviteLabel}>INVITE CODE</Text>
                  <Text style={styles.inviteCode}>{estate.invite_code}</Text>
                </View>
                <Text style={styles.shareBtn}>Share →</Text>
              </TouchableOpacity>
            )}

            {/* Member list */}
            <SectionHeader title="Tenant Usage — Last 30 Days" />
            <Card>
              {estate.members.map((member, i) => (
                <MemberRow key={member.member_id} member={member} totalKwh={totalKwh} index={i} isLast={i === estate.members.length - 1} />
              ))}
            </Card>

            {isLandlord && (
              <VoltButton label="Generate Billing Report →" onPress={() => {}} style={{ marginTop: Spacing.lg }} variant="ghost" />
            )}
          </>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const MemberRow: React.FC<{ member: EstateMember; totalKwh: number; index: number; isLast: boolean }> = ({ member, totalKwh, index, isLast }) => {
  const avatarColor = AvatarColors[index % AvatarColors.length];
  const pct = totalKwh > 0 ? (member.kwh_30d / totalKwh) * 100 : 0;

  return (
    <View style={[{ paddingVertical: Spacing.md }, !isLast && { borderBottomWidth: 1, borderBottomColor: Colors.border }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm }}>
        <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
          <Text style={styles.avatarText}>{member.name?.[0] ?? '?'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.memberName}>{member.name}</Text>
          <Text style={styles.memberFlat}>{member.flat_label ?? 'Unknown Unit'}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.memberPct, { color: avatarColor }]}>{pct.toFixed(1)}%</Text>
          <Text style={styles.memberKwh}>{member.kwh_30d.toFixed(1)} kWh</Text>
        </View>
      </View>
      <View style={styles.memberBarBg}>
        <View style={[styles.memberBarFill, { width: `${pct}%` as any, backgroundColor: avatarColor }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.xl },
  pageTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text, marginBottom: Spacing.lg },
  estateHeader: { marginBottom: Spacing.md },
  estateName: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xl, color: Colors.text, marginBottom: 2 },
  estateAddress: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, marginBottom: Spacing.lg },
  estateTotals: { flexDirection: 'row' },
  totalLabel: { color: Colors.textMuted, fontSize: 9, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1, marginBottom: 3 },
  totalVal: { color: Colors.text, fontSize: FontSize.lg, fontFamily: FontFamily.syne },
  inviteCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.voltSubtle, borderWidth: 1, borderColor: Colors.voltBorder, borderRadius: Radius.md, padding: Spacing.lg, marginBottom: Spacing.lg },
  inviteLabel: { color: Colors.textMuted, fontSize: 9, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1, marginBottom: 3 },
  inviteCode: { color: Colors.volt, fontSize: FontSize.xl, fontFamily: FontFamily.syneExtraBold, letterSpacing: 3 },
  shareBtn: { color: Colors.volt, fontSize: FontSize.md, fontFamily: FontFamily.syne },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.md, color: Colors.black },
  memberName: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmMedium },
  memberFlat: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 1 },
  memberPct: { fontSize: FontSize.md, fontFamily: FontFamily.syne },
  memberKwh: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 1 },
  memberBarBg: { height: 4, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' },
  memberBarFill: { height: '100%', borderRadius: 2 },
});
