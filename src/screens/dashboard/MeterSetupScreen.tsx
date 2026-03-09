import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  StatusBar, ActivityIndicator, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { referenceApi, metersApi } from '../../services/api';
import { TariffBand } from '../../types';
import { VoltButton, VoltInput, Card, showSuccess, showError } from '../../components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../constants/theme';
import { fetchDashboard } from '../../store/slices/dashboardSlice';
import { useAppDispatch } from '../../store';

const STEPS = ['Meter Type', 'Meter Info', 'Confirm'];

const METER_TYPES = [
  { value: 'prepaid', label: 'Prepaid Meter', sub: 'Token-based, most common in Nigeria', icon: '⚡' },
  { value: 'shared', label: 'Shared / Estate', sub: 'Compound or multi-tenant building', icon: '🏠' },
  { value: 'postpaid', label: 'Postpaid Meter', sub: 'Monthly billing from your DisCo', icon: '📋' },
];

const DISCOS = [
  { value: 'ikeja', label: 'Ikeja Electric' },
  { value: 'eko', label: 'Eko Electric' },
  { value: 'aedc', label: 'Abuja Electric' },
  { value: 'enugu', label: 'Enugu Electric' },
  { value: 'phed', label: 'Port Harcourt Electric' },
  { value: 'ibedc', label: 'Ibadan Electric' },
  { value: 'kedco', label: 'Kaduna Electric' },
  { value: 'benin', label: 'Benin Electric' },
  { value: 'jos', label: 'Jos Electric' },
];

