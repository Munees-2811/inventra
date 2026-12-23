import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppButton } from './app-button';
import { AppModal } from './app-modal';
import { AppText } from './app-text';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { palette } = useTheme();

  return (
    <AppModal visible={visible} onClose={onCancel} title={title}>
      <View style={styles.content}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: destructive
                ? palette.dangerMuted
                : palette.primaryMuted,
            },
          ]}
        >
          <Ionicons
            name={destructive ? 'warning-outline' : 'help-circle-outline'}
            size={26}
            color={destructive ? palette.danger : palette.primary}
          />
        </View>
        <AppText variant="body" tone="secondary">
          {message}
        </AppText>
      </View>

      <View style={styles.actions}>
        <AppButton
          label={cancelLabel}
          variant="outline"
          onPress={onCancel}
          style={styles.actionButton}
        />
        <AppButton
          label={confirmLabel}
          variant={destructive ? 'danger' : 'primary'}
          isLoading={isLoading}
          onPress={onConfirm}
          style={styles.actionButton}
        />
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
