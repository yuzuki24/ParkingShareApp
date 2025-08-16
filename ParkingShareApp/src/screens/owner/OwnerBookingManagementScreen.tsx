import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { RootState } from '../../store/store';
import { Booking } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

// ダミーの予約データ
const dummyBookings: Booking[] = [
  {
    id: 'booking1',
    parkingLotId: 'owner1',
    userId: 'user1',
    startTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2時間後
    endTime: new Date(Date.now() + 6 * 60 * 60 * 1000), // 6時間後
    totalPrice: 1200,
    status: 'confirmed',
    paymentStatus: 'paid',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'booking2',
    parkingLotId: 'owner1',
    userId: 'user2',
    startTime: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2時間前
    endTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2時間後
    totalPrice: 800,
    status: 'completed',
    paymentStatus: 'paid',
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
    updatedAt: new Date(),
  },
  {
    id: 'booking3',
    parkingLotId: 'owner1',
    userId: 'user3',
    startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // 明日
    endTime: new Date(Date.now() + 30 * 60 * 60 * 1000), // 明日+6時間
    totalPrice: 1800,
    status: 'pending',
    paymentStatus: 'pending',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export default function OwnerBookingManagementScreen({ navigation }: any) {
  const currentUser = useSelector((state: RootState) => state.app.user);
  const [bookings] = useState<Booking[]>(dummyBookings);
  const [activeTab, setActiveTab] = useState<'today' | 'upcoming' | 'past'>('today');

  if (!currentUser) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>ユーザー情報が見つかりません</Text>
      </View>
    );
  }

  const handleStatusChange = (booking: Booking, newStatus: string) => {
    Alert.alert(
      'ステータス変更',
      `予約のステータスを「${getStatusText(newStatus)}」に変更しますか？`,
      [
        {
          text: 'キャンセル',
          style: 'cancel',
        },
        {
          text: '変更',
          onPress: () => {
            Alert.alert('変更完了', 'ステータスを変更しました。');
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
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

  const getStatusText = (status: string) => {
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

  const getPaymentStatusText = (status: string) => {
    switch (status) {
      case 'paid':
        return '支払い済み';
      case 'pending':
        return '支払い待ち';
      case 'refunded':
        return '返金済み';
      default:
        return status;
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('ja-JP', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateTodayRevenue = () => {
    const today = new Date();
    return bookings
      .filter(booking => {
        const bookingDate = new Date(booking.startTime);
        return bookingDate.toDateString() === today.toDateString() && booking.status === 'completed';
      })
      .reduce((total, booking) => total + booking.totalPrice, 0);
  };

  const calculateTotalRevenue = () => {
    return bookings
      .filter(booking => booking.status === 'completed')
      .reduce((total, booking) => total + booking.totalPrice, 0);
  };

  const filterBookings = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    switch (activeTab) {
      case 'today':
        return bookings.filter(booking => {
          const bookingDate = new Date(booking.startTime);
          return bookingDate >= today && bookingDate < tomorrow;
        });
      case 'upcoming':
        return bookings.filter(booking => {
          const bookingDate = new Date(booking.startTime);
          return bookingDate >= tomorrow;
        });
      case 'past':
        return bookings.filter(booking => {
          const bookingDate = new Date(booking.startTime);
          return bookingDate < today;
        });
      default:
        return bookings;
    }
  };

  const filteredBookings = filterBookings();

  const renderStats = () => (
    <View style={styles.statsContainer}>
      <Card style={styles.statCard}>
        <View style={styles.statContent}>
          <Ionicons name="calendar" size={24} color="#007AFF" />
          <View style={styles.statText}>
            <Text style={styles.statNumber}>{filteredBookings.length}</Text>
            <Text style={styles.statLabel}>予約数</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.statCard}>
        <View style={styles.statContent}>
          <Ionicons name="cash" size={24} color="#4CAF50" />
          <View style={styles.statText}>
            <Text style={styles.statNumber}>¥{calculateTodayRevenue().toLocaleString()}</Text>
            <Text style={styles.statLabel}>今日の収益</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.statCard}>
        <View style={styles.statContent}>
          <Ionicons name="trending-up" size={24} color="#FF9800" />
          <View style={styles.statText}>
            <Text style={styles.statNumber}>¥{calculateTotalRevenue().toLocaleString()}</Text>
            <Text style={styles.statLabel}>総収益</Text>
          </View>
        </View>
      </Card>
    </View>
  );

  const renderBookingItem = (booking: Booking) => (
    <Card key={booking.id} style={styles.bookingCard}>
      <View style={styles.bookingHeader}>
        <View style={styles.bookingInfo}>
          <Text style={styles.bookingId}>予約 #{booking.id.slice(-6)}</Text>
          <Text style={styles.bookingTime}>
            {formatDate(booking.startTime)} - {formatDate(booking.endTime)}
          </Text>
        </View>
        <View style={[
          styles.statusBadge,
          { backgroundColor: getStatusColor(booking.status) }
        ]}>
          <Text style={styles.statusText}>
            {getStatusText(booking.status)}
          </Text>
        </View>
      </View>

      <View style={styles.bookingDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="person-outline" size={16} color="#666" />
          <Text style={styles.detailText}>ユーザーID: {booking.userId}</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Ionicons name="cash-outline" size={16} color="#666" />
          <Text style={styles.detailText}>¥{booking.totalPrice.toLocaleString()}</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Ionicons name="card-outline" size={16} color="#666" />
          <Text style={styles.detailText}>{getPaymentStatusText(booking.paymentStatus)}</Text>
        </View>
      </View>

      {booking.status === 'pending' && (
        <View style={styles.bookingActions}>
          <Button
            title="承認"
            onPress={() => handleStatusChange(booking, 'confirmed')}
            size="small"
            style={styles.actionButton}
          />
          <Button
            title="拒否"
            onPress={() => handleStatusChange(booking, 'cancelled')}
            variant="outline"
            size="small"
            style={styles.actionButton}
          />
        </View>
      )}

      {booking.status === 'confirmed' && (
        <View style={styles.bookingActions}>
          <Button
            title="完了"
            onPress={() => handleStatusChange(booking, 'completed')}
            size="small"
            style={styles.actionButton}
          />
          <Button
            title="キャンセル"
            onPress={() => handleStatusChange(booking, 'cancelled')}
            variant="outline"
            size="small"
            style={styles.actionButton}
          />
        </View>
      )}
    </Card>
  );

  return (
    <View style={styles.container}>
      {/* ヘッダー */}
      <LinearGradient
        colors={['#FF9800', '#F57C00']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>予約管理</Text>
      </LinearGradient>

      {/* 統計 */}
      {renderStats()}

      {/* タブ */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'today' && styles.activeTab]}
          onPress={() => setActiveTab('today')}
        >
          <Text style={[styles.tabText, activeTab === 'today' && styles.activeTabText]}>
            今日
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.activeTab]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.activeTabText]}>
            今後の予約
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'past' && styles.activeTab]}
          onPress={() => setActiveTab('past')}
        >
          <Text style={[styles.tabText, activeTab === 'past' && styles.activeTabText]}>
            過去の予約
          </Text>
        </TouchableOpacity>
      </View>

      {/* 予約一覧 */}
      <ScrollView style={styles.content}>
        {filteredBookings.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={60} color="#ccc" />
            <Text style={styles.emptyTitle}>予約がありません</Text>
            <Text style={styles.emptyText}>
              {activeTab === 'today' && '今日の予約はありません'}
              {activeTab === 'upcoming' && '今後の予約はありません'}
              {activeTab === 'past' && '過去の予約はありません'}
            </Text>
          </Card>
        ) : (
          filteredBookings.map(renderBookingItem)
        )}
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
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingBottom: 10,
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
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#f0f8ff',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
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
  },
  bookingCard: {
    marginBottom: 12,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bookingInfo: {
    flex: 1,
  },
  bookingId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  bookingTime: {
    fontSize: 14,
    color: '#666',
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
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  bookingActions: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  actionButton: {
    flex: 1,
  },
});
