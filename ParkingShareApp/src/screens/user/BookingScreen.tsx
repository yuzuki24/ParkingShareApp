import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { RootState } from '../../store/store';
import { addBooking } from '../../store/store';
import { Booking } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

export default function BookingScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const selectedParkingLot = useSelector((state: RootState) => state.app.selectedParkingLot);
  const currentUser = useSelector((state: RootState) => state.app.user);
  
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date(Date.now() + 60 * 60 * 1000)); // 1時間後
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!selectedParkingLot || !currentUser) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>予約情報が見つかりません</Text>
      </View>
    );
  }

  // 料金計算
  const calculatePrice = () => {
    const durationMs = endTime.getTime() - startTime.getTime();
    const durationHours = durationMs / (1000 * 60 * 60);
    
    if (durationHours <= 24) {
      return Math.ceil(durationHours) * selectedParkingLot.pricePerHour;
    } else {
      const days = Math.ceil(durationHours / 24);
      return days * selectedParkingLot.pricePerDay;
    }
  };

  const totalPrice = calculatePrice();

  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      // 日付が変更されたら、開始時間と終了時間も更新
      const newStartTime = new Date(date);
      newStartTime.setHours(startTime.getHours(), startTime.getMinutes());
      const newEndTime = new Date(date);
      newEndTime.setHours(endTime.getHours(), endTime.getMinutes());
      setStartTime(newStartTime);
      setEndTime(newEndTime);
    }
  };

  const handleStartTimeChange = (event: any, time?: Date) => {
    setShowStartTimePicker(false);
    if (time) {
      setStartTime(time);
      // 開始時間が終了時間より後になったら、終了時間を調整
      if (time >= endTime) {
        const newEndTime = new Date(time);
        newEndTime.setHours(time.getHours() + 1);
        setEndTime(newEndTime);
      }
    }
  };

  const handleEndTimeChange = (event: any, time?: Date) => {
    setShowEndTimePicker(false);
    if (time && time > startTime) {
      setEndTime(time);
    } else if (time) {
      Alert.alert('エラー', '終了時間は開始時間より後に設定してください。');
    }
  };

  const handleBooking = async () => {
    if (endTime <= startTime) {
      Alert.alert('エラー', '終了時間は開始時間より後に設定してください。');
      return;
    }

    setLoading(true);

    // ダミー予約処理
    setTimeout(() => {
      const newBooking: Booking = {
        id: `booking-${Date.now()}`,
        parkingLotId: selectedParkingLot.id,
        userId: currentUser.id,
        startTime: startTime,
        endTime: endTime,
        totalPrice: totalPrice,
        status: 'confirmed',
        paymentStatus: 'paid',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      dispatch(addBooking(newBooking));
      setLoading(false);
      
      Alert.alert(
        '予約完了',
        '駐車場の予約が完了しました！',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('UserTabs'),
          },
        ]
      );
    }, 2000);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        {/* 駐車場情報 */}
        <Card style={styles.parkingCard}>
          <Text style={styles.parkingTitle}>{selectedParkingLot.name}</Text>
          <Text style={styles.parkingAddress}>{selectedParkingLot.address}</Text>
        </Card>

        {/* 日付選択 */}
        <Card style={styles.dateCard}>
          <Text style={styles.sectionTitle}>利用日</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={20} color="#007AFF" />
            <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        </Card>

        {/* 時間選択 */}
        <Card style={styles.timeCard}>
          <Text style={styles.sectionTitle}>利用時間</Text>
          
          <View style={styles.timeContainer}>
            <View style={styles.timeItem}>
              <Text style={styles.timeLabel}>開始時間</Text>
              <TouchableOpacity
                style={styles.timeButton}
                onPress={() => setShowStartTimePicker(true)}
              >
                <Ionicons name="time-outline" size={20} color="#007AFF" />
                <Text style={styles.timeText}>{formatTime(startTime)}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.timeSeparator}>
              <Ionicons name="arrow-forward" size={20} color="#666" />
            </View>

            <View style={styles.timeItem}>
              <Text style={styles.timeLabel}>終了時間</Text>
              <TouchableOpacity
                style={styles.timeButton}
                onPress={() => setShowEndTimePicker(true)}
              >
                <Ionicons name="time-outline" size={20} color="#007AFF" />
                <Text style={styles.timeText}>{formatTime(endTime)}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* 料金計算 */}
        <Card style={styles.priceCard}>
          <Text style={styles.sectionTitle}>料金</Text>
          
          <View style={styles.priceBreakdown}>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>時間料金</Text>
              <Text style={styles.priceValue}>¥{selectedParkingLot.pricePerHour}/時間</Text>
            </View>
            
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>利用時間</Text>
              <Text style={styles.priceValue}>
                {Math.ceil((endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60))}時間
              </Text>
            </View>
            
            <View style={styles.priceDivider} />
            
            <View style={styles.priceRow}>
              <Text style={styles.totalLabel}>合計</Text>
              <Text style={styles.totalValue}>¥{totalPrice.toLocaleString()}</Text>
            </View>
          </View>
        </Card>

        {/* 予約ボタン */}
        <View style={styles.bookingContainer}>
          <Button
            title="予約を確定する"
            onPress={handleBooking}
            loading={loading}
            style={styles.bookingButton}
          />
          <Text style={styles.bookingNote}>
            ※ 予約確定後、キャンセルはできません
          </Text>
        </View>
      </View>

      {/* 日付選択ピッカー */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={handleDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* 開始時間選択ピッカー */}
      {showStartTimePicker && (
        <DateTimePicker
          value={startTime}
          mode="time"
          display="default"
          onChange={handleStartTimeChange}
        />
      )}

      {/* 終了時間選択ピッカー */}
      {showEndTimePicker && (
        <DateTimePicker
          value={endTime}
          mode="time"
          display="default"
          onChange={handleEndTimeChange}
        />
      )}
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
  parkingCard: {
    marginBottom: 16,
  },
  parkingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  parkingAddress: {
    fontSize: 14,
    color: '#666',
  },
  dateCard: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  dateText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  timeCard: {
    marginBottom: 16,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeItem: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  timeText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  timeSeparator: {
    marginHorizontal: 16,
  },
  priceCard: {
    marginBottom: 16,
  },
  priceBreakdown: {
    gap: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 16,
    color: '#666',
  },
  priceValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  priceDivider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  bookingContainer: {
    marginTop: 20,
  },
  bookingButton: {
    marginBottom: 12,
  },
  bookingNote: {
    textAlign: 'center',
    fontSize: 12,
    color: '#666',
  },
});
