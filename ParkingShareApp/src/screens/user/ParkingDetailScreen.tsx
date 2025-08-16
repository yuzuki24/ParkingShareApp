import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { RootState } from '../../store/store';
import { ParkingLot } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

const { width } = Dimensions.get('window');

export default function ParkingDetailScreen({ navigation }: any) {
  const selectedParkingLot = useSelector((state: RootState) => state.app.selectedParkingLot);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  if (!selectedParkingLot) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>駐車場情報が見つかりません</Text>
      </View>
    );
  }

  const handleBooking = () => {
    navigation.navigate('Booking');
  };

  const handleImageChange = (index: number) => {
    setCurrentImageIndex(index);
  };

  const getBusinessHoursText = (parkingLot: ParkingLot) => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'lowercase' });
    const hours = parkingLot.businessHours[today as keyof typeof parkingLot.businessHours];
    
    if (hours.isOpen) {
      return `${hours.open} - ${hours.close}`;
    }
    return '定休日';
  };

  const getAvailabilityColor = (parkingLot: ParkingLot) => {
    if (!parkingLot.isAvailable) return '#FF6B6B';
    const occupancyRate = parkingLot.currentOccupancy / parkingLot.maxCapacity;
    if (occupancyRate >= 0.8) return '#FFA500';
    return '#4CAF50';
  };

  return (
    <ScrollView style={styles.container}>
      {/* 画像スライダー */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: selectedParkingLot.images[currentImageIndex] }}
          style={styles.mainImage}
          resizeMode="cover"
        />
        
        {/* 画像インジケーター */}
        {selectedParkingLot.images.length > 1 && (
          <View style={styles.imageIndicators}>
            {selectedParkingLot.images.map((_, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.indicator,
                  index === currentImageIndex && styles.activeIndicator
                ]}
                onPress={() => handleImageChange(index)}
              />
            ))}
          </View>
        )}

        {/* 戻るボタン */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        {/* 利用可能状況バッジ */}
        <View style={[
          styles.availabilityBadge,
          { backgroundColor: getAvailabilityColor(selectedParkingLot) }
        ]}>
          <Text style={styles.availabilityText}>
            {selectedParkingLot.isAvailable ? '空きあり' : '満車'}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        {/* 基本情報 */}
        <Card style={styles.infoCard}>
          <Text style={styles.title}>{selectedParkingLot.name}</Text>
          <Text style={styles.address}>{selectedParkingLot.address}</Text>
          
          <View style={styles.priceContainer}>
            <View style={styles.priceItem}>
              <Text style={styles.priceLabel}>時間料金</Text>
              <Text style={styles.priceValue}>¥{selectedParkingLot.pricePerHour}</Text>
            </View>
            <View style={styles.priceItem}>
              <Text style={styles.priceLabel}>日額</Text>
              <Text style={styles.priceValue}>¥{selectedParkingLot.pricePerDay}</Text>
            </View>
          </View>
        </Card>

        {/* 詳細情報 */}
        <Card style={styles.detailCard}>
          <Text style={styles.sectionTitle}>詳細情報</Text>
          
          <View style={styles.detailItem}>
            <Ionicons name="time-outline" size={20} color="#666" />
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>営業時間</Text>
              <Text style={styles.detailValue}>
                {getBusinessHoursText(selectedParkingLot)}
              </Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Ionicons name="car-outline" size={20} color="#666" />
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>駐車可能台数</Text>
              <Text style={styles.detailValue}>
                {selectedParkingLot.currentOccupancy}/{selectedParkingLot.maxCapacity}台
              </Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Ionicons name="information-circle-outline" size={20} color="#666" />
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>説明</Text>
              <Text style={styles.detailValue}>{selectedParkingLot.description}</Text>
            </View>
          </View>
        </Card>

        {/* 営業時間詳細 */}
        <Card style={styles.hoursCard}>
          <Text style={styles.sectionTitle}>営業時間</Text>
          {Object.entries(selectedParkingLot.businessHours).map(([day, hours]) => (
            <View key={day} style={styles.hourItem}>
              <Text style={styles.dayText}>
                {day === 'monday' && '月'}
                {day === 'tuesday' && '火'}
                {day === 'wednesday' && '水'}
                {day === 'thursday' && '木'}
                {day === 'friday' && '金'}
                {day === 'saturday' && '土'}
                {day === 'sunday' && '日'}
              </Text>
              <Text style={styles.hourText}>
                {hours.isOpen ? `${hours.open} - ${hours.close}` : '定休日'}
              </Text>
            </View>
          ))}
        </Card>

        {/* 予約ボタン */}
        <View style={styles.bookingContainer}>
          <Button
            title="予約する"
            onPress={handleBooking}
            disabled={!selectedParkingLot.isAvailable}
            style={styles.bookingButton}
          />
          {!selectedParkingLot.isAvailable && (
            <Text style={styles.unavailableText}>
              現在満車のため予約できません
            </Text>
          )}
        </View>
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
  imageContainer: {
    height: 250,
    position: 'relative',
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  imageIndicators: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: '#fff',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  availabilityBadge: {
    position: 'absolute',
    top: 20,
    right: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  availabilityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    padding: 20,
  },
  infoCard: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  address: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  priceItem: {
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  detailCard: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  detailContent: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: '#333',
    lineHeight: 22,
  },
  hoursCard: {
    marginBottom: 16,
  },
  hourItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dayText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  hourText: {
    fontSize: 16,
    color: '#666',
  },
  bookingContainer: {
    marginTop: 20,
  },
  bookingButton: {
    marginBottom: 12,
  },
  unavailableText: {
    textAlign: 'center',
    color: '#FF6B6B',
    fontSize: 14,
  },
});
