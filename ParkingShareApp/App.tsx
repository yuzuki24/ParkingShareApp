import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, TextInput, Alert, ScrollView, Image, Modal, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';

type Screen = 'auth' | 'roleSelection' | 'userMain' | 'ownerMain' | 'parkingSearch' | 'parkingDetail' | 'bookingHistory' | 'userProfile' | 'ownerDashboard' | 'ownerBooking' | 'ownerRevenue' | 'bookingScreen' | 'parkingRegistration' | 'addParking';

interface ParkingLot {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  hourlyRate: number;
  dailyRate: number;
  capacity: number;
  available: number;
  images: string[];
  businessHours: {
    open: string;
    close: string;
    days: string[];
  };
}

interface Booking {
  id: string;
  parkingLotId: string;
  parkingLotName: string;
  date: Date;
  startTime: string;
  endTime: string;
  duration: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('auth');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState<'user' | 'owner' | null>(null);
  
  // 位置情報とマップ関連
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const [region, setRegion] = useState({
    latitude: 35.6762,
    longitude: 139.6503,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });
  
  // 駐車場データ
  const [parkingLots, setParkingLots] = useState<ParkingLot[]>([
    {
      id: '1',
      name: '渋谷駅前駐車場',
      address: '東京都渋谷区渋谷1-1-1',
      latitude: 35.6580,
      longitude: 139.7016,
      hourlyRate: 300,
      dailyRate: 2000,
      capacity: 50,
      available: 35,
      images: ['https://via.placeholder.com/300x200'],
      businessHours: {
        open: '06:00',
        close: '24:00',
        days: ['月', '火', '水', '木', '金', '土', '日']
      }
    },
    {
      id: '2',
      name: '原宿竹下通り駐車場',
      address: '東京都渋谷区神宮前1-1-1',
      latitude: 35.6702,
      longitude: 139.7016,
      hourlyRate: 400,
      dailyRate: 2500,
      capacity: 30,
      available: 25,
      images: ['https://via.placeholder.com/300x200'],
      businessHours: {
        open: '08:00',
        close: '22:00',
        days: ['月', '火', '水', '木', '金', '土', '日']
      }
    },
    {
      id: '3',
      name: '表参道駐車場',
      address: '東京都渋谷区神宮前4-1-1',
      latitude: 35.6654,
      longitude: 139.7123,
      hourlyRate: 500,
      dailyRate: 3000,
      capacity: 40,
      available: 0,
      images: ['https://via.placeholder.com/300x200'],
      businessHours: {
        open: '07:00',
        close: '23:00',
        days: ['月', '火', '水', '木', '金', '土', '日']
      }
    }
  ]);
  
