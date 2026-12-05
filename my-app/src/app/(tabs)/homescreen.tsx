import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import SensorDashboard from '../../components/SensorDashboard';
import SproutMark from '../../components/SproutMark';
import { useAuth } from '../../lib/AuthContext';
import { getRelayStates, setRelayStates } from '../../lib/api';
import { colors } from '../../lib/theme';
 
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
 
export default function HomeScreen() {
  const router = useRouter();
  const { user, loading, token, signOut } = useAuth();
  const [waterPumpOn, setWaterPumpOn] = useState(false);
  const [reservoirFanOn, setReservoirFanOn] = useState(false);
  const [relayBusy, setRelayBusy] = useState<1 | 2 | null>(null);
  const [relayError, setRelayError] = useState('');

  useEffect(() => {
    if (!token) return;

    let active = true;
    const refreshRelayState = () => {
      getRelayStates(token)
        .then((states) => {
          if (!active) return;
          setWaterPumpOn(Boolean(states.relay_1));
          setReservoirFanOn(Boolean(states.relay_2));
        })
        .catch(() => {});
    };

    refreshRelayState();
    const interval = setInterval(refreshRelayState, 1000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token]);
 
  if (loading) return null;
  if (!user) return <Redirect href="/auth/login" />;
 
  const firstName = user?.name?.trim()?.split(' ')[0] ?? 'There';
 
  const handleLogout = async () => {
    await signOut();
    router.replace('/auth/login');
  };
 
  const toggleRelay = async (channel: 1 | 2, currentState: boolean, setState: (value: boolean) => void) => {
    if (!token || relayBusy !== null) return;
    const nextState = !currentState;
    setRelayBusy(channel);
    setRelayError('');
    setState(nextState);
    try {
      await setRelayStates(token, { [`relay_${channel}`]: nextState });
    } catch (error: unknown) {
      setState(currentState);
      setRelayError(error instanceof Error ? error.message : 'Relay update failed.');
    } finally {
      setRelayBusy(null);
    }
  };
 
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <SproutMark />
            <Text style={styles.brandName}>HydroVerde</Text>
          </View>
 
          <Pressable
            onPress={handleLogout}
            hitSlop={10}
            accessibilityLabel="Log out"
            style={({ pressed }) => [styles.logout, pressed && styles.logoutPressed]}
          >
            <Ionicons name="log-out-outline" size={22} color={colors.ink} />
          </Pressable>
        </View>
 
        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.heroCopy}>
              <Text style={styles.greeting}>{getGreeting()}, {firstName}</Text>
              <Text accessibilityRole="header" style={styles.heroTitle}>Greenhouse overview</Text>
            </View>
            <View style={styles.heroIcon}>
              <Ionicons name="leaf-outline" size={36} color={colors.onForestMuted} />
            </View>
          </View>
 
          <Text style={styles.section}>Sensor readings</Text>
          <SensorDashboard />

          <Pressable
            onPress={() => router.navigate('/reports')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.reportsButton, pressed && styles.reportsButtonPressed]}
          >
            <View style={styles.reportsIcon}>
              <Ionicons name="document-text-outline" size={22} color={colors.leaf} />
            </View>
            <View style={styles.reportsCopy}>
              <Text style={styles.reportsTitle}>Generate a report</Text>
              <Text style={styles.reportsSubtitle}>Review sensor trends and export a summary</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>

          <Text style={styles.section}>Manual controls</Text>
          {!!relayError && <Text style={styles.relayError}>{relayError}</Text>}
          <View style={styles.controls}>
            <View style={styles.control}>
              <Text style={styles.controlLabel}>Water Pump</Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: waterPumpOn ? colors.leaf : colors.muted }]} />
                <Text style={[styles.controlStatus, { color: waterPumpOn ? colors.leaf : colors.muted }]}>
                  {waterPumpOn ? 'On' : 'Off'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => toggleRelay(1, waterPumpOn, setWaterPumpOn)}
              disabled={relayBusy !== null}
              accessibilityRole="button"
              accessibilityLabel={waterPumpOn ? 'Turn water pump off' : 'Turn water pump on'}
              style={({ pressed }) => [
                styles.controlButton,
                waterPumpOn && styles.controlButtonActive,
                pressed && styles.controlButtonPressed,
                relayBusy === 1 && styles.controlButtonDisabled,
              ]}
            >
              {relayBusy === 1
                ? <ActivityIndicator size="small" color="#fff" />
                : <Ionicons name="power" size={24} color="#fff" />}
            </Pressable>
          </View>

          <View style={styles.controls}>
            <View style={styles.control}>
              <Text style={styles.controlLabel}>Reservoir Fan</Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: reservoirFanOn ? colors.leaf : colors.muted }]} />
                <Text style={[styles.controlStatus, { color: reservoirFanOn ? colors.leaf : colors.muted }]}>
                  {reservoirFanOn ? 'On' : 'Off'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => toggleRelay(2, reservoirFanOn, setReservoirFanOn)}
              disabled={relayBusy !== null}
              accessibilityRole="button"
              accessibilityLabel={reservoirFanOn ? 'Turn reservoir fan off' : 'Turn reservoir fan on'}
              style={({ pressed }) => [
                styles.controlButton,
                reservoirFanOn && styles.controlButtonActive,
                pressed && styles.controlButtonPressed,
                relayBusy === 2 && styles.controlButtonDisabled,
              ]}
            >
              {relayBusy === 2
                ? <ActivityIndicator size="small" color="#fff" />
                : <Ionicons name="power" size={24} color="#fff" />}
            </Pressable>
          </View>

        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
 
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  container: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  logout: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.mist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutPressed: { backgroundColor: colors.line },
  body: { paddingTop: 18, paddingBottom: 40 },
  section: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 28,
    marginBottom: 12,
  },
  reportsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 18,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
  reportsButtonPressed: { opacity: 0.75 },
  reportsIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reportsCopy: { flex: 1 },
  reportsTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, marginBottom: 3 },
  reportsSubtitle: { fontSize: 12, color: colors.muted },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: colors.forest,
    borderRadius: 24,
    padding: 20,
  },
  heroCopy: { flex: 1 },
  greeting: { fontSize: 14, color: colors.onForestMuted, fontWeight: '600', marginBottom: 8 },
  heroTitle: { fontSize: 29, color: colors.bg, fontWeight: '800', letterSpacing: -0.8 },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.forestAccent,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
    marginTop: 10,
  },
  control: {
    flex: 1,
  },
  controlLabel: {
    fontSize: 16,
    color: colors.ink,
    fontWeight: '500',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 7,
  },
  controlButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.muted,
  },
  controlButtonActive: {
    backgroundColor: colors.leaf,
  },
  controlButtonPressed: {
    opacity: 0.8,
  },
  controlButtonDisabled: {
    opacity: 0.6,
  },
  controlStatus: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },
  relayError: {
    color: colors.error,
    backgroundColor: '#FBEAE8',
    borderRadius: 10,
    padding: 10,
    marginBottom: 4,
  },
});

