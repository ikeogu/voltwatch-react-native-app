import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  KeyboardAvoidingView, Platform, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../../store';
import { loginUser, clearError } from '../../store/slices/authSlice';
import { VoltButton, VoltInput, showError } from '../../components/common';
import { Colors, Spacing, FontSize, FontFamily, Radius } from '../../constants/theme';

const schema = z.object({
  login: z.string().min(5, 'Enter your phone number or email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector(s => s.auth);
  const [showPw, setShowPw] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { login: '', password: '' },
  });

  useEffect(() => {
    if (error) {
      showError(error, 'Login Failed');
      dispatch(clearError());
    }
  }, [error]);

  const onSubmit = async (data: FormData) => {
    const res = await dispatch(loginUser(data));
    if (loginUser.fulfilled.match(res)) {
      router.replace('/(tabs)/dashboard');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0A0E1A', Colors.bg]} style={StyleSheet.absoluteFill} />
      <View style={styles.glow} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {/* Logo */}
          <View style={styles.logoArea}>
            <View style={styles.logoMark}>
              <Text style={styles.logoEmoji}>⚡</Text>
            </View>
            <Text style={styles.appName}>VoltWatch</Text>
            <Text style={styles.tagline}>Know your power. Stay on.</Text>
          </View>

          {/* Form */}
          <View style={styles.card}>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subheading}>Sign in with your phone or email</Text>

            <Controller
              control={control}
              name="login"
              render={({ field: { onChange, value, onBlur } }) => (
                <VoltInput
                  label="PHONE OR EMAIL"
                  placeholder="08123456789 or email@example.com"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  error={errors.login?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value, onBlur } }) => (
                <VoltInput
                  label="PASSWORD"
                  placeholder="Your password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry={!showPw}
                  error={errors.password?.message}
                  rightElement={
                    <TouchableOpacity onPress={() => setShowPw(!showPw)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Text style={{ color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm }}>
                        {showPw ? 'Hide' : 'Show'}
                      </Text>
                    </TouchableOpacity>
                  }
                />
              )}
            />

            <VoltButton
              label="Sign In"
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              style={{ marginTop: Spacing.sm }}
            />

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.registerBtn}
              onPress={() => router.push('/(auth)/register')}
            >
              <Text style={styles.registerText}>
                Don't have an account?{' '}
                <Text style={{ color: Colors.volt, fontFamily: FontFamily.dmBold }}>Create one free</Text>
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
  glow: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(245,197,24,0.05)', top: 80, alignSelf: 'center' },
  scroll: { flexGrow: 1, padding: Spacing.xl, paddingTop: Spacing.xxxl },

  logoArea: { alignItems: 'center', marginBottom: Spacing.xxxl },
  logoMark: { width: 68, height: 68, backgroundColor: Colors.volt, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md, shadowColor: Colors.volt, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 20, elevation: 10 },
  logoEmoji: { fontSize: 32 },
  appName: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxxl, color: Colors.text, letterSpacing: -0.5 },
  tagline: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, marginTop: 5, letterSpacing: 0.5 },

  card: { backgroundColor: Colors.bg3, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, padding: Spacing.xl },
  heading: { fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text, marginBottom: Spacing.xs },
  subheading: { color: Colors.textMuted, fontSize: FontSize.sm, fontFamily: FontFamily.dm, marginBottom: Spacing.xl, lineHeight: 20 },

  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing.lg },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { color: Colors.textMuted, fontSize: FontSize.sm, marginHorizontal: Spacing.md, fontFamily: FontFamily.dm },

  registerBtn: { alignItems: 'center', paddingVertical: Spacing.sm },
  registerText: { color: Colors.textMuted, fontSize: FontSize.md, fontFamily: FontFamily.dm },
});
