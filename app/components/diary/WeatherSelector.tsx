import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { WEATHERS } from '../../constants/moods';
import { COLORS } from '../../constants/colors';

interface WeatherSelectorProps {
  selectedWeather?: string;
  onSelect: (weather: string) => void;
}

export default function WeatherSelector({ selectedWeather, onSelect }: WeatherSelectorProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {WEATHERS.map((weather) => {
        const isSelected = selectedWeather === weather.value;
        return (
          <TouchableOpacity
            key={weather.value}
            style={[
              styles.weatherItem,
              isSelected && { backgroundColor: weather.color + '20', borderColor: weather.color },
            ]}
            onPress={() => onSelect(weather.value)}
          >
            <Text style={styles.emoji}>{weather.emoji}</Text>
            <Text
              style={[styles.label, isSelected && { color: weather.color, fontWeight: '600' }]}
            >
              {weather.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  weatherItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    minWidth: 80,
  },
  emoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
