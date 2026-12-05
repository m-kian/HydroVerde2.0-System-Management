import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { colors } from '../../lib/theme';

export default function GreenhouseTabs() {
  return (
    <Tabs
      initialRouteName="homescreen"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.leafDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="homescreen" options={{
        title: 'Overview',
        tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" size={size} color={color} />,
      }} />
      <Tabs.Screen name="controls" options={{
        title: 'Controls',
        tabBarIcon: ({ color, size }) => <Ionicons name="options-outline" size={size} color={color} />,
      }} />
      <Tabs.Screen name="reports" options={{
        title: 'Reports',
        tabBarIcon: ({ color, size }) => <Ionicons name="document-text-outline" size={size} color={color} />,
      }} />
      <Tabs.Screen name="home" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
