import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

interface ImagePickerProps {
  images: string[];
  maxImages?: number;
  onAddImage: () => void;
  onRemoveImage: (index: number) => void;
}

export default function ImagePickerComponent({
  images,
  maxImages = 9,
  onAddImage,
  onRemoveImage,
}: ImagePickerProps) {
  const handleRemove = (index: number) => {
    Alert.alert('删除图片', '确定要删除这张图片吗？', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => onRemoveImage(index) },
    ]);
  };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      {images.map((uri, index) => (
        <View key={uri} style={styles.imageContainer}>
          <Image source={{ uri }} style={styles.image} resizeMode="cover" />
          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => handleRemove(index)}
          >
            <Ionicons name="close-circle" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      ))}

      {images.length < maxImages && (
        <TouchableOpacity style={styles.addButton} onPress={onAddImage}>
          <Ionicons name="camera" size={32} color={COLORS.textSecondary} />
          <Text style={styles.addText}>添加图片</Text>
          <Text style={styles.countText}>
            {images.length}/{maxImages}
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  imageContainer: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: COLORS.error,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  addButton: {
    width: 100,
    height: 100,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  countText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
