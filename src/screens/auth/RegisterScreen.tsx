// src/screens/auth/RegisterScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  KeyboardAvoidingView, Platform, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../store';
import { registerUser, clearError } from '../../store/slices/authSlice';
import { VoltButton, VoltInput } from '../../components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../constants/theme';

const schema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().regex(/^(\+234|0)[789][01]\d{8}$/, 'Enter a valid Nigerian phone number (e.g. 08123456789)'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  password_confirmation: z.string(),
}).refine(d => d.password === d.password_confirmation, {
  message: "Passwords don't match", path: ['password_confirmation'],
});
type FormData = z.infer<typeof schema>;

export default function RegisterScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector(s => s.auth);
  const [showPw, setShowPw] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    dispatch(clearError());
    const res = await dispatch(registerUser(data));
    if (registerUser.fulfilled.match(res)) {
      router.replace('/(onboarding)/meter-setup');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0A0E1A', '#06080F']} style={StyleSheet.absoluteFill} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={styles.logoMark}><Text style={{ fontSize: 28 }}>⚡</Text></View>
            <Text style={styles.heading}>Create account</Text>
            <Text style={styles.subheading}>Track your electricity. Save money. Stay on.</Text>
          </View>

          <View style={styles.card}>
            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>⚠️ {error}</Text>
              </View>
            )}

            <Controller control={control} name="name" render={({ field: { onChange, value, onBlur } }) => (
              <VoltInput label="FULL NAME" placeholder="Chidi Kalu" value={value} onChangeText={onChange} onBlur={onBlur} autoCapitalize="words" error={errors.name?.message} />
            )} />

            <Controller control={control} name="phone" render={({ field: { onChange, value, onBlur } }) => (
              <VoltInput label="PHONE NUMBER" placeholder="08123456789" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="phone-pad" error={errors.phone?.message} />
            )} />

            <Controller control={control} name="email" render={({ field: { onChange, value, onBlur } }) => (
              <VoltInput label="EMAIL ADDRESS" placeholder="chidi@example.com" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="email-address" autoCapitalize="none" error={errors.email?.message} />
            )} />

            <Controller control={control} name="password" render={({ field: { onChange, value, onBlur } }) => (
              <VoltInput label="PASSWORD" placeholder="Min. 8 characters" value={value} onChangeText={onChange} onBlur={onBlur} secureTextEntry={!showPw} error={errors.password?.message}
                rightElement={<TouchableOpacity onPress={() => setShowPw(!showPw)}><Text style={{ color: Colors.textMuted, fontSize: FontSize.sm }}>{showPw ? 'Hide' : 'Show'}</Text></TouchableOpacity>}
              />
            )} />

            <Controller control={control} name="password_confirmation" render={({ field: { onChange, value, onBlur } }) => (
              <VoltInput label="CONFIRM PASSWORD" placeholder="Repeat password" value={value} onChangeText={onChange} onBlur={onBlur} secureTextEntry={!showPw} error={errors.password_confirmation?.message} />
            )} />

            <Text style={styles.terms}>
              By registering, you agree to VoltWatch's{' '}
              <Text style={{ color: Colors.volt }}>Terms of Service</Text> and{' '}
              <Text style={{ color: Colors.volt }}>Privacy Policy</Text>.
            </Text>

            <VoltButton label="Create Account — Free" onPress={handleSubmit(onSubmit)} loading={isLoading} style={{ marginTop: Spacing.md }} />

            <TouchableOpacity style={{ alignItems: 'center', marginTop: Spacing.lg }} onPress={() => router.back()}>
              <Text style={{ color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm }}>
                Already have an account? <Text style={{ color: Colors.volt }}>Sign in</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flexGrow: 1, padding: Spacing.xl, paddingTop: 60 },
  backBtn: { marginBottom: Spacing.xl },
  backText: { color: Colors.textMuted, fontSize: FontSize.md, fontFamily: FontFamily.dm },
  header: { alignItems: 'center', marginBottom: Spacing.xxl },
  logoMark: { width: 56, height: 56, backgroundColor: Colors.volt, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
  heading: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text, marginBottom: 4 },
  subheading: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, textAlign: 'center' },
  card: { backgroundColor: Colors.bg3, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, padding: Spacing.xl },
  errorBanner: { backgroundColor: Colors.redSubtle, borderRadius: Radius.sm, padding: Spacing.md, marginBottom: Spacing.lg, borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' },
  errorBannerText: { color: Colors.red, fontSize: FontSize.sm, fontFamily: FontFamily.dm },
  terms: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.dm, lineHeight: 18, textAlign: 'center', marginTop: Spacing.md },
});
