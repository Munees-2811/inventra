import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppModal } from './app-modal';
import { AppText } from './app-text';

export interface DropdownOption<T extends string = string> {
  label: string;
  value: T;
  description?: string;
}

export interface AppDropdownProps<T extends string = string> {
  label?: string;
  placeholder?: string;
  value: T | null;
  options: DropdownOption<T>[];
  onSelect: (value: T) => void;
  error?: string | null;
}

export function AppDropdown<T extends string = string>({
  label,
  placeholder = 'Select an option',
  value,
  options,
  onSelect,
  error,
}: AppDropdownProps<T>) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((opt) => opt.value === value) ?? null;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <AppText variant="label" tone="secondary" style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: palette.surface,
            borderColor: error ? palette.danger : palette.border,
          },
        ]}
      >
        <AppText
          variant="body"
          tone={selectedOption ? 'default' : 'muted'}
          numberOfLines={1}
          style={styles.triggerText}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </AppText>
        <Ionicons
          name="chevron-down"
          size={18}
          color={palette.textSecondary}
        />
      </Pressable>

      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}

      <AppModal
        visible={open}
        onClose={() => setOpen(false)}
        title={label ?? 'Select Option'}
      >
        <View style={styles.optionsList}>
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  onSelect(option.value);
                  setOpen(false);
                }}
                style={[
                  styles.optionRow,
                  {
                    backgroundColor: isSelected
                      ? palette.primaryMuted
                      : palette.surfaceElevated,
                    borderColor: isSelected
                      ? palette.primary
                      : 'transparent',
                  },
                ]}
              >
                <View style={styles.optionText}>
                  <AppText
                    variant="subtitle"
                    tone={isSelected ? 'primary' : 'default'}
                  >
                    {option.label}
                  </AppText>
                  {option.description ? (
                    <AppText variant="caption" tone="secondary">
                      {option.description}
                    </AppText>
                  ) : null}
                </View>
                {isSelected ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={palette.primary}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </AppModal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.xs,
  },
  label: {
    marginBottom: 2,
  },
  trigger: {
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  triggerText: {
    flex: 1,
  },
  optionsList: {
    gap: Spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
});
