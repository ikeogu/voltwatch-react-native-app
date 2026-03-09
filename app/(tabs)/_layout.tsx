import { Tabs } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, FontFamily } from '../../src/constants/theme';

function TabIcon({ icon, label, focused }: { icon: string; label: string; focused: boolean }) {
  return (
    <View style={styles.iconWrap}>
      <Text style={[styles.iconEmoji, { opacity: focused ? 1 : 0.4 }]}>{icon}</Text>
      <Text style={[styles.iconLabel, { color: focused ? Colors.volt : Colors.textMuted }]}>{label}</Text>
      {focused && <View style={styles.dot} />}
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: Colors.bg3,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 56 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
          elevation: 8,
          shadowOpacity: 0,
        },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ tabBarIcon: ({ focused }) => <TabIcon icon="⚡" label="Home" focused={focused} /> }} />
      <Tabs.Screen name="analytics" options={{ tabBarIcon: ({ focused }) => <TabIcon icon="📊" label="Analytics" focused={focused} /> }} />
      <Tabs.Screen name="alerts" options={{ tabBarIcon: ({ focused }) => <TabIcon icon="🔔" label="Alerts" focused={focused} /> }} />
      <Tabs.Screen name="recharge" options={{ tabBarIcon: ({ focused }) => <TabIcon icon="💳" label="Recharge" focused={focused} /> }} />
      <Tabs.Screen name="more" options={{ tabBarIcon: ({ focused }) => <TabIcon icon="☰" label="More" focused={focused} /> }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: 'center', justifyContent: 'center', paddingTop: 2 },
  iconEmoji: { fontSize: 20 },
  iconLabel: { fontSize: 10, fontFamily: FontFamily.dmMedium, marginTop: 2 },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: Colors.volt, marginTop: 2 },
});
