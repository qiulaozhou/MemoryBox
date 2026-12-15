import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type AlertButton,
} from 'react-native';
import { Colors } from '@/constants/colors';
import {
  registerThemedAlertHandler,
  type ThemedAlertPayload,
} from '@/lib/themed-alert';

interface ThemedAlertHostProps {
  children: React.ReactNode;
}

const DEFAULT_BUTTON: AlertButton = {
  text: 'OK',
  style: 'default',
};

function getButtonTextColor(button: AlertButton) {
  if (button.style === 'destructive') {
    return '#BE3A34';
  }
  if (button.style === 'cancel') {
    return Colors.inkMuted;
  }
  return Colors.amber;
}

export function ThemedAlertHost({ children }: ThemedAlertHostProps) {
  const [payload, setPayload] = useState<ThemedAlertPayload | null>(null);

  useEffect(() => {
    const unregister = registerThemedAlertHandler((nextPayload) => {
      setPayload(nextPayload);
    });
    return unregister;
  }, []);

  const actions = useMemo(() => {
    if (!payload?.buttons?.length) {
      return [DEFAULT_BUTTON];
    }
    return payload.buttons;
  }, [payload]);

  const closeDialog = (button?: AlertButton) => {
    const onDismiss = payload?.options?.onDismiss;
    setPayload(null);

    setTimeout(() => {
      button?.onPress?.();
      if (!button) {
        onDismiss?.();
      }
    }, 0);
  };

  const handleRequestClose = () => {
    const cancelButton = actions.find((item) => item.style === 'cancel');
    closeDialog(cancelButton || actions[0]);
  };

  const handleMaskPress = () => {
    if (payload?.options?.cancelable) {
      closeDialog();
    }
  };

  const isColumnActions = actions.length > 2;

  return (
    <>
      {children}
      <Modal
        transparent
        animationType="fade"
        visible={Boolean(payload)}
        onRequestClose={handleRequestClose}
      >
        <Pressable style={styles.overlay} onPress={handleMaskPress}>
          <Pressable style={styles.card} onPress={() => {}}>
            {payload?.title ? <Text style={styles.title}>{payload.title}</Text> : null}
            {payload?.message ? <Text style={styles.message}>{payload.message}</Text> : null}

            <View style={[styles.actions, isColumnActions ? styles.actionsColumn : styles.actionsRow]}>
              {actions.map((button, index) => {
                const label = button.text || 'Confirm';
                return (
                  <Pressable
                    key={`${label}-${index}`}
                    style={[
                      styles.actionButton,
                      !isColumnActions && index > 0 ? styles.actionButtonSplit : null,
                      isColumnActions && index > 0 ? styles.actionButtonStack : null,
                    ]}
                    onPress={() => closeDialog(button)}
                  >
                    <Text style={[styles.actionText, { color: getButtonTextColor(button) }]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 17, 13, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.warmWhite,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: Colors.ink,
    textAlign: 'center',
  },
  message: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 22,
    color: Colors.inkLight,
    textAlign: 'center',
  },
  actions: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  actionsColumn: {
    flexDirection: 'column',
  },
  actionButton: {
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  actionButtonSplit: {
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
  },
  actionButtonStack: {
    marginTop: 4,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
