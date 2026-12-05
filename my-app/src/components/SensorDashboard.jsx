import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';
import { useSensors } from '../lib/useSensors';

const STALE_AFTER_MS = 2 * 60 * 1000;

const SAMPLE_READING = {
  device_id: 'Demo greenhouse',
  ph: 6.4,
  temperature: 24.8,
  humidity: 68,
  water_level: 76,
  shade_net_active: false,
};

const fmt = (v, digits = 0) => (v == null || Number.isNaN(Number(v)) ? '--' : Number(v).toFixed(digits));

function ago(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function Card({ icon, label, value, unit }) {
  const hasReading = value !== '--';
  return (
    <View style={styles.card}>
      <View style={styles.iconTile}>
        <Ionicons name={icon} size={20} color={colors.leafDark} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={hasReading ? styles.value : styles.missing}>
        {hasReading ? value : 'No reading'}
        {hasReading && unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

function LiveBadge({ live, stale, preview }) {
  const color = preview ? colors.leafDark : !live ? colors.muted : stale ? colors.error : colors.leaf;
  const text = preview ? 'Sample data' : !live ? 'Offline' : stale ? 'No new data' : 'Live';
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

export default function SensorDashboard() {
  const { reading, live } = useSensors();
  const [previewTime, setPreviewTime] = useState(null);
  const now = useNow();
  const preview = __DEV__ && previewTime !== null;
  const r = preview ? { ...SAMPLE_READING, created_at: previewTime } : reading;
  const previewButton = __DEV__ ? (
    <Pressable
      accessibilityRole="button"
      onPress={() => setPreviewTime(preview ? null : Date.now())}
      style={({ pressed }) => [styles.previewButton, pressed && styles.previewButtonPressed]}
    >
      <Text style={styles.previewButtonText}>{preview ? 'Show real readings' : 'Preview sample data'}</Text>
    </Pressable>
  ) : null;

  if (!r) {
    return (
      <View>
        {previewButton}
        <LiveBadge live={live} stale={false} />
        <Text style={styles.empty}>Waiting for sensor data…</Text>
      </View>
    );
  }

  const age = now - new Date(r.created_at).getTime();
  const stale = !preview && age > STALE_AFTER_MS;

  return (
    <View>
      {previewButton}
      <View style={styles.statusRow}>
        <LiveBadge live={live} stale={stale} preview={preview} />
        <Text style={[styles.stamp, stale && { color: colors.error }]}>
          {preview ? 'Preview opened' : `Updated ${ago(age)}`} · {new Date(r.created_at).toLocaleTimeString()}
        </Text>
      </View>
      {r.device_id ? <Text style={styles.device}>{r.device_id}</Text> : null}
      <View style={styles.cardRow}>
        <Card icon="flask-outline" label="pH" value={fmt(r.ph, 2)} />
        <Card icon="thermometer-outline" label="Temperature" value={fmt(r.temperature, 1)} unit="°C" />
      </View>
      <View style={styles.cardRow}>
        <Card icon="water-outline" label="Humidity" value={fmt(r.humidity)} unit="%" />
        <Card icon="beaker-outline" label="Water level" value={fmt(r.water_level)} unit="%" />
      </View>
      <View style={[styles.card, styles.wide]}>
        <View style={styles.iconTile}>
          <Ionicons name="umbrella-outline" size={20} color={colors.leafDark} />
        </View>
        <Text style={[styles.label, styles.motorLabel]}>Shade net motor</Text>
        <Text style={[styles.motorValue, r.shade_net_active && { color: colors.leafDark }]}>
          {r.shade_net_active == null ? 'No reading' : r.shade_net_active ? 'Active' : 'Inactive'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, justifyContent: 'space-between', marginBottom: 8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  device: { fontSize: 12, color: colors.muted, fontWeight: '600', marginBottom: 4 },
  cardRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  card: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 20,
    padding: 14,
    gap: 4,
  },
  wide: { flex: 0, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  iconTile: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center' },
  motorLabel: { flexGrow: 1 },
  motorValue: { fontSize: 14, fontWeight: '700', color: colors.muted },
  label: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  value: { fontSize: 30, fontWeight: '800', color: colors.ink, fontVariant: ['tabular-nums'] },
  missing: { fontSize: 15, fontWeight: '600', color: colors.muted },
  unit: { fontSize: 16, fontWeight: '600', color: colors.muted },
  stamp: { fontSize: 12, color: colors.muted },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 12 },
  previewButton: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44, marginBottom: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.mist },
  previewButtonPressed: { backgroundColor: colors.line },
  previewButtonText: { color: colors.leafDark, fontSize: 14, fontWeight: '700' },
});
