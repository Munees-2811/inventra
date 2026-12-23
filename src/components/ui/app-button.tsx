import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppText } from './app-text';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

export interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  isLoading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  style?: ViewStyle;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  isLoading = false,
  disabled = false,
  leftIcon,
  style,
}: AppButtonProps) {
  const { palette } = useTheme();
  const isDisabled = disabled || isLoading;

  const backgroundMap: Record<ButtonVariant, string> = {
    primary: palette.primary,
    secondary: palette.surfaceElevated,
    outline: 'transparent',
    ghost: 'transparent',
    danger: palette.danger,
  };

  const textColorMap: Record<ButtonVariant, string> = {
    primary: palette.primaryForeground,
    secondary: palette.text,
    outline: palette.text,
    ghost: palette.primary,
    danger: '#FFFFFF',
  };

  const borderColor =
    variant === 'outline' ? palette.border : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: backgroundMap[variant],
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={textColorMap[variant]} />
      ) : (
        <View style={styles.content}>
          {leftIcon}
          <AppText
            variant="label"
            style={{ color: textColorMap[variant], fontSize: 15 }}
          >
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
