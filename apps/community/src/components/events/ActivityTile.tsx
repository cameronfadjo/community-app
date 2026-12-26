import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActivityColor, hasLongWord } from '../../types';
import { ACTIVITY_PALETTE, COLORS, FONTS } from '../../constants/theme';
import { LiveDot, PressableScale } from '../motion';
import { ActivityIcon } from './ActivityIcon';

interface ActivityTileProps {
  label: string;
  icon: string;
  color: ActivityColor;
  /** Events on in the period */
  count: number;
  /** How many of them are on right now */
  liveCount?: number;
  /** "today", "tonight", or "this week" */
  period: string;
  onPress: () => void;
}

export const ActivityTile: React.FC<ActivityTileProps> = ({
  label,
  icon,
  color,
  count,
  liveCount = 0,
  period,
  onPress,
}) => {
  const palette = ACTIVITY_PALETTE[color];
  const hasEvents = count > 0;
  const isLive = liveCount > 0;

  return (
    <PressableScale
      style={[styles.tile, { backgroundColor: palette.tint }, !hasEvents && styles.tileEmpty]}
      onPress={onPress}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${hasEvents ? count : 'none'} ${period}${isLive ? ', on now' : ''}`}
    >
      {/* A soft shape in the corner, the same family as the event posters */}
      <View style={[styles.corner, { backgroundColor: palette.mid }]} />

      <View style={styles.top}>
        <ActivityIcon icon={icon} color={palette.shade} />
        {isLive && (
          <View style={styles.live}>
            <LiveDot color={palette.shade} size={7} />
            <Text style={[styles.liveText, { color: palette.shade }]}>Now</Text>
          </View>
        )}
      </View>

      <View>
        <Text style={[styles.label, hasLongWord(label) && styles.labelSmall]} numberOfLines={3}>
          {label}
        </Text>
        <Text style={styles.count}>{`${hasEvents ? count : 'None'} ${period}`}</Text>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 108,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 24,
    justifyContent: 'space-between',
    gap: 10,
    overflow: 'hidden',
  },
  tileEmpty: {
    opacity: 0.6,
  },
  corner: {
    position: 'absolute',
    top: -34,
    right: -34,
    width: 84,
    height: 84,
    borderRadius: 42,
    opacity: 0.55,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  liveText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    lineHeight: 19,
    color: COLORS.text,
  },
  // For a name with a long word, which would otherwise be cut off
  labelSmall: {
    fontSize: 12.5,
    lineHeight: 16,
  },
  count: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: '#4A4A60',
  },
});
