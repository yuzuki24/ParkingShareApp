import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { RootState } from '../../store/store';
import { ParkingLot } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

// ダミーのオーナー駐車場データ
const dummyOwnerParkingLots: ParkingLot[] = [
  {
    id: 'owner1',
    name: '渋谷駅前駐車場',
    address: '東京都渋谷区渋谷1-1-1',
    latitude: 35.658034,
    longitude: 139.701636,
    pricePerHour: 300,
    pricePerDay: 2000,
    maxCapacity: 50,
    currentOccupancy: 35,
    images: ['https://via.placeholder.com/300x200'],
    description: '渋谷駅から徒歩3分の便利な駐車場です。',
    ownerId: 'owner1',
    businessHours: {
      monday: { open: '06:00', close: '24:00', isOpen: true },
      tuesday: { open: '06:00', close: '24:00', isOpen: true },
      wednesday: { open: '06:00', close: '24:00', isOpen: true },
      thursday: { open: '06:00', close: '24:00', isOpen: true },
      friday: { open: '06:00', close: '24:00', isOpen: true },
      saturday: { open: '06:00', close: '24:00', isOpen: true },
      sunday: { open: '06:00', close: '24:00', isOpen: true },
    },
    isAvailable: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export default function OwnerDashboardScreen({ navigation }: any) {
  const currentUser = useSelector((state: RootState) => state.app.user);
  const [parkingLots] = useState<ParkingLot[]>(dummyOwnerParkingLots);

  if (!currentUser) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>ユーザー情報が見つかりません</Text>
      </View>
    );
  }

  const handleAddParkingLot = () => {
    navigation.navigate('ParkingRegistration');
  };

  const handleEditParkingLot = (parkingLot: ParkingLot) => {
    Alert.alert('編集機能', '駐車場編集機能は開発中です。');
  };

  const handleDeleteParkingLot = (parkingLot: ParkingLot) => {
    Alert.alert(
      '駐車場削除',
      `${parkingLot.name}を削除しますか？`,
      [
        {
          text: 'キャンセル',
          style: 'cancel',
        },
        {
          text: '削除',
          style: 'destructive',
          onPress: () => {
            Alert.alert('削除完了', '駐車場を削除しました。');
          },
        },
      ]
    );
  };

  const calculateTotalRevenue = () => {
    // ダミーの収益計算
    return parkingLots.reduce((total, parkingLot) => {
      return total + (parkingLot.currentOccupancy * parkingLot.pricePerHour * 8); // 1日8時間利用と仮定
    }, 0);
  };

  const calculateTotalBookings = () => {
    // ダミーの予約数計算
    return parkingLots.reduce((total, parkingLot) => {
      return total + Math.floor(parkingLot.currentOccupancy * 0.8); // 80%の利用率と仮定
    }, 0);
  };

  const getAvailabilityColor = (parkingLot: ParkingLot) => {
    if (!parkingLot.isAvailable) return '#FF6B6B';
    const occupancyRate = parkingLot.currentOccupancy / parkingLot.maxCapacity;
    if (occupancyRate >= 0.8) return '#FFA500';
    return '#4CAF50';
  };

  return (
    <ScrollView style={styles.container}>
      {/* ヘッダー */}
      <LinearGradient
        colors={['#FF9800', '#F57C00']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.userInfo}>
            <Text style={styles.welcomeText}>お疲れ様です、</Text>
            <Text style={styles.userName}>{currentUser.nickname}さん</Text>
          </View>
          <View style={styles.avatar}>
            <Ionicons name="business" size={30} color="#fff" />
          </View>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {/* 統計カード */}
        <View style={styles.statsContainer}>
          <Card style={styles.statCard}>
            <View style={styles.statContent}>
              <Ionicons name="car" size={24} color="#007AFF" />
              <View style={styles.statText}>
                <Text style={styles.statNumber}>{parkingLots.length}</Text>
                <Text style={styles.statLabel}>登録駐車場</Text>
              </View>
            </View>
          </Card>

          <Card style={styles.statCard}>
            <View style={styles.statContent}>
              <Ionicons name="calendar" size={24} color="#4CAF50" />
              <View style={styles.statText}>
                <Text style={styles.statNumber}>{calculateTotalBookings()}</Text>
                <Text style={styles.statLabel}>今日の予約</Text>
              </View>
            </View>
          </Card>

          <Card style={styles.statCard}>
            <View style={styles.statContent}>
              <Ionicons name="cash" size={24} color="#FF9800" />
              <View style={styles.statText}>
                <Text style={styles.statNumber}>¥{calculateTotalRevenue().toLocaleString()}</Text>
                <Text style={styles.statLabel}>今日の収益</Text>
              </View>
            </View>
          </Card>
        </View>

        {/* アクションボタン */}
        <Card style={styles.actionCard}>
          <Button
            title="新しい駐車場を登録"
            onPress={handleAddParkingLot}
            style={styles.addButton}
          />
        </Card>

        {/* 駐車場一覧 */}
        <View style={styles.parkingListContainer}>
          <Text style={styles.sectionTitle}>登録駐車場</Text>
          
          {parkingLots.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="car-outline" size={60} color="#ccc" />
              <Text style={styles.emptyTitle}>駐車場が登録されていません</Text>
              <Text style={styles.emptyText}>
                駐車場を登録して収益を開始しましょう
              </Text>
              <Button
                title="駐車場を登録"
                onPress={handleAddParkingLot}
                style={styles.emptyButton}
              />
            </Card>
          ) : (
            parkingLots.map((parkingLot) => (
              <Card key={parkingLot.id} style={styles.parkingCard}>
                <View style={styles.parkingHeader}>
                  <View style={styles.parkingInfo}>
                    <Text style={styles.parkingName}>{parkingLot.name}</Text>
                    <Text style={styles.parkingAddress}>{parkingLot.address}</Text>
                  </View>
                  <View style={[
                    styles.availabilityBadge,
                    { backgroundColor: getAvailabilityColor(parkingLot) }
                  ]}>
                    <Text style={styles.availabilityText}>
                      {parkingLot.isAvailable ? '営業中' : '休業中'}
                    </Text>
                  </View>
                </View>

                <View style={styles.parkingStats}>
                  <View style={styles.statItem}>
                    <Ionicons name="time-outline" size={16} color="#666" />
                    <Text style={styles.statText}>¥{parkingLot.pricePerHour}/時間</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Ionicons name="car-outline" size={16} color="#666" />
                    <Text style={styles.statText}>
                      {parkingLot.currentOccupancy}/{parkingLot.maxCapacity}台
                    </Text>
                  </View>
                </View>

                <View style={styles.parkingActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleEditParkingLot(parkingLot)}
                  >
                    <Ionicons name="create-outline" size={20} color="#007AFF" />
                    <Text style={styles.actionText}>編集</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => navigation.navigate('OwnerBookingManagement')}
                  >
                    <Ionicons name="calendar-outline" size={20} color="#4CAF50" />
                    <Text style={styles.actionText}>予約管理</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleDeleteParkingLot(parkingLot)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
                    <Text style={styles.actionText}>削除</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))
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
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    padding: 16,
  },
  statContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    marginLeft: 12,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  actionCard: {
    marginBottom: 20,
  },
  addButton: {
    marginBottom: 0,
  },
  parkingListContainer: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyButton: {
    width: 200,
  },
  parkingCard: {
    marginBottom: 12,
  },
  parkingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  parkingInfo: {
    flex: 1,
  },
  parkingName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  parkingAddress: {
    fontSize: 14,
    color: '#666',
  },
  availabilityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  availabilityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  parkingStats: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  statText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  parkingActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  actionText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 4,
  },
});
