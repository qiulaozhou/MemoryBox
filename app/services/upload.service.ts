import { api } from './api';
import { UploadResponse } from '../types/diary.types';
import * as ImagePicker from 'expo-image-picker';

class UploadService {
  /**
   * 上传单张图片
   */
  async uploadImage(imageUri: string): Promise<UploadResponse> {
    const formData = new FormData();
    
    const filename = imageUri.split('/').pop() || 'image.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    formData.append('file', {
      uri: imageUri,
      name: filename,
      type,
    } as any);

    const response = await api.post('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.data;
  }

  /**
   * 批量上传图片
   */
  async uploadImages(imageUris: string[]): Promise<UploadResponse[]> {
    const formData = new FormData();

    imageUris.forEach((uri, index) => {
      const filename = uri.split('/').pop() || `image${index}.jpg`;
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('files', {
        uri,
        name: filename,
        type,
      } as any);
    });

    const response = await api.post('/upload/images', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.data;
  }

  /**
   * 选择单张图片
   */
  async pickSingleImage(): Promise<string | null> {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      alert('需要相册权限才能选择图片');
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      // Disable the native image editing page to avoid hidden action buttons on some devices.
      allowsEditing: false,
      quality: 0.8,
    });

    if (result.canceled) {
      return null;
    }

    return result.assets[0].uri;
  }

  /**
   * 选择多张图片
   */
  async pickMultipleImages(maxCount: number = 9): Promise<string[]> {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      alert('需要相册权限才能选择图片');
      return [];
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: maxCount,
    });

    if (result.canceled) {
      return [];
    }

    return result.assets.map((asset) => asset.uri);
  }

  /**
   * 拍照
   */
  async takePhoto(): Promise<string | null> {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (!permissionResult.granted) {
      alert('需要相机权限才能拍照');
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.8,
    });

    if (result.canceled) {
      return null;
    }

    return result.assets[0].uri;
  }
}

export default new UploadService();
