import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { COLORS } from '../constants/theme';

// The browser has no native animation driver
const NATIVE_DRIVER = Platform.OS !== 'web';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Known before the first screen is drawn where it can be, so nothing moves
// for someone who asked for less motion. A browser can say straight away;
// a phone answers a moment after the app starts.
let reducedAtStart =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

AccessibilityInfo.isReduceMotionEnabled()
  .then((value) => {
    reducedAtStart = value;
  })
  .catch(() => {});

/** True when the person has asked their phone or browser for less motion. */
export const useReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(reducedAtStart);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        reducedAtStart = value;
        if (mounted) setReduced(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      reducedAtStart = value;
      setReduced(value);
    });
    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reduced;
};

interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  /** How far it shrinks while held. Big cards want less than small buttons. */
  scaleTo?: number;
}

/**
 * Something to tap. It gives a little under the finger and springs back, so
 * a tap feels like it landed. With less motion asked for, it dims instead.
 */
export const PressableScale: React.FC<PressableScaleProps> = ({
  style,
  children,
  scaleTo = 0.96,
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}) => {
  const reduced = useReducedMotion();
  const pressed = useRef(new Animated.Value(0)).current;

  const animateTo = (toValue: number) =>
    Animated.spring(pressed, {
      toValue,
      speed: 40,
      bounciness: toValue === 0 ? 8 : 0,
      useNativeDriver: NATIVE_DRIVER,
    }).start();

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        animateTo(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animateTo(0);
        onPressOut?.(event);
      }}
      style={[
        style,
        reduced
          ? { opacity: pressed.interpolate({ inputRange: [0, 1], outputRange: [1, 0.75] }) }
          : {
              transform: [
                { scale: pressed.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] }) },
              ],
            },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
};

interface RiseProps {
  /** Milliseconds to wait, so a set of things can arrive one after another */
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/** Fades in and settles up into place when it first appears. */
export const Rise: React.FC<RiseProps> = ({ delay = 0, style, children }) => {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress]);

  if (reduced) {
    return <View style={style}>{children}</View>;
  }

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

interface LiveDotProps {
  color?: string;
  size?: number;
}

/** A dot with a slow ripple: this is happening right now. */
export const LiveDot: React.FC<LiveDotProps> = ({ color = COLORS.primary, size = 8 }) => {
  const reduced = useReducedMotion();
  const ripple = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return undefined;
    const loop = Animated.loop(
      Animated.timing(ripple, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.quad),
        useNativeDriver: NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, ripple]);

  const circle = { width: size, height: size, borderRadius: size / 2, backgroundColor: color };

  return (
    <View style={{ width: size, height: size }} accessible={false}>
      {!reduced && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            circle,
            {
              opacity: ripple.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
              transform: [
                { scale: ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 2.8] }) },
              ],
            },
          ]}
        />
      )}
      <View style={circle} />
    </View>
  );
};

interface SkeletonProps {
  style?: StyleProp<ViewStyle>;
}

/** A soft grey block that breathes while the real thing loads. */
export const Skeleton: React.FC<SkeletonProps> = ({ style }) => {
  const reduced = useReducedMotion();
  const breath = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: 700, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(breath, { toValue: 0, duration: 700, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, breath]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        style,
        { opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] }) },
      ]}
    />
  );
};

interface PopProps {
  /** Changing this plays the pop */
  trigger: unknown;
  children: React.ReactNode;
}

/** A quick bounce when something changes, like a bookmark filling in. */
export const Pop: React.FC<PopProps> = ({ trigger, children }) => {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    scale.setValue(0.6);
    Animated.spring(scale, {
      toValue: 1,
      speed: 20,
      bounciness: 16,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [trigger, reduced, scale]);

  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 16,
  },
});
