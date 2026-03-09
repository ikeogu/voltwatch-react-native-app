import React, { ReactNode } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
  StyleSheet, ViewStyle, TextInputProps, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import { Colors, Spacing, Radius, FontSize, FontFamily } from '../../constants/theme';

// ── Toast helpers ─────────────────────────────────────────────────────────
export const showSuccess = (message: string, title = 'Success') =>
  Toast.show({ type: 'success', text1: title, text2: message, visibilityTime: 3000 });

export const showError = (message: string, title = 'Error') =>
  Toast.show({ type: 'error', text1: title, text2: message, visibilityTime: 4000 });

export const showInfo = (message: string, title = '') =>
  Toast.show({ type: 'info', text1: title || message, text2: title ? message : undefined, visibilityTime: 3000 });

// ── VoltButton ────────────────────────────────────────────────────────────
interface VoltButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  icon?: ReactNode;
}

export const VoltButton: React.FC<VoltButtonProps> = ({
  label, onPress, variant = 'primary', loading, disabled, size = 'lg', style, icon,
}) => {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };
  const height = { sm: 38, md: 46, lg: 54 }[size];
  const fontSize = { sm: FontSize.sm, md: FontSize.md, lg: FontSize.md }[size];

  if (variant === 'primary') {
    return (
      <TouchableOpacity
        onPress={handlePress}
        disabled={disabled || loading}
        style={[{ borderRadius: Radius.md, overflow: 'hidden', opacity: disabled ? 0.5 : 1 }, style]}
        activeOpacity={0.85}
      >
        <LinearGradient
          colors={[Colors.volt, Colors.voltDim]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={{ height, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.lg }}
        >
          {loading ? <ActivityIndicator color={Colors.black} size="small" /> : (
            <>{icon && <View style={{ marginRight: Spacing.sm }}>{icon}</View>}
            <Text style={{ color: Colors.black, fontFamily: FontFamily.syneExtraBold, fontSize, letterSpacing: 0.3 }}>{label}</Text></>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const v = {
    secondary: { bg: Colors.bg4, color: Colors.text, border: Colors.borderLight },
    ghost: { bg: 'transparent', color: Colors.volt, border: Colors.voltBorder },
    danger: { bg: Colors.redSubtle, color: Colors.red, border: Colors.redBorder },
  }[variant as 'secondary' | 'ghost' | 'danger'];

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled || loading}
      style={[{ height, backgroundColor: v.bg, borderWidth: 1, borderColor: v.border, borderRadius: Radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.lg, opacity: disabled ? 0.5 : 1 }, style]}
      activeOpacity={0.75}
    >
      {loading ? <ActivityIndicator color={v.color} size="small" /> : (
        <>{icon && <View style={{ marginRight: Spacing.sm }}>{icon}</View>}
        <Text style={{ fontFamily: FontFamily.syneExtraBold, fontSize, color: v.color, letterSpacing: 0.3 }}>{label}</Text></>
      )}
    </TouchableOpacity>
  );
};

// ── VoltInput ─────────────────────────────────────────────────────────────
interface VoltInputProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  containerStyle?: ViewStyle;
  rightElement?: ReactNode;
}

export const VoltInput: React.FC<VoltInputProps> = ({ label, error, hint, containerStyle, rightElement, ...props }) => (
  <View style={[{ marginBottom: Spacing.lg }, containerStyle]}>
    <Text style={styles.inputLabel}>{label}</Text>
    <View style={[styles.inputWrapper, error ? { borderColor: Colors.red } : {}]}>
      <TextInput style={styles.input} placeholderTextColor={Colors.textSubtle} {...props} />
      {rightElement && <View style={{ marginLeft: Spacing.sm }}>{rightElement}</View>}
    </View>
    {error ? <Text style={styles.errorText}>⚠ {error}</Text>
    : hint ? <Text style={styles.hintText}>{hint}</Text> : null}
  </View>
);

// ── Card ──────────────────────────────────────────────────────────────────
export const Card: React.FC<{ children: ReactNode; style?: ViewStyle; glow?: boolean }> = ({ children, style, glow }) => (
  <View style={[styles.card, glow && styles.cardGlow, style]}>{children}</View>
);

// ── Badge ─────────────────────────────────────────────────────────────────
type BadgeVariant = 'volt' | 'green' | 'red' | 'orange' | 'blue' | 'muted';
const badgeColors: Record<BadgeVariant, [string, string]> = {
  volt: [Colors.voltSubtle, Colors.volt], green: [Colors.greenSubtle, Colors.green],
  red: [Colors.redSubtle, Colors.red], orange: [Colors.orangeSubtle, Colors.orange],
  blue: [Colors.blueSubtle, Colors.blue], muted: ['rgba(255,255,255,0.05)', Colors.textMuted],
};

export const Badge: React.FC<{ label: string; variant?: BadgeVariant; style?: ViewStyle }> = ({ label, variant = 'volt', style }) => (
  <View style={[{ backgroundColor: badgeColors[variant][0], borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }, style]}>
    <Text style={{ color: badgeColors[variant][1], fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 0.5 }}>{label}</Text>
  </View>
);

// ── SectionHeader ─────────────────────────────────────────────────────────
export const SectionHeader: React.FC<{ title: string; action?: { label: string; onPress: () => void }; style?: ViewStyle }> = ({ title, action, style }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md }, style]}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {action && (
      <TouchableOpacity onPress={action.onPress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={{ color: Colors.volt, fontSize: FontSize.sm, fontFamily: FontFamily.dmMedium }}>{action.label}</Text>
      </TouchableOpacity>
    )}
  </View>
);

