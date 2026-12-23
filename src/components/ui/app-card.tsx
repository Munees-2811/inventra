import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface AppCardProps extends ViewProps {
  onPress?: () => void;
  elevated?: boolean;
  style?: ViewStyle;
}

export function AppCard({
  children,
  onPress,
  elevated = false,
  style,
  ...rest
}: AppCardProps) {
  const { palette } = useTheme();

  const cardStyle: ViewStyle = {
    backgroundColor: elevated ? palette.surfaceElevated : palette.surface,
    borderColor: palette.borderSubtle,
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          cardStyle,
          { opacity: pressed ? 0.88 : 1 },
          style,
        ]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, cardStyle, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
});
