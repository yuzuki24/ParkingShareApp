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
import { useSelector, useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { setUser } from '../../store/store';
import { RootState } from '../../store/store';
import { Booking } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

export default function UserProfileScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.app.user);
  const bookings = useSelector((state: RootState) => state.app.bookings);
  const parkingLots = useSelector((state: RootState) => state.app.parkingLots);
  const [activeTab, setActiveTab] = useState<'profile' | 'bookings'>('profile');

  if (!currentUser) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>ユーザー情報が見つかりません</Text>
      </View>
    );
  }

  const handleLogout = () => {
    Alert.alert(
      'ログアウト',
      'ログアウトしますか？',
      [
        {
          text: 'キャンセル',
          style: 'cancel',
        },
        {
          text: 'ログアウト',
          style: 'destructive',
          onPress: () => {
            dispatch(setUser(null));
            navigation.reset({
              index: 0,
              routes: [{ name: 'Auth' }],
            });
          },
        },
      ]
    );
  };

  const handleRoleChange = () => {
    navigation.navigate('RoleSelection');
  };

  const getBookingStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return '#4CAF50';
      case 'pending':
        return '#FF9800';
      case 'cancelled':
        return '#FF6B6B';
      case 'completed':
        return '#2196F3';
      default:
        return '#666';
    }
  };

  const getBookingStatusText = (status: string) => {
    switch (status) {
      case 'confirmed':
        return '予約済み';
      case 'pending':
        return '保留中';
      case 'cancelled':
        return 'キャンセル';
      case 'completed':
        return '完了';
      default:
        return status;
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getParkingLotName = (parkingLotId: string) => {
    const parkingLot = parkingLots.find(p => p.id === parkingLotId);
    return parkingLot ? parkingLot.name : '不明な駐車場';
  };

  const renderProfile = () => (
    <View style={styles.profileContent}>
      <Card style={styles.profileCard}>
        <View style={styles.avatarContainer}>
          <LinearGradient
            colors={['#007AFF', '#0056CC']}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>
              {currentUser.nickname.charAt(0).toUpperCase()}
            </Text>
          </LinearGradient>
        </View>
        
        <Text style={styles.userName}>{currentUser.nickname}</Text>
        <Text style={styles.userEmail}>{currentUser.email}</Text>
        
        <View style={styles.userStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{bookings.length}</Text>
            <Text style={styles.statLabel}>予約回数</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {bookings.filter(b => b.status === 'completed').length}
            </Text>
            <Text style={styles.statLabel}>利用回数</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.settingsCard}>
        <Text style={styles.sectionTitle}>設定</Text>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleRoleChange}>
          <View style={styles.settingLeft}>
            <Ionicons name="swap-horizontal-outline" size={20} color="#666" />
            <Text style={styles.settingText}>ユーザータイプ変更</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <View style={styles.settingLeft}>
            <Ionicons name="notifications-outline" size={20} color="#666" />
            <Text style={styles.settingText}>通知設定</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem}>
          <View style={styles.settingLeft}>
            <Ionicons name="help-circle-outline" size={20} color="#666" />
            <Text style={styles.settingText}>ヘルプ・サポート</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>
      </Card>

      <Button
        title="ログアウト"
        onPress={handleLogout}
        variant="outline"
        style={styles.logoutButton}
      />
    </View>
  );

  const renderBookings = () => (
    <View style={styles.bookingsContent}>
      {bookings.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="calendar-outline" size={60} color="#ccc" />
          <Text style={styles.emptyTitle}>予約履歴がありません</Text>
          <Text style={styles.emptyText}>
            駐車場を予約すると、ここに履歴が表示されます
          </Text>
          <Button
            title="駐車場を探す"
            onPress={() => navigation.navigate('Map')}
            style={styles.emptyButton}
          />
        </Card>
      ) : (
        bookings.map((booking) => (
          <Card key={booking.id} style={styles.bookingCard}>
            <View style={styles.bookingHeader}>
              <Text style={styles.bookingTitle}>
                {getParkingLotName(booking.parkingLotId)}
              </Text>
              <View style={[
                styles.statusBadge,
                { backgroundColor: getBookingStatusColor(booking.status) }
              ]}>
                <Text style={styles.statusText}>
                  {getBookingStatusText(booking.status)}
                </Text>
              </View>
            </View>
            
            <View style={styles.bookingDetails}>
              <View style={styles.bookingInfo}>
                <Ionicons name="calendar-outline" size={16} color="#666" />
                <Text style={styles.bookingText}>
                  {formatDate(booking.startTime)} - {formatDate(booking.endTime)}
                </Text>
              </View>
              
              <View style={styles.bookingInfo}>
                <Ionicons name="cash-outline" size={16} color="#666" />
                <Text style={styles.bookingText}>
                  ¥{booking.totalPrice.toLocaleString()}
                </Text>
              </View>
            </View>
          </Card>
        ))
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ヘッダー */}
      <LinearGradient
        colors={['#007AFF', '#0056CC']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>マイページ</Text>
      </LinearGradient>

      {/* タブ */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'profile' && styles.activeTab]}
          onPress={() => setActiveTab('profile')}
        >
          <Ionicons 
            name="person-outline" 
            size={20} 
            color={activeTab === 'profile' ? '#007AFF' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'profile' && styles.activeTabText]}>
            プロフィール
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'bookings' && styles.activeTab]}
          onPress={() => setActiveTab('bookings')}
        >
          <Ionicons 
            name="calendar-outline" 
            size={20} 
            color={activeTab === 'bookings' ? '#007AFF' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'bookings' && styles.activeTabText]}>
            予約履歴
          </Text>
        </TouchableOpacity>
      </View>

      {/* コンテンツ */}
      <ScrollView style={styles.content}>
        {activeTab === 'profile' ? renderProfile() : renderBookings()}
      </ScrollView>
    </View>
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
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#f0f8ff',
  },
  tabText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  profileContent: {
    gap: 16,
  },
  profileCard: {
    alignItems: 'center',
    padding: 24,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  userStats: {
    flexDirection: 'row',
    gap: 40,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  settingsCard: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  logoutButton: {
    marginTop: 20,
  },
  bookingsContent: {
    gap: 12,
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
  bookingCard: {
    marginBottom: 12,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  bookingTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  bookingDetails: {
    gap: 8,
  },
  bookingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookingText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
});