export default function MeterSetupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const [step, setStep] = useState(0);
  const [meterType, setMeterType] = useState('prepaid');
  const [tariffBands, setTariffBands] = useState<TariffBand[]>([]);
  const [selectedBand, setSelectedBand] = useState<number | null>(null);
  const [selectedDisco, setSelectedDisco] = useState('ikeja');
  const [loading, setLoading] = useState(false);
  const [loadingBands, setLoadingBands] = useState(true);

  const { control, handleSubmit, formState: { errors }, watch } = useForm({
    defaultValues: {
      meter_number: '',
      nickname: '',
      current_units: '',
      tenant_count: '1',
    },
  });

  const formValues = watch();

  useEffect(() => {
    referenceApi.tariffBands()
      .then(r => {
        setTariffBands(r.data.tariff_bands);
        setSelectedBand(r.data.tariff_bands[0]?.id ?? null);
      })
      .catch(() => showError('Could not load tariff bands. Check your connection.'))
      .finally(() => setLoadingBands(false));
  }, []);

  const canProceed = () => {
    if (step === 0) return true;
    if (step === 1) {
      return formValues.meter_number.length >= 10 && formValues.current_units.length > 0 && selectedBand !== null;
    }
    return true;
  };

  // Only called on the FINAL step — this is the only place the API is called
  const handleComplete = async () => {
    if (!selectedBand) {
      showError('Please select a tariff band');
      return;
    }
    const units = parseFloat(formValues.current_units);
    if (isNaN(units) || units < 0) {
      showError('Please enter valid current units');
      return;
    }

    setLoading(true);
    try {
      await metersApi.create({
        meter_number: formValues.meter_number.trim(),
        nickname: formValues.nickname.trim() || undefined,
        type: meterType as 'prepaid' | 'postpaid' | 'shared',
        tariff_band_id: selectedBand,
        disco: selectedDisco,
        current_units: units,
        tenant_count: meterType === 'shared' ? parseInt(formValues.tenant_count) || 1 : 1,
      });
      await dispatch(fetchDashboard());
      showSuccess('Your meter has been added successfully!', 'Meter Added');
      setTimeout(() => router.replace('/(tabs)/dashboard'), 500);
    } catch (e: any) {
      const msg = e.response?.data?.message ?? 'Failed to add meter. Please try again.';
      if (e.response?.status === 403) {
        showError('You have reached your plan limit. Upgrade to add more meters.', 'Plan Limit');
      } else if (e.response?.status === 422) {
        const errors = e.response?.data?.errors;
        const firstError = errors ? Object.values(errors)[0] as string[] : null;
        showError(firstError?.[0] ?? msg);
      } else {
        showError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const progress = ((step + 1) / STEPS.length) * 100;
  const selectedBandData = tariffBands.find(b => b.id === selectedBand);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.stepRow}>
          {STEPS.map((s, i) => (
            <View key={s} style={styles.stepItem}>
              <View style={[styles.stepCircle, i <= step && styles.stepCircleActive, i < step && styles.stepCircleDone]}>
                {i < step
                  ? <Text style={{ color: Colors.black, fontSize: 11, fontFamily: FontFamily.syneExtraBold }}>✓</Text>
                  : <Text style={[styles.stepNum, i === step && { color: Colors.black }]}>{i + 1}</Text>
                }
              </View>
              <Text style={[styles.stepLabel, i === step && { color: Colors.volt }]}>{s}</Text>
            </View>
          ))}
        </View>
        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: `${progress}%` as any }]} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ── Step 0: Meter Type ── */}
        {step === 0 && (
          <View>
            <Text style={styles.stepTitle}>What type of meter?</Text>
            <Text style={styles.stepSub}>Choose the meter type that applies to your property.</Text>
            {METER_TYPES.map(type => (
              <TouchableOpacity
                key={type.value}
                style={[styles.optionCard, meterType === type.value && styles.optionSelected]}
                onPress={() => setMeterType(type.value)}
                activeOpacity={0.75}
              >
                <Text style={styles.optionIcon}>{type.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.optionLabel, meterType === type.value && { color: Colors.volt }]}>{type.label}</Text>
                  <Text style={styles.optionSub}>{type.sub}</Text>
                </View>
                <View style={[styles.radio, meterType === type.value && styles.radioSelected]}>
                  {meterType === type.value && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ── Step 1: Meter Details ── */}
        {step === 1 && (
          <View>
            <Text style={styles.stepTitle}>Meter details</Text>
            <Text style={styles.stepSub}>Enter the details printed on your meter or utility bill.</Text>

            <Controller
              control={control}
              name="meter_number"
              rules={{ required: 'Meter number is required', minLength: { value: 10, message: 'Enter your full meter number' } }}
              render={({ field: { onChange, value, onBlur } }) => (
                <VoltInput
                  label="METER NUMBER"
                  placeholder="e.g. 0101234567890"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="numeric"
                  error={errors.meter_number?.message}
                  hint="Found on your meter or recharge receipt"
                />
              )}
            />

            <Controller
              control={control}
              name="nickname"
              render={({ field: { onChange, value, onBlur } }) => (
                <VoltInput
                  label="NICKNAME (OPTIONAL)"
                  placeholder="e.g. Home, Shop, Landlord..."
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />

            <Controller
              control={control}
              name="current_units"
              rules={{
                required: 'Current units is required',
                pattern: { value: /^\d+(\.\d+)?$/, message: 'Enter a valid number' },
              }}
              render={({ field: { onChange, value, onBlur } }) => (
                <VoltInput
                  label="CURRENT UNITS (kWh)"
                  placeholder="e.g. 42.5"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="decimal-pad"
                  error={errors.current_units?.message}
                  hint="Check your meter display right now"
                />
              )}
            />

            {/* DisCo picker */}
            <Text style={styles.fieldLabel}>DISTRIBUTION COMPANY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.lg }}>
              <View style={{ flexDirection: 'row', gap: Spacing.sm, paddingRight: Spacing.md }}>
                {DISCOS.map(d => (
                  <TouchableOpacity
                    key={d.value}
                    style={[styles.chip, selectedDisco === d.value && styles.chipSelected]}
                    onPress={() => setSelectedDisco(d.value)}
                  >
                    <Text style={[styles.chipText, selectedDisco === d.value && { color: Colors.black, fontFamily: FontFamily.dmBold }]}>
                      {d.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Tariff band */}
            <Text style={styles.fieldLabel}>TARIFF BAND</Text>
            {loadingBands ? (
              <ActivityIndicator color={Colors.volt} style={{ marginVertical: Spacing.lg }} />
            ) : (
              tariffBands.map(band => (
                <TouchableOpacity
                  key={band.id}
                  style={[styles.bandCard, selectedBand === band.id && styles.bandSelected]}
                  onPress={() => setSelectedBand(band.id)}
                  activeOpacity={0.75}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.bandName, selectedBand === band.id && { color: Colors.volt }]}>{band.name}</Text>
                    <Text style={styles.bandDesc}>{band.description}</Text>
                  </View>
                  <Text style={[styles.bandRate, selectedBand === band.id && { color: Colors.volt }]}>
                    ₦{band.rate_per_kwh}/kWh
                  </Text>
                </TouchableOpacity>
              ))
            )}

            {meterType === 'shared' && (
              <Controller
                control={control}
                name="tenant_count"
                render={({ field: { onChange, value, onBlur } }) => (
                  <VoltInput
                    label="NUMBER OF TENANTS"
                    placeholder="e.g. 4"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="numeric"
                    containerStyle={{ marginTop: Spacing.sm }}
                  />
                )}
              />
            )}
          </View>
        )}

        {/* ── Step 2: Confirm ── */}
        {step === 2 && (
          <View>
            <Text style={styles.stepTitle}>Confirm & add meter</Text>
            <Text style={styles.stepSub}>Review your details before adding the meter.</Text>

            <Card style={styles.summaryCard}>
              {[
                { label: 'Meter Number', value: formValues.meter_number },
                { label: 'Nickname', value: formValues.nickname || '—' },
                { label: 'Type', value: METER_TYPES.find(t => t.value === meterType)?.label ?? meterType },
                { label: 'DisCo', value: DISCOS.find(d => d.value === selectedDisco)?.label ?? selectedDisco },
                { label: 'Tariff Band', value: selectedBandData ? `${selectedBandData.name} (₦${selectedBandData.rate_per_kwh}/kWh)` : '—' },
                { label: 'Current Units', value: `${formValues.current_units} kWh` },
              ].map(({ label, value }) => (
                <View key={label} style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{label}</Text>
                  <Text style={styles.summaryValue}>{value}</Text>
                </View>
              ))}
            </Card>

            <View style={styles.tipCard}>
              <Text style={styles.tipIcon}>💡</Text>
              <Text style={styles.tipText}>
                Add your appliances after setup to get accurate daily burn rate and depletion predictions.
              </Text>
            </View>
          </View>
        )}

      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.md }]}>
        {step > 0 && (
          <TouchableOpacity onPress={() => setStep(s => s - 1)} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
        )}
        <VoltButton
          label={step === STEPS.length - 1 ? 'Add Meter' : 'Continue →'}
          onPress={step === STEPS.length - 1 ? handleSubmit(handleComplete) : () => {
            if (step === 1) {
              handleSubmit(() => setStep(s => s + 1))();
            } else {
              setStep(s => s + 1);
            }
          }}
          loading={loading}
          disabled={!canProceed()}
          style={{ flex: step > 0 ? 1 : undefined, minWidth: step === 0 ? 220 : undefined }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },

  header: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.md },
  stepItem: { alignItems: 'center', gap: 5 },
  stepCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.bg4, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  stepCircleActive: { backgroundColor: Colors.volt, borderColor: Colors.volt },
  stepCircleDone: { backgroundColor: Colors.voltDim, borderColor: Colors.voltDim },
  stepNum: { fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, color: Colors.textMuted },
  stepLabel: { fontSize: FontSize.xs, fontFamily: FontFamily.dm, color: Colors.textMuted },
  progressBg: { height: 3, backgroundColor: Colors.bg4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.volt, borderRadius: 2 },

  scroll: { padding: Spacing.xl },
  stepTitle: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xl, color: Colors.text, marginBottom: Spacing.sm },
  stepSub: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, marginBottom: Spacing.xl, lineHeight: 20 },

  optionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg3, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.md, gap: Spacing.md },
  optionSelected: { borderColor: Colors.volt, backgroundColor: 'rgba(245,197,24,0.06)' },
  optionIcon: { fontSize: 26 },
  optionLabel: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmBold, marginBottom: 2 },
  optionSub: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: Colors.volt },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.volt },

  fieldLabel: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: Spacing.sm },
  chip: { backgroundColor: Colors.bg4, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  chipSelected: { backgroundColor: Colors.volt, borderColor: Colors.volt },
  chipText: { color: Colors.text, fontSize: FontSize.sm, fontFamily: FontFamily.dm },

  bandCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg3, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.sm },
  bandSelected: { borderColor: Colors.volt, backgroundColor: 'rgba(245,197,24,0.05)' },
  bandName: { color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dmBold },
  bandDesc: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, marginTop: 2 },
  bandRate: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.syne },

  summaryCard: { marginBottom: Spacing.lg },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  summaryLabel: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, flex: 1 },
  summaryValue: { color: Colors.text, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium, flex: 2, textAlign: 'right' },

  tipCard: { flexDirection: 'row', gap: Spacing.md, backgroundColor: Colors.voltSubtle, borderWidth: 1, borderColor: Colors.voltBorder, borderRadius: Radius.md, padding: Spacing.md },
  tipIcon: { fontSize: 18 },
  tipText: { flex: 1, color: Colors.volt, fontSize: FontSize.sm, fontFamily: FontFamily.dm, lineHeight: 20 },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: Spacing.xl, backgroundColor: Colors.bg, borderTopWidth: 1, borderTopColor: Colors.border, flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  backBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  backBtnText: { color: Colors.textMuted, fontSize: FontSize.md, fontFamily: FontFamily.dm },
});
