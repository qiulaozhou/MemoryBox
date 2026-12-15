import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { MOODS } from '../../constants/moods';
import { COLORS } from '../../constants/colors';

interface MoodSelectorProps {
  selectedMood?: string;
  onSelect: (mood: string) => void;
}

export default function MoodSelector({ selectedMood, onSelect }: MoodSelectorProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {MOODS.map((mood) => {
        const isSelected = selectedMood === mood.value;
        return (
          <TouchableOpacity
            key={mood.value}
            style={[
              styles.moodItem,
              isSelected && { backgroundColor: mood.color + '20', borderColor: mood.color },
            ]}
            onPress={() => onSelect(mood.value)}
          >
            <Text style={styles.emoji}>{mood.emoji}</Text>
            <Text style={[styles.label, isSelected && { color: mood.color, fontWeight: '600' }]}>
              {mood.label}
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
  moodItem: {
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