  // 予約データ
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedParkingLot, setSelectedParkingLot] = useState<ParkingLot | null>(null);
  
  // 予約画面の状態
  const [bookingDate, setBookingDate] = useState(new Date());
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('18:00');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  
  // 駐車場登録の状態
  const [parkingName, setParkingName] = useState('');
  const [parkingAddress, setParkingAddress] = useState('');
  const [parkingDescription, setParkingDescription] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [dailyRate, setDailyRate] = useState('');
  const [maxCapacity, setMaxCapacity] = useState('');
  const [parkingImages, setParkingImages] = useState<string[]>([]);
  const [businessHours, setBusinessHours] = useState({
    open: '08:00',
    close: '22:00',
    days: ['月', '火', '水', '木', '金', '土', '日']
  });

  const handleLogin = () => {
    if (email && password) {
      setCurrentScreen('roleSelection');
    } else {
      Alert.alert('エラー', 'メールアドレスとパスワードを入力してください');
    }
  };

  const handleGuestLogin = () => {
    setCurrentScreen('roleSelection');
  };

  const handleRoleSelection = (type: 'user' | 'owner') => {
    setUserType(type);
    setCurrentScreen(type === 'user' ? 'userMain' : 'ownerMain');
  };

  const handleLogout = () => {
    setCurrentScreen('auth');
    setEmail('');
    setPassword('');
    setUserType(null);
  };

  const handleBackToRoleSelection = () => {
    setCurrentScreen('roleSelection');
  };

  const handleBackToMain = () => {
    setCurrentScreen(userType === 'user' ? 'userMain' : 'ownerMain');
  };

  const handleNavigate = (screen: Screen) => {
    setCurrentScreen(screen);
  };

  // 位置情報の取得
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('位置情報の許可が必要です');
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setCurrentLocation(location);
      setRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    })();
  }, []);

  // 現在地に移動
  const moveToCurrentLocation = () => {
    if (currentLocation) {
      setRegion({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  };

  // 駐車場を選択
  const selectParkingLot = (parkingLot: ParkingLot) => {
    setSelectedParkingLot(parkingLot);
    setCurrentScreen('parkingDetail');
  };

  // 予約を作成
  const createBooking = () => {
    if (!selectedParkingLot) return;

    const startHour = parseInt(startTime.split(':')[0]);
    const startMinute = parseInt(startTime.split(':')[1]);
    const endHour = parseInt(endTime.split(':')[0]);
    const endMinute = parseInt(endTime.split(':')[1]);
    
    const duration = (endHour - startHour) + (endMinute - startMinute) / 60;
    const totalPrice = Math.ceil(duration) * selectedParkingLot.hourlyRate;

    const newBooking: Booking = {
      id: Date.now().toString(),
      parkingLotId: selectedParkingLot.id,
      parkingLotName: selectedParkingLot.name,
      date: bookingDate,
      startTime,
      endTime,
      duration,
      totalPrice,
      status: 'pending'
    };

    setBookings([...bookings, newBooking]);
    Alert.alert('予約完了', '予約が完了しました！');
    setCurrentScreen('bookingHistory');
  };

  // 画像を選択
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setParkingImages([...parkingImages, result.assets[0].uri]);
    }
  };

  // 駐車場を登録
  const registerParkingLot = () => {
    if (!parkingName || !parkingAddress || !hourlyRate || !dailyRate || !maxCapacity) {
      Alert.alert('エラー', 'すべての必須項目を入力してください');
      return;
    }

    const newParkingLot: ParkingLot = {
      id: Date.now().toString(),
      name: parkingName,
      address: parkingAddress,
      latitude: 35.6762,
      longitude: 139.6503,
      hourlyRate: parseInt(hourlyRate),
      dailyRate: parseInt(dailyRate),
      capacity: parseInt(maxCapacity),
      available: parseInt(maxCapacity),
      images: parkingImages,
      businessHours
    };

    setParkingLots([...parkingLots, newParkingLot]);
    Alert.alert('登録完了', '駐車場が登録されました！');
    setCurrentScreen('ownerDashboard');
  };

  // 予約ステータスを変更
  const changeBookingStatus = (bookingId: string, status: Booking['status']) => {
    setBookings(bookings.map(booking => 
      booking.id === bookingId ? { ...booking, status } : booking
    ));
  };

  // 認証画面
  if (currentScreen === 'auth') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.authContainer}>
          <Text style={styles.title}>ParkingShare App</Text>
          <Text style={styles.subtitle}>駐車場シェアサービス</Text>
          
          <View style={styles.formContainer}>
            <TextInput
              style={styles.input}
              placeholder="メールアドレス"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            
            <TextInput
              style={styles.input}
              placeholder="パスワード"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            
            <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
              <Text style={styles.loginButtonText}>ログイン</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.guestButton} onPress={handleGuestLogin}>
              <Text style={styles.guestButtonText}>ゲストとして利用</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ユーザータイプ選択画面
  if (currentScreen === 'roleSelection') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <ScrollView contentContainerStyle={styles.roleContainer}>
          <Text style={styles.title}>ユーザータイプを選択</Text>
          <Text style={styles.subtitle}>どのようにご利用されますか？</Text>
          
          <TouchableOpacity 
            style={styles.roleCard} 
            onPress={() => handleRoleSelection('user')}
          >
            <View style={styles.roleCardContent}>
              <Text style={styles.roleTitle}>駐車場を借りる</Text>
              <Text style={styles.roleDescription}>
                空いている駐車場を検索して予約できます
              </Text>
              <View style={styles.roleFeatures}>
                <Text style={styles.roleFeature}>• 地図で駐車場を検索</Text>
                <Text style={styles.roleFeature}>• 簡単予約・決済</Text>
                <Text style={styles.roleFeature}>• 予約履歴管理</Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.roleCard} 
            onPress={() => handleRoleSelection('owner')}
          >
            <View style={styles.roleCardContent}>
              <Text style={styles.roleTitle}>駐車場を貸す</Text>
              <Text style={styles.roleDescription}>
                空いている駐車場を登録して収益を得られます
              </Text>
              <View style={styles.roleFeatures}>
                <Text style={styles.roleFeature}>• 駐車場を簡単登録</Text>
                <Text style={styles.roleFeature}>• 予約管理・収益確認</Text>
                <Text style={styles.roleFeature}>• 料金設定の自由</Text>
              </View>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ユーザーメイン画面
  if (currentScreen === 'userMain') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.mainContainer}>
          <Text style={styles.title}>駐車場を借りる</Text>
          <Text style={styles.subtitle}>ユーザーメニュー</Text>
          
          <View style={styles.menuContainer}>
            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => handleNavigate('parkingSearch')}
            >
              <Text style={styles.menuButtonText}>🗺️ 駐車場を探す</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => handleNavigate('bookingHistory')}
            >
              <Text style={styles.menuButtonText}>📅 予約履歴</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => handleNavigate('userProfile')}
            >
              <Text style={styles.menuButtonText}>👤 マイページ</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToRoleSelection}>
              <Text style={styles.backButtonText}>ユーザータイプ変更</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Text style={styles.logoutButtonText}>ログアウト</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // オーナーメイン画面
  if (currentScreen === 'ownerMain') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.mainContainer}>
          <Text style={styles.title}>駐車場を貸す</Text>
          <Text style={styles.subtitle}>オーナーメニュー</Text>
          
          <View style={styles.menuContainer}>
            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => handleNavigate('ownerDashboard')}
            >
              <Text style={styles.menuButtonText}>🏢 駐車場管理</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => handleNavigate('ownerBooking')}
            >
              <Text style={styles.menuButtonText}>📊 予約管理</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => handleNavigate('ownerRevenue')}
            >
              <Text style={styles.menuButtonText}>💰 収益管理</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToRoleSelection}>
              <Text style={styles.backButtonText}>ユーザータイプ変更</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Text style={styles.logoutButtonText}>ログアウト</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

    // 駐車場検索画面
  if (currentScreen === 'parkingSearch') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToMain}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>駐車場検索</Text>
          </View>
          
          <View style={styles.mapContainer}>
            <MapView
              style={styles.map}
              region={region}
              onRegionChangeComplete={setRegion}
            >
              {parkingLots.map((parkingLot) => (
                <Marker
                  key={parkingLot.id}
                  coordinate={{
                    latitude: parkingLot.latitude,
                    longitude: parkingLot.longitude,
                  }}
                  title={parkingLot.name}
                  description={`¥${parkingLot.hourlyRate}/時間 • ${parkingLot.available}/${parkingLot.capacity}台`}
                  pinColor={parkingLot.available > 0 ? 'green' : 'red'}
                  onPress={() => selectParkingLot(parkingLot)}
                />
              ))}
            </MapView>
            
            <TouchableOpacity 
              style={styles.locationButton}
              onPress={moveToCurrentLocation}
            >
              <Text style={styles.locationButtonText}>📍</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="目的地を検索..."
            />
            <TouchableOpacity style={styles.searchButton}>
              <Text style={styles.searchButtonText}>検索</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.parkingListContainer}>
            <Text style={styles.screenSubtitle}>近くの駐車場</Text>
            
            {parkingLots.map((parkingLot) => (
              <TouchableOpacity 
                key={parkingLot.id}
                style={styles.parkingItem}
                onPress={() => selectParkingLot(parkingLot)}
              >
                <Text style={styles.parkingName}>{parkingLot.name}</Text>
                <Text style={styles.parkingInfo}>
                  ¥{parkingLot.hourlyRate}/時間 • {parkingLot.available > 0 ? '空きあり' : '満車'}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // 駐車場詳細画面
  if (currentScreen === 'parkingDetail' && selectedParkingLot) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => handleNavigate('parkingSearch')}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>駐車場詳細</Text>
          </View>
          
          <ScrollView style={styles.content}>
            <View style={styles.detailCard}>
              <Text style={styles.parkingName}>{selectedParkingLot.name}</Text>
              <Text style={styles.parkingAddress}>{selectedParkingLot.address}</Text>
              
              <View style={styles.priceContainer}>
                <Text style={styles.priceLabel}>料金</Text>
                <Text style={styles.priceValue}>
                  ¥{selectedParkingLot.hourlyRate}/時間 • ¥{selectedParkingLot.dailyRate}/日
                </Text>
              </View>
              
              <View style={styles.availabilityContainer}>
                <Text style={styles.availabilityLabel}>空き状況</Text>
                <Text style={styles.availabilityValue}>
                  {selectedParkingLot.available}/{selectedParkingLot.capacity}台 
                  ({selectedParkingLot.available > 0 ? '空きあり' : '満車'})
                </Text>
              </View>
              
              <View style={styles.businessHoursContainer}>
                <Text style={styles.businessHoursLabel}>営業時間</Text>
                <Text style={styles.businessHoursValue}>
                  {selectedParkingLot.businessHours.open} - {selectedParkingLot.businessHours.close}
                </Text>
                <Text style={styles.businessDaysValue}>
                  {selectedParkingLot.businessHours.days.join(' ')}
                </Text>
              </View>
              
              <TouchableOpacity 
                style={[styles.bookButton, selectedParkingLot.available === 0 && styles.bookButtonDisabled]}
                onPress={() => selectedParkingLot.available > 0 && setCurrentScreen('bookingScreen')}
                disabled={selectedParkingLot.available === 0}
              >
                <Text style={styles.bookButtonText}>
                  {selectedParkingLot.available > 0 ? '予約する' : '満車'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // 予約画面
  if (currentScreen === 'bookingScreen' && selectedParkingLot) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => handleNavigate('parkingDetail')}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>予約</Text>
          </View>
          
          <ScrollView style={styles.content}>
            <View style={styles.bookingCard}>
              <Text style={styles.bookingTitle}>{selectedParkingLot.name}</Text>
              
              <View style={styles.dateTimeContainer}>
                <Text style={styles.dateTimeLabel}>日付</Text>
                <TouchableOpacity 
                  style={styles.dateTimeButton}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={styles.dateTimeButtonText}>
                    {bookingDate.toLocaleDateString('ja-JP')}
                  </Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.timeContainer}>
                <View style={styles.timeInput}>
                  <Text style={styles.timeLabel}>開始時間</Text>
                  <TouchableOpacity 
                    style={styles.timeButton}
                    onPress={() => setShowStartTimePicker(true)}
                  >
                    <Text style={styles.timeButtonText}>{startTime}</Text>
                  </TouchableOpacity>
                </View>
                
                <View style={styles.timeInput}>
                  <Text style={styles.timeLabel}>終了時間</Text>
                  <TouchableOpacity 
                    style={styles.timeButton}
                    onPress={() => setShowEndTimePicker(true)}
                  >
                    <Text style={styles.timeButtonText}>{endTime}</Text>
                  </TouchableOpacity>
                </View>
              </View>
              
              <View style={styles.priceSummary}>
                <Text style={styles.priceSummaryLabel}>料金計算</Text>
                <Text style={styles.priceSummaryText}>
                  利用時間: {Math.ceil((parseInt(endTime.split(':')[0]) - parseInt(startTime.split(':')[0])) + (parseInt(endTime.split(':')[1]) - parseInt(startTime.split(':')[1])) / 60)}時間
                </Text>
                <Text style={styles.priceSummaryTotal}>
                  合計: ¥{Math.ceil((parseInt(endTime.split(':')[0]) - parseInt(startTime.split(':')[0])) + (parseInt(endTime.split(':')[1]) - parseInt(startTime.split(':')[1])) / 60) * selectedParkingLot.hourlyRate}
                </Text>
              </View>
              
              <TouchableOpacity style={styles.confirmButton} onPress={createBooking}>
                <Text style={styles.confirmButtonText}>予約を確定する</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
          
          {showDatePicker && (
            <DateTimePicker
              value={bookingDate}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) setBookingDate(selectedDate);
              }}
              minimumDate={new Date()}
            />
          )}
          
          {showStartTimePicker && (
            <DateTimePicker
              value={new Date(`2000-01-01T${startTime}:00`)}
              mode="time"
              display="default"
              onChange={(event, selectedDate) => {
                setShowStartTimePicker(false);
                if (selectedDate) {
                  const hours = selectedDate.getHours().toString().padStart(2, '0');
                  const minutes = selectedDate.getMinutes().toString().padStart(2, '0');
                  setStartTime(`${hours}:${minutes}`);
                }
              }}
            />
          )}
          
          {showEndTimePicker && (
            <DateTimePicker
              value={new Date(`2000-01-01T${endTime}:00`)}
              mode="time"
              display="default"
              onChange={(event, selectedDate) => {
                setShowEndTimePicker(false);
                if (selectedDate) {
                  const hours = selectedDate.getHours().toString().padStart(2, '0');
                  const minutes = selectedDate.getMinutes().toString().padStart(2, '0');
                  setEndTime(`${hours}:${minutes}`);
                }
              }}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  // 予約履歴画面
  if (currentScreen === 'bookingHistory') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToMain}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>予約履歴</Text>
          </View>
          
          <ScrollView style={styles.content}>
            <Text style={styles.screenSubtitle}>予約一覧</Text>
            
            {bookings.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>予約履歴がありません</Text>
                <Text style={styles.emptyStateSubtext}>駐車場を予約するとここに表示されます</Text>
              </View>
            ) : (
              <View style={styles.bookingList}>
                {bookings.map((booking) => (
                  <View key={booking.id} style={styles.bookingItem}>
                    <Text style={styles.bookingTitle}>{booking.parkingLotName}</Text>
                    <Text style={styles.bookingDate}>
                      {booking.date.toLocaleDateString('ja-JP')} {booking.startTime}-{booking.endTime}
                    </Text>
                    <Text style={styles.bookingPrice}>¥{booking.totalPrice.toLocaleString()}</Text>
                    <Text style={[
                      styles.bookingStatus,
                      booking.status === 'completed' && styles.statusCompleted,
                      booking.status === 'pending' && styles.statusPending,
                      booking.status === 'cancelled' && styles.statusCancelled
                    ]}>
                      {booking.status === 'completed' ? '完了' : 
                       booking.status === 'pending' ? '予約済み' : 
                       booking.status === 'cancelled' ? 'キャンセル' : '確認中'}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // ユーザープロフィール画面
  if (currentScreen === 'userProfile') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToMain}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>マイページ</Text>
          </View>
          
          <ScrollView style={styles.content}>
            <View style={styles.profileCard}>
              <Text style={styles.profileName}>ユーザー名</Text>
              <Text style={styles.profileEmail}>user@example.com</Text>
              
              <View style={styles.statsContainer}>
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
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>
                    ¥{bookings.reduce((sum, b) => sum + b.totalPrice, 0).toLocaleString()}
                  </Text>
                  <Text style={styles.statLabel}>総支払額</Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // オーナーダッシュボード画面
  if (currentScreen === 'ownerDashboard') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToMain}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>駐車場管理</Text>
          </View>
          
          <ScrollView style={styles.content}>
            <Text style={styles.screenSubtitle}>登録駐車場一覧</Text>
            
            <View style={styles.parkingList}>
              <TouchableOpacity style={styles.parkingItem}>
                <Text style={styles.parkingName}>渋谷駅前駐車場</Text>
                <Text style={styles.parkingInfo}>¥300/時間 • 35/50台</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.parkingItem}>
                <Text style={styles.parkingName}>原宿竹下通り駐車場</Text>
                <Text style={styles.parkingInfo}>¥400/時間 • 25/30台</Text>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => setCurrentScreen('parkingRegistration')}
            >
              <Text style={styles.addButtonText}>+ 新しい駐車場を登録</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // オーナー予約管理画面
  if (currentScreen === 'ownerBooking') {
    const ownerBookings = bookings.filter(booking => 
      parkingLots.some(parking => parking.id === booking.parkingLotId)
    );

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToMain}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>予約管理</Text>
          </View>
          
          <ScrollView style={styles.content}>
            <Text style={styles.screenSubtitle}>予約一覧</Text>
            
            {ownerBookings.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>予約がありません</Text>
                <Text style={styles.emptyStateSubtext}>新しい予約があるとここに表示されます</Text>
              </View>
            ) : (
              <View style={styles.bookingList}>
                {ownerBookings.map((booking) => (
                  <View key={booking.id} style={styles.ownerBookingItem}>
                    <Text style={styles.bookingTitle}>{booking.parkingLotName}</Text>
                    <Text style={styles.bookingDate}>
                      {booking.date.toLocaleDateString('ja-JP')} {booking.startTime}-{booking.endTime}
                    </Text>
                    <Text style={styles.bookingPrice}>¥{booking.totalPrice.toLocaleString()}</Text>
                    <Text style={[
                      styles.bookingStatus,
                      booking.status === 'completed' && styles.statusCompleted,
                      booking.status === 'pending' && styles.statusPending,
                      booking.status === 'cancelled' && styles.statusCancelled
                    ]}>
                      {booking.status === 'completed' ? '完了' : 
                       booking.status === 'pending' ? '予約済み' : 
                       booking.status === 'cancelled' ? 'キャンセル' : '確認中'}
                    </Text>
                    
                    {booking.status === 'pending' && (
                      <View style={styles.actionButtons}>
                        <TouchableOpacity 
                          style={styles.actionButton}
                          onPress={() => changeBookingStatus(booking.id, 'confirmed')}
                        >
                          <Text style={styles.actionButtonText}>承認</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={[styles.actionButton, styles.rejectButton]}
                          onPress={() => changeBookingStatus(booking.id, 'cancelled')}
                        >
                          <Text style={styles.actionButtonText}>拒否</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    
                    {booking.status === 'confirmed' && (
                      <TouchableOpacity 
                        style={styles.actionButton}
                        onPress={() => changeBookingStatus(booking.id, 'completed')}
                      >
                        <Text style={styles.actionButtonText}>完了</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // 駐車場登録画面
  if (currentScreen === 'parkingRegistration') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToMain}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>駐車場登録</Text>
          </View>
          
          <ScrollView style={styles.content}>
            <View style={styles.registrationCard}>
              <Text style={styles.registrationTitle}>駐車場情報を入力</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>駐車場名 *</Text>
                <TextInput
                  style={styles.registrationInput}
                  value={parkingName}
                  onChangeText={setParkingName}
                  placeholder="駐車場名を入力"
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>住所 *</Text>
                <TextInput
                  style={styles.registrationInput}
                  value={parkingAddress}
                  onChangeText={setParkingAddress}
                  placeholder="住所を入力"
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>説明</Text>
                <TextInput
                  style={[styles.registrationInput, styles.textArea]}
                  value={parkingDescription}
                  onChangeText={setParkingDescription}
                  placeholder="駐車場の説明を入力"
                  multiline
                  numberOfLines={3}
                />
              </View>
              
              <View style={styles.priceGroup}>
                <View style={styles.priceInput}>
                  <Text style={styles.inputLabel}>時間料金 (円) *</Text>
                  <TextInput
                    style={styles.registrationInput}
                    value={hourlyRate}
                    onChangeText={setHourlyRate}
                    placeholder="300"
                    keyboardType="numeric"
                  />
                </View>
                
                <View style={styles.priceInput}>
                  <Text style={styles.inputLabel}>日額料金 (円) *</Text>
                  <TextInput
                    style={styles.registrationInput}
                    value={dailyRate}
                    onChangeText={setDailyRate}
                    placeholder="2000"
                    keyboardType="numeric"
                  />
                </View>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>最大収容台数 *</Text>
                <TextInput
                  style={styles.registrationInput}
                  value={maxCapacity}
                  onChangeText={setMaxCapacity}
                  placeholder="50"
                  keyboardType="numeric"
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>写真</Text>
                <TouchableOpacity style={styles.imagePickerButton} onPress={pickImage}>
                  <Text style={styles.imagePickerButtonText}>写真を選択</Text>
                </TouchableOpacity>
                {parkingImages.length > 0 && (
                  <ScrollView horizontal style={styles.imagePreview}>
                    {parkingImages.map((image, index) => (
                      <Image key={index} source={{ uri: image }} style={styles.previewImage} />
                    ))}
                  </ScrollView>
                )}
              </View>
              
              <TouchableOpacity style={styles.registerButton} onPress={registerParkingLot}>
                <Text style={styles.registerButtonText}>駐車場を登録</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // オーナー収益管理画面
  if (currentScreen === 'ownerRevenue') {
    const ownerBookings = bookings.filter(booking => 
      parkingLots.some(parking => parking.id === booking.parkingLotId)
    );
    
    const today = new Date();
    const todayBookings = ownerBookings.filter(booking => 
      booking.date.toDateString() === today.toDateString() && booking.status === 'completed'
    );
    const todayRevenue = todayBookings.reduce((sum, booking) => sum + booking.totalPrice, 0);
    
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const weekBookings = ownerBookings.filter(booking => 
      booking.date >= weekStart && booking.status === 'completed'
    );
    const weekRevenue = weekBookings.reduce((sum, booking) => sum + booking.totalPrice, 0);
    
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthBookings = ownerBookings.filter(booking => 
      booking.date >= monthStart && booking.status === 'completed'
    );
    const monthRevenue = monthBookings.reduce((sum, booking) => sum + booking.totalPrice, 0);

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.screenContainer}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackToMain}>
              <Text style={styles.backButtonText}>← 戻る</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>収益管理</Text>
          </View>
          
          <ScrollView style={styles.content}>
            <Text style={styles.screenSubtitle}>収益サマリー</Text>
            
            <View style={styles.revenueContainer}>
              <View style={styles.revenueItem}>
                <Text style={styles.revenueLabel}>今日の収益</Text>
                <Text style={styles.revenueValue}>¥{todayRevenue.toLocaleString()}</Text>
                <Text style={styles.revenueSubtext}>{todayBookings.length}件の予約</Text>
              </View>
              
              <View style={styles.revenueItem}>
                <Text style={styles.revenueLabel}>今週の収益</Text>
                <Text style={styles.revenueValue}>¥{weekRevenue.toLocaleString()}</Text>
                <Text style={styles.revenueSubtext}>{weekBookings.length}件の予約</Text>
              </View>
              
              <View style={styles.revenueItem}>
                <Text style={styles.revenueLabel}>今月の収益</Text>
                <Text style={styles.revenueValue}>¥{monthRevenue.toLocaleString()}</Text>
                <Text style={styles.revenueSubtext}>{monthBookings.length}件の予約</Text>
              </View>
            </View>
            
            <View style={styles.statsContainer}>
              <Text style={styles.statsTitle}>統計情報</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{parkingLots.length}</Text>
                  <Text style={styles.statLabel}>登録駐車場</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{ownerBookings.length}</Text>
                  <Text style={styles.statLabel}>総予約数</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>
                    {ownerBookings.filter(b => b.status === 'completed').length}
                  </Text>
                  <Text style={styles.statLabel}>完了予約</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>
                    {ownerBookings.filter(b => b.status === 'pending').length}
                  </Text>
                  <Text style={styles.statLabel}>保留中</Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  authContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  roleContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  mainContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  screenContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 20,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  screenSubtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  formContainer: {
    width: '100%',
    maxWidth: 300,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  loginButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  guestButton: {
    borderWidth: 1,
    borderColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  guestButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  roleCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    width: '100%',
    maxWidth: 350,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  roleCardContent: {
    alignItems: 'center',
  },
  roleTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  roleDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  roleFeatures: {
    width: '100%',
  },
  roleFeature: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  menuContainer: {
    width: '100%',
    maxWidth: 300,
    marginBottom: 30,
  },
  menuButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  menuButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonContainer: {
    width: '100%',
    maxWidth: 300,
  },
  backButton: {
    backgroundColor: '#FF9800',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  mapPlaceholder: {
    backgroundColor: '#e0e0e0',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    marginBottom: 20,
  },
  mapText: {
    fontSize: 24,
    marginBottom: 8,
  },
  mapSubtext: {
    fontSize: 14,
    color: '#666',
  },
  searchContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    marginRight: 12,
  },
  searchButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  parkingList: {
    marginBottom: 20,
  },
  parkingItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  parkingName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  parkingInfo: {
    fontSize: 14,
    color: '#666',
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  parkingAddress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  priceContainer: {
    marginBottom: 16,
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  availabilityContainer: {
    marginBottom: 20,
  },
  availabilityLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  availabilityValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  bookButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  bookingList: {
    marginBottom: 20,
  },
  bookingItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  bookingTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  bookingDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  bookingPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  bookingStatus: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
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
  addButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  revenueContainer: {
    marginBottom: 20,
  },
  revenueItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  revenueLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  revenueValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  mapContainer: {
    height: 300,
    marginBottom: 10,
  },
  map: {
    flex: 1,
  },
  locationButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#fff',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  locationButtonText: {
    fontSize: 20,
  },
  parkingListContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  businessHoursContainer: {
    marginBottom: 20,
  },
  businessHoursLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  businessHoursValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  businessDaysValue: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  bookButtonDisabled: {
    backgroundColor: '#ccc',
  },
  bookingCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  dateTimeContainer: {
    marginBottom: 20,
  },
  dateTimeLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  dateTimeButton: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
  },
  dateTimeButtonText: {
    fontSize: 16,
    color: '#333',
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  timeInput: {
    flex: 1,
    marginRight: 10,
  },
  timeLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  timeButton: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
  },
  timeButtonText: {
    fontSize: 16,
    color: '#333',
  },
  priceSummary: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
  },
  priceSummaryLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  priceSummaryText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  priceSummaryTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  confirmButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
  },
  statusCompleted: {
    color: '#4CAF50',
  },
  statusPending: {
    color: '#FF9800',
  },
  statusCancelled: {
    color: '#F44336',
  },
  registrationCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  registrationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  registrationInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  priceGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  priceInput: {
    flex: 1,
    marginRight: 10,
  },
  imagePickerButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  imagePickerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  imagePreview: {
    flexDirection: 'row',
    marginTop: 8,
  },
  previewImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 8,
  },
  registerButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  ownerBookingItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    flex: 1,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  rejectButton: {
    backgroundColor: '#F44336',
  },
  revenueSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    width: '48%',
    alignItems: 'center',
  },
});
