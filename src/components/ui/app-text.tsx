import React from 'react';
import { Text, type TextProps } from 'react-native';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextVariant =
  | 'title'
  | 'heading'
  | 'subtitle'
  | 'body'
  | 'label'
  | 'caption';

export type TextTone =
  | 'default'
  | 'secondary'
  | 'muted'
  | 'primary'
  | 'danger'
  | 'success'
  | 'warning';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  weight?: '400' | '500' | '600' | '700';
}

const VARIANT_STYLES: Record<
  TextVariant,
  { fontSize: number; lineHeight: number; fontWeight: '400' | '500' | '600' | '700' }
> = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  subtitle: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
};

export function AppText({
  variant = 'body',
  tone = 'default',
  weight,
  style,
  ...rest
}: AppTextProps) {
  const { palette } = useTheme();

  const colorMap: Record<TextTone, string> = {
    default: palette.text,
    secondary: palette.textSecondary,
    muted: palette.textMuted,
    primary: palette.primary,
    danger: palette.danger,
    success: palette.success,
    warning: palette.warning,
  };

  const base = VARIANT_STYLES[variant];

  return (
    <Text
      style={[
        {
          color: colorMap[tone],
          fontFamily: Fonts?.sans,
          fontSize: base.fontSize,
          lineHeight: base.lineHeight,
          fontWeight: weight ?? base.fontWeight,
        },
        style,
      ]}
      {...rest}
    />
  );
}
