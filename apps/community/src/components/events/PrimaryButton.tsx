import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, FONTS } from '../../constants/theme';
import { PressableScale } from '../motion';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  title,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
}) => {
  const isPrimary = variant === 'primary';
  const textColor = isPrimary ? COLORS.textInverse : COLORS.text;

  return (
    <PressableScale
      style={[styles.button, isPrimary ? styles.primary : styles.secondary, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      accessibilityRole="button"
    >
      {icon && <MaterialCommunityIcons name={icon} size={20} color={textColor} />}
      <Text style={[styles.text, { color: textColor }]}>{title}</Text>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 28,
  },
  primary: {
    height: 56,
    backgroundColor: COLORS.primary,
    // A soft glow in the button's own color, so the main action lifts off the page
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 4,
  },
  secondary: {
    height: 52,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  disabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  text: {
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
});
