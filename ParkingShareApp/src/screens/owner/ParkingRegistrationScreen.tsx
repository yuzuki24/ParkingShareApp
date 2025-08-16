import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  Platform,
} from 'react-native';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { RootState } from '../../store/store';
import { ParkingLot, BusinessHours } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

export default function ParkingRegistrationScreen({ navigation }: any) {
  const currentUser = useSelector((state: RootState) => state.app.user);
  
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    latitude: 35.658034,
    longitude: 139.701636,
    pricePerHour: '',
    pricePerDay: '',
    maxCapacity: '',
    description: '',
    images: [] as string[],
  });

  const [businessHours, setBusinessHours] = useState<BusinessHours>({
    monday: { open: '06:00', close: '24:00', isOpen: true },
    tuesday: { open: '06:00', close: '24:00', isOpen: true },
    wednesday: { open: '06:00', close: '24:00', isOpen: true },
    thursday: { open: '06:00', close: '24:00', isOpen: true },
    friday: { open: '06:00', close: '24:00', isOpen: true },
    saturday: { open: '06:00', close: '24:00', isOpen: true },
    sunday: { open: '06:00', close: '24:00', isOpen: true },
  });

  const [loading, setLoading] = useState(false);

  if (!currentUser) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>ユーザー情報が見つかりません</Text>
      </View>
    );
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleImagePicker = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('権限が必要です', '写真ライブラリへのアクセス許可が必要です。');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, result.assets[0].uri],
        }));
      }
    } catch (error) {
      console.error('画像選択エラー:', error);
      Alert.alert('エラー', '画像の選択に失敗しました。');
    }
  };

  const handleRemoveImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleBusinessHoursChange = (day: keyof BusinessHours, field: 'open' | 'close' | 'isOpen', value: string | boolean) => {
    setBusinessHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('エラー', '駐車場名を入力してください。');
      return false;
    }
    if (!formData.address.trim()) {
      Alert.alert('エラー', '住所を入力してください。');
      return false;
    }
    if (!formData.pricePerHour || !formData.pricePerDay || !formData.maxCapacity) {
      Alert.alert('エラー', '料金と駐車可能台数を入力してください。');
      return false;
    }
    if (formData.images.length === 0) {
      Alert.alert('エラー', '駐車場の写真を1枚以上追加してください。');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);

    // ダミー登録処理
    setTimeout(() => {
      const newParkingLot: ParkingLot = {
        id: `parking-${Date.now()}`,
        name: formData.name,
        address: formData.address,
        latitude: formData.latitude,
        longitude: formData.longitude,
        pricePerHour: parseInt(formData.pricePerHour),
        pricePerDay: parseInt(formData.pricePerDay),
        maxCapacity: parseInt(formData.maxCapacity),
        currentOccupancy: 0,
        images: formData.images,
        description: formData.description,
        ownerId: currentUser.id,
        businessHours,
        isAvailable: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setLoading(false);
      
      Alert.alert(
        '登録完了',
        '駐車場の登録が完了しました！',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    }, 2000);
  };

  const renderBusinessHours = () => {
    const days = [
      { key: 'monday', label: '月' },
      { key: 'tuesday', label: '火' },
      { key: 'wednesday', label: '水' },
      { key: 'thursday', label: '木' },
      { key: 'friday', label: '金' },
      { key: 'saturday', label: '土' },
      { key: 'sunday', label: '日' },
    ];

    return days.map(({ key, label }) => (
      <View key={key} style={styles.hourItem}>
        <View style={styles.dayContainer}>
          <Text style={styles.dayLabel}>{label}</Text>
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => handleBusinessHoursChange(key as keyof BusinessHours, 'isOpen', !businessHours[key as keyof BusinessHours].isOpen)}
          >
            <View style={[
              styles.toggle,
              businessHours[key as keyof BusinessHours].isOpen && styles.toggleActive
            ]}>
              <View style={[
                styles.toggleThumb,
                businessHours[key as keyof BusinessHours].isOpen && styles.toggleThumbActive
              ]} />
            </View>
          </TouchableOpacity>
        </View>
        
        {businessHours[key as keyof BusinessHours].isOpen && (
          <View style={styles.timeInputs}>
            <TextInput
              style={styles.timeInput}
              value={businessHours[key as keyof BusinessHours].open}
              onChangeText={(value) => handleBusinessHoursChange(key as keyof BusinessHours, 'open', value)}
              placeholder="06:00"
            />
            <Text style={styles.timeSeparator}>-</Text>
            <TextInput
              style={styles.timeInput}
              value={businessHours[key as keyof BusinessHours].close}
              onChangeText={(value) => handleBusinessHoursChange(key as keyof BusinessHours, 'close', value)}
              placeholder="24:00"
            />
          </View>
        )}
      </View>
    ));
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>駐車場登録</Text>

        {/* 基本情報 */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>基本情報</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>駐車場名 *</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(value) => handleInputChange('name', value)}
              placeholder="例: 渋谷駅前駐車場"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>住所 *</Text>
            <TextInput
              style={styles.input}
              value={formData.address}
              onChangeText={(value) => handleInputChange('address', value)}
              placeholder="例: 東京都渋谷区渋谷1-1-1"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>説明</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.description}
              onChangeText={(value) => handleInputChange('description', value)}
              placeholder="駐車場の特徴や注意事項を入力してください"
              multiline
              numberOfLines={3}
            />
          </View>
        </Card>

        {/* 料金設定 */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>料金設定</Text>
          
          <View style={styles.priceContainer}>
            <View style={styles.priceInput}>
              <Text style={styles.label}>時間料金 *</Text>
              <View style={styles.priceInputContainer}>
                <TextInput
                  style={styles.priceInputField}
                  value={formData.pricePerHour}
                  onChangeText={(value) => handleInputChange('pricePerHour', value)}
                  placeholder="300"
                  keyboardType="numeric"
                />
                <Text style={styles.priceUnit}>円/時間</Text>
              </View>
            </View>

            <View style={styles.priceInput}>
              <Text style={styles.label}>日額 *</Text>
              <View style={styles.priceInputContainer}>
                <TextInput
                  style={styles.priceInputField}
                  value={formData.pricePerDay}
                  onChangeText={(value) => handleInputChange('pricePerDay', value)}
                  placeholder="2000"
                  keyboardType="numeric"
                />
                <Text style={styles.priceUnit}>円/日</Text>
              </View>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>駐車可能台数 *</Text>
            <View style={styles.capacityInputContainer}>
              <TextInput
                style={styles.capacityInput}
                value={formData.maxCapacity}
                onChangeText={(value) => handleInputChange('maxCapacity', value)}
                placeholder="50"
                keyboardType="numeric"
              />
              <Text style={styles.capacityUnit}>台</Text>
            </View>
          </View>
        </Card>

        {/* 営業時間 */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>営業時間</Text>
          {renderBusinessHours()}
        </Card>

        {/* 写真 */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>写真 *</Text>
          <Text style={styles.photoNote}>駐車場の写真を追加してください（最低1枚）</Text>
          
          <View style={styles.photoContainer}>
            {formData.images.map((image, index) => (
              <View key={index} style={styles.photoItem}>
                <Image source={{ uri: image }} style={styles.photo} />
                <TouchableOpacity
                  style={styles.removePhotoButton}
                  onPress={() => handleRemoveImage(index)}
                >
                  <Ionicons name="close-circle" size={24} color="#FF6B6B" />
                </TouchableOpacity>
              </View>
            ))}
            
            {formData.images.length < 5 && (
              <TouchableOpacity style={styles.addPhotoButton} onPress={handleImagePicker}>
                <Ionicons name="camera-outline" size={30} color="#007AFF" />
                <Text style={styles.addPhotoText}>写真を追加</Text>
              </TouchableOpacity>
            )}
          </View>
        </Card>

        {/* 登録ボタン */}
        <Button
          title="駐車場を登録"
          onPress={handleSubmit}
          loading={loading}
          style={styles.submitButton}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  card: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  priceContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  priceInput: {
    flex: 1,
  },
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  priceInputField: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  priceUnit: {
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#666',
  },
  capacityInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  capacityInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  capacityUnit: {
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#666',
  },
  hourItem: {
    marginBottom: 16,
  },
  dayContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dayLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  toggleButton: {
    padding: 4,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleActive: {
    backgroundColor: '#007AFF',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  toggleThumbActive: {
    transform: [{ translateX: 22 }],
  },
  timeInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 20,
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 14,
    backgroundColor: '#fff',
    width: 80,
  },
  timeSeparator: {
    marginHorizontal: 8,
    fontSize: 16,
    color: '#666',
  },
  photoNote: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  photoContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoItem: {
    position: 'relative',
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removePhotoButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  addPhotoButton: {
    width: 100,
    height: 100,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addPhotoText: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 4,
  },
  submitButton: {
    marginTop: 20,
    marginBottom: 40,
  },
});
