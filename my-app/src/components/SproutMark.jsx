import { StyleSheet, View } from 'react-native';
import { colors } from '../lib/theme';

export default function SproutMark() {
  return (
    <View style={styles.tile} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.stem} />
      <View style={styles.smallLeaf} />
      <View style={styles.largeLeaf} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.forest },
  stem: {
    position: 'absolute',
    left: 17,
    top: 15,
    width: 2,
    height: 13,
    borderRadius: 1,
    backgroundColor: colors.onForestMuted,
    transform: [{ rotate: '14deg' }],
  },
  smallLeaf: {
    position: 'absolute',
    top: 12,
    left: 7,
    width: 12,
    height: 7,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
    backgroundColor: colors.onForestMuted,
    transform: [{ rotate: '18deg' }],
  },
  largeLeaf: {
    position: 'absolute',
    top: 8,
    left: 17,
    width: 13,
    height: 10,
    borderTopLeftRadius: 10,
    borderBottomRightRadius: 10,
    backgroundColor: '#C4EA88',
    transform: [{ rotate: '-18deg' }],
  },
});
