import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { ActivityColor, Poster, getPoster } from '../../types';
import { ACTIVITY_PALETTE } from '../../constants/theme';
import { ActivityIcon } from './ActivityIcon';

interface EventArtProps {
  /** Decides which poster the event gets, the same one every time */
  eventId: string;
  /** A chosen poster, for places that are not an event, like the welcome screen */
  poster?: Poster;
  color: ActivityColor;
  icon: string;
  /** How big the activity's badge is: none on a thumbnail, largest on a full page */
  size?: 'thumb' | 'card' | 'hero';
}

interface Palette {
  tint: string;
  mid: string;
  shade: string;
}

interface LayoutProps {
  width: number;
  height: number;
  palette: Palette;
  turn: number;
  icon: string;
  dense: boolean;
}

const WHITE = 'rgba(255, 255, 255, 0.72)';

/** A circle by its centre and radius, filled or as a ring */
const Disc: React.FC<{
  x: number;
  y: number;
  r: number;
  fill?: string;
  ring?: string;
  ringWidth?: number;
}> = ({ x, y, r, fill, ring, ringWidth = 0 }) => (
  <View
    style={{
      position: 'absolute',
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: r,
      backgroundColor: fill,
      borderWidth: ring ? ringWidth : 0,
      borderColor: ring,
    }}
  />
);

// The same numbers every time for the same poster
const scatter = (turn: number, index: number): number => {
  const value = Math.sin((turn * 997 + index) * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

/** Ripples spreading from a low corner, like sound from a speaker */
const Rays: React.FC<LayoutProps> = ({ width, height, palette, turn }) => {
  const x = turn < 0.5 ? width * 0.14 : width * 0.86;
  const y = height * 1.02;
  const unit = Math.max(width * 0.5, height) * 0.2;

  return (
    <>
      {[5, 4, 3, 2, 1].map((step) => (
        <Disc
          key={step}
          x={x}
          y={y}
          r={unit * (1 + step * 0.72)}
          ring={step % 2 === 0 ? WHITE : palette.mid}
          ringWidth={unit * 0.2}
        />
      ))}
      <Disc x={x} y={y} r={unit} fill={palette.mid} />
    </>
  );
};

/** Bands rising from the floor, a rainbow in one color */
const Arches: React.FC<LayoutProps> = ({ width, height, palette, turn }) => {
  const x = width * (0.28 + turn * 0.44);
  const y = height * 1.08;
  const outer = Math.max(width * 0.46, height * 0.98);
  const bands = [palette.mid, WHITE, palette.mid, palette.tint];

  return (
    <>
      {bands.map((fill, index) => (
        <Disc key={index} x={x} y={y} r={outer * (1 - index * 0.21)} fill={fill} />
      ))}
    </>
  );
};

/** Paper shapes thrown in the air */
const Confetti: React.FC<LayoutProps> = ({ width, height, palette, turn, dense }) => {
  const count = dense ? 18 : 7;
  const unit = Math.max(Math.min(width, height) * 0.1, 6);
  const fills = [palette.mid, WHITE, palette.mid, `${palette.shade}40`];

  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const size = unit * (0.7 + scatter(turn, index + 40) * 0.9);
        const kind = index % 3;
        return (
          <View
            key={index}
            style={{
              position: 'absolute',
              left: scatter(turn, index) * width - size / 2,
              top: scatter(turn, index + 20) * height - size / 2,
              width: kind === 1 ? size * 2.2 : size,
              height: kind === 1 ? size * 0.7 : size,
              borderRadius: kind === 2 ? size * 0.25 : size,
              backgroundColor: fills[index % fills.length],
              transform: [{ rotate: `${Math.round(scatter(turn, index + 60) * 180)}deg` }],
            }}
          />
        );
      })}
    </>
  );
};

/** The activity's own mark, huge and running off the edge */
const Orbit: React.FC<LayoutProps> = ({ width, height, palette, turn, icon, dense }) => {
  const size = Math.max(height * 1.35, width * 0.5);
  const onLeft = turn < 0.5;

  // On a thumbnail the big mark would sit right behind the small one
  if (!dense) {
    return (
      <>
        <Disc x={onLeft ? width : 0} y={0} r={width * 0.62} fill={palette.mid} />
        <Disc x={onLeft ? width : 0} y={0} r={width * 0.94} ring={WHITE} ringWidth={width * 0.09} />
      </>
    );
  }

  return (
    <>
      <Disc
        x={onLeft ? width * 0.84 : width * 0.16}
        y={height * 0.18}
        r={Math.max(height * 0.42, width * 0.16)}
        ring={WHITE}
        ringWidth={Math.max(height * 0.07, 3)}
      />
      <View
        style={{
          position: 'absolute',
          left: onLeft ? -size * 0.16 : width - size * 0.84,
          top: (height - size) / 2 + height * 0.12,
          transform: [{ rotate: onLeft ? '-16deg' : '16deg' }],
        }}
      >
        <ActivityIcon icon={icon} color={palette.mid} size={size} />
      </View>
    </>
  );
};

const LAYOUTS = { rays: Rays, arches: Arches, confetti: Confetti, orbit: Orbit };

const BADGE = {
  card: { disc: 52, icon: 28 },
  hero: { disc: 92, icon: 46 },
};

/**
 * A small poster for an event that has no photo, so a list of events is not
 * a wall of empty color. Drawn from plain shapes in the activity's color.
 * Fills whatever it is put in.
 */
export const EventArt: React.FC<EventArtProps> = ({
  eventId,
  poster: chosenPoster,
  color,
  icon,
  size = 'card',
}) => {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const palette = ACTIVITY_PALETTE[color];
  const poster = chosenPoster ?? getPoster(eventId);
  const Layout = LAYOUTS[poster.layout];

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (!box || box.width !== width || box.height !== height) {
      setBox({ width, height });
    }
  };

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.art, { backgroundColor: palette.tint }]}
      onLayout={handleLayout}
      // Decoration: the event's name and activity are in the text beside it
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      {box && (
        <Layout
          width={box.width}
          height={box.height}
          palette={palette}
          turn={poster.turn}
          icon={icon}
          dense={size !== 'thumb'}
        />
      )}

      {size === 'thumb' ? (
        <ActivityIcon icon={icon} color={palette.shade} size={28} />
      ) : (
        <View
          style={[
            styles.badge,
            {
              width: BADGE[size].disc,
              height: BADGE[size].disc,
              borderRadius: BADGE[size].disc / 2,
            },
          ]}
        >
          <ActivityIcon icon={icon} color={palette.shade} size={BADGE[size].icon} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  art: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '-6deg' }],
    shadowColor: '#1B1B2F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
});
