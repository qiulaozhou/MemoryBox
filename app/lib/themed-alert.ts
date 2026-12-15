import { Alert, type AlertButton, type AlertOptions } from 'react-native';

export interface ThemedAlertPayload {
  title?: string;
  message?: string;
  buttons?: AlertButton[];
  options?: AlertOptions;
}

type ThemedAlertHandler = (payload: ThemedAlertPayload) => void;

const defaultNativeAlert = Alert.alert;
let nativeAlert = defaultNativeAlert;
let activeHandler: ThemedAlertHandler | null = null;

export function setNativeAlert(nextAlert: typeof Alert.alert) {
  nativeAlert = nextAlert;
}

export function registerThemedAlertHandler(handler: ThemedAlertHandler) {
  activeHandler = handler;
  return () => {
    if (activeHandler === handler) {
      activeHandler = null;
    }
  };
}

export function showThemedAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
  options?: AlertOptions,
) {
  const payload: ThemedAlertPayload = {
    title: String(title ?? ''),
    message: typeof message === 'string' ? message : '',
    buttons,
    options,
  };

  if (activeHandler) {
    activeHandler(payload);
    return;
  }

  nativeAlert(payload.title || '', payload.message, buttons, options);
}
