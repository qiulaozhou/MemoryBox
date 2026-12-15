import React, { ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface SettingsRowProps {
  icon: string;
  title: string;
  subtitle?: string;
  rightElement: ReactNode;
  onPress?: () => void;
  titleColor?: string;
  isLast?: boolean;
}

export default function SettingsRow({
  icon,
  title,
  subtitle,
  rightElement,
  onPress,
  titleColor = '#2C2420',
  isLast = false,
}: SettingsRowProps) {
  const Component = onPress ? TouchableOpacity : View;

  return (
    <Component
      style={[styles.row, !isLast && styles.rowBorder]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <Text style={styles.icon}>{icon}</Text>
      <View style={styles.content}>
        <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      <View style={styles.rightElement}>{rightElement}</View>
    </Component>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F5F0E8',
  },
  icon: {
    fontSize: 18,
    width: 28,
  },
  content: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
  },
  subtitle: {
    fontSize: 11,
    color: '#8A7A6A',
    marginTop: 2,
  },
  rightElement: {
    marginLeft: 12,
  },
});
