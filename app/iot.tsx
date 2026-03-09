import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, FontSize, FontFamily } from '../src/constants/theme';

export default function IoTScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.title}>IoT Device</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.close}>Done</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📡</Text>
          <Text style={styles.emptyTitle}>No device paired</Text>
          <Text style={styles.emptySub}>
            Upgrade to Pro to pair a VoltWatch IoT device for real-time voltage and power monitoring.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xl, color: Colors.text },
  close: { color: Colors.volt, fontSize: FontSize.md, fontFamily: FontFamily.dmMedium },
  scroll: { padding: Spacing.xl },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.lg },
  emptyTitle: { color: Colors.text, fontSize: FontSize.lg, fontFamily: FontFamily.syne, marginBottom: Spacing.sm },
  emptySub: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, textAlign: 'center', lineHeight: 22, maxWidth: 280 },
});
