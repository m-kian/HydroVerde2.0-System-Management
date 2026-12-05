import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Redirect } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { useAuth } from '../../lib/AuthContext';
import { colors } from '../../lib/theme';
import { getActuatorStates, controlActuator } from '../../lib/iotService';
import { getRelayStates, setRelayStates } from '../../lib/api';

type Actuator = 'water_pump' | 'fan';

const pendingDevices = [
  { name: 'Exhaust Fan', icon: 'swap-horizontal-outline', color: colors.leafDark },
  { name: 'Shade Net', icon: 'umbrella-outline', color: colors.leafDark },
  { name: 'Light', icon: 'bulb-outline', color: '#99651F' },
  { name: 'Water Cooling Fan', icon: 'snow-outline', color: '#296786' },
] as const;

function ActuatorCard({
  name,
  icon,
  state,
  color,
  target,
  error,
  onToggle,
}: {
  name: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  state?: boolean;
  color: string;
  target?: boolean;
  error?: string;
  onToggle?: () => void;
}) {
  const configured = onToggle !== undefined;
  const busy = target !== undefined;
  const displayedState = target ?? state;
  const status = !configured ? 'Relay setup required'
    : busy ? (target ? 'Turning on…' : 'Turning off…')
    : state ? 'On' : 'Off';
  return (
    <View style={styles.actuatorCard}>
      <View style={styles.actuatorHeader}>
        <View style={[styles.actuatorIcon, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={28} color={color} />
        </View>
        <View style={styles.actuatorCopy}>
          <Text style={styles.actuatorName}>{name}</Text>
          <View style={styles.statusRow}>
            {busy && <ActivityIndicator size="small" color={colors.leaf} />}
            <Text accessibilityLiveRegion="polite" style={[styles.actuatorStatus, displayedState && styles.actuatorOn]}>
              {status}
            </Text>
          </View>
        </View>
        <Switch
          value={displayedState ?? false}
          disabled={!configured || busy}
          accessibilityLabel={name}
          onValueChange={onToggle}
          trackColor={{ false: colors.line, true: color }}
          thumbColor={displayedState ? '#fff' : colors.muted}
        />
      </View>
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

export default function Controls() {
  const { user, loading, token } = useAuth();
  const [actuatorStates, setActuatorStates] = useState(getActuatorStates());
  const [pending, setPending] = useState<Partial<Record<Actuator, boolean>>>({});
  const [errors, setErrors] = useState<Partial<Record<Actuator, string>>>({});

  useEffect(() => {
    if (!token) return;

    const refresh = () => {
      getRelayStates(token)
        .then((states) => setActuatorStates((previous) => ({
          ...previous,
          water_pump: Boolean(states.relay_1),
          fan: Boolean(states.relay_2),
        })))
        .catch(() => {});
    };

    refresh();
    const interval = setInterval(refresh, 1000);
    return () => clearInterval(interval);
  }, [token]);

  if (loading) return null;
  if (!user) return <Redirect href="/auth/login" />;

  const toggleActuator = async (actuator: Actuator) => {
    if (!token || pending[actuator] !== undefined) return;
    const newState = !actuatorStates[actuator];
    setPending((previous) => ({ ...previous, [actuator]: newState }));
    setErrors((previous) => ({ ...previous, [actuator]: undefined }));
    setActuatorStates((previous) => ({ ...previous, [actuator]: newState }));

    try {
      if (actuator === 'water_pump') await setRelayStates(token, { relay_1: newState });
      if (actuator === 'fan') await setRelayStates(token, { relay_2: newState });
      controlActuator(actuator, newState);
    } catch {
      setActuatorStates((previous) => ({ ...previous, [actuator]: !newState }));
      setErrors((previous) => ({ ...previous, [actuator]: 'Could not update. Try again.' }));
    } finally {
      setPending((previous) => ({ ...previous, [actuator]: undefined }));
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.container}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>Controls</Text>
            <Text style={styles.subtitle}>Manage greenhouse equipment.</Text>
          </View>

          <Text style={styles.sectionTitle}>Water Management</Text>
          <View style={styles.actuatorGrid}>
            <ActuatorCard
              name="Water Pump"
              icon="water"
              state={actuatorStates.water_pump}
              target={pending.water_pump}
              error={errors.water_pump}
              color="#2196F3"
              onToggle={() => toggleActuator('water_pump')}
            />
          </View>

          <Text style={styles.sectionTitle}>Environment Control</Text>
          <View style={styles.actuatorGrid}>
            <ActuatorCard
              name="Reservoir Fan"
              icon="sync-outline"
              state={actuatorStates.fan}
              target={pending.fan}
              error={errors.fan}
              color="#607D8B"
              onToggle={() => toggleActuator('fan')}
            />
          </View>

          <Text style={styles.sectionTitle}>Awaiting relay setup</Text>
          <View style={styles.actuatorGrid}>
            {pendingDevices.map((device) => <ActuatorCard key={device.name} {...device} />)}
          </View>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  scrollView: { flex: 1 },
  container: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  heading: { backgroundColor: colors.forest, borderRadius: 24, padding: 20, marginBottom: 24 },
  subtitle: { color: colors.onForestMuted, fontSize: 14, marginTop: 6 },
  title: {
    fontSize: 29,
    fontWeight: '800',
    color: colors.bg,
    letterSpacing: -0.3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  actuatorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  actuatorCard: {
    width: '100%',
    backgroundColor: colors.bg,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
  },
  actuatorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actuatorIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actuatorCopy: { flex: 1 },
  actuatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: 4,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actuatorStatus: { fontSize: 13, fontWeight: '700', color: colors.muted },
  actuatorOn: { color: colors.leafDark },
  error: { fontSize: 13, color: colors.error, marginTop: 6 },
});