// ── EmptyState ────────────────────────────────────────────────────────────
export const EmptyState: React.FC<{ icon: string; title: string; subtitle?: string; action?: ReactNode }> = ({ icon, title, subtitle, action }) => (
  <View style={{ alignItems: 'center', paddingVertical: Spacing.huge }}>
    <Text style={{ fontSize: 48, marginBottom: Spacing.lg }}>{icon}</Text>
    <Text style={{ color: Colors.text, fontSize: FontSize.lg, fontFamily: FontFamily.syne, marginBottom: Spacing.sm, textAlign: 'center' }}>{title}</Text>
    {subtitle && <Text style={{ color: Colors.textMuted, fontSize: FontSize.sm, textAlign: 'center', maxWidth: 280, lineHeight: 22, fontFamily: FontFamily.dm }}>{subtitle}</Text>}
    {action && <View style={{ marginTop: Spacing.xl }}>{action}</View>}
  </View>
);

// ── Divider ───────────────────────────────────────────────────────────────
export const Divider: React.FC<{ style?: ViewStyle }> = ({ style }) => (
  <View style={[{ height: 1, backgroundColor: Colors.border }, style]} />
);

// ── ScreenHeader ──────────────────────────────────────────────────────────
export const ScreenHeader: React.FC<{ title: string; subtitle?: string; right?: ReactNode; style?: ViewStyle }> = ({ title, subtitle, right, style }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.xl }, style]}>
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: FontFamily.syneExtraBold, fontSize: FontSize.xxl, color: Colors.text }}>{title}</Text>
      {subtitle && <Text style={{ color: Colors.textMuted, fontSize: FontSize.sm, marginTop: 3, fontFamily: FontFamily.dm }}>{subtitle}</Text>}
    </View>
    {right}
  </View>
);

// ── InlineError ─────────────────────────────────────────
export const InlineError: React.FC<{ message?: string }> = ({ message }) => {
  if (!message) return null;

  return (
    <View style={{
      backgroundColor: Colors.redSubtle,
      borderWidth: 1,
      borderColor: Colors.redBorder,
      borderRadius: Radius.md,
      padding: Spacing.md,
      marginBottom: Spacing.md
    }}>
      <Text style={{
        color: Colors.red,
        fontSize: FontSize.sm,
        fontFamily: FontFamily.dm
      }}>
        ⚠ {message}
      </Text>
    </View>
  );
};

// ── InlineSuccess ───────────────────────────────────────
export const InlineSuccess: React.FC<{ message?: string }> = ({ message }) => {
  if (!message) return null;

  return (
    <View style={{
      backgroundColor: Colors.greenSubtle,
      borderWidth: 1,
      borderColor: Colors.green,
      borderRadius: Radius.md,
      padding: Spacing.md,
      marginBottom: Spacing.md
    }}>
      <Text style={{
        color: Colors.green,
        fontSize: FontSize.sm,
        fontFamily: FontFamily.dm
      }}>
        ✓ {message}
      </Text>
    </View>
  );
};

// ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  inputLabel: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 7 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg4, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md },
  input: { flex: 1, color: Colors.text, fontSize: FontSize.md, fontFamily: FontFamily.dm, paddingVertical: Platform.OS === 'ios' ? 14 : 12, minHeight: 50 },
  errorText: { color: Colors.red, fontSize: FontSize.xs, marginTop: 5, fontFamily: FontFamily.dm },
  hintText: { color: Colors.textMuted, fontSize: FontSize.xs, marginTop: 5, fontFamily: FontFamily.dm },
  card: { backgroundColor: Colors.bg4, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg },
  cardGlow: { borderColor: Colors.voltBorder, shadowColor: Colors.volt, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.12, shadowRadius: 12, elevation: 6 },
  sectionTitle: { color: Colors.textMuted, fontSize: FontSize.xs, fontFamily: FontFamily.syneExtraBold, letterSpacing: 1.2, textTransform: 'uppercase' },
});
