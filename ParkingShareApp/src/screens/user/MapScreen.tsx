import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { setCurrentLocation, setParkingLots, setSelectedParkingLot } from '../../store/store';
import { RootState } from '../../store/store';
import { ParkingLot, Location as LocationType } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

const { width, height } = Dimensions.get('window');

// ダミーデータ
const dummyParkingLots: ParkingLot[] = [
  {
    id: '1',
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
  {
    id: '2',
    name: '原宿竹下通り駐車場',
    address: '東京都渋谷区神宮前1-2-3',
    latitude: 35.670249,
    longitude: 139.701636,
    pricePerHour: 400,
    pricePerDay: 2500,
    maxCapacity: 30,
    currentOccupancy: 25,
    images: ['https://via.placeholder.com/300x200'],
    description: '原宿竹下通り近くの駐車場です。',
    ownerId: 'owner2',
    businessHours: {
      monday: { open: '08:00', close: '22:00', isOpen: true },
      tuesday: { open: '08:00', close: '22:00', isOpen: true },
      wednesday: { open: '08:00', close: '22:00', isOpen: true },
      thursday: { open: '08:00', close: '22:00', isOpen: true },
      friday: { open: '08:00', close: '22:00', isOpen: true },
      saturday: { open: '08:00', close: '22:00', isOpen: true },
      sunday: { open: '08:00', close: '22:00', isOpen: true },
    },
    isAvailable: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '3',
    name: '表参道駐車場',
    address: '東京都渋谷区神宮前4-5-6',
    latitude: 35.665428,
    longitude: 139.708292,
    pricePerHour: 500,
    pricePerDay: 3000,
    maxCapacity: 20,
    currentOccupancy: 18,
    images: ['https://via.placeholder.com/300x200'],
    description: '表参道の高級駐車場です。',
    ownerId: 'owner3',
    businessHours: {
      monday: { open: '07:00', close: '23:00', isOpen: true },
      tuesday: { open: '07:00', close: '23:00', isOpen: true },
      wednesday: { open: '07:00', close: '23:00', isOpen: true },
      thursday: { open: '07:00', close: '23:00', isOpen: true },
      friday: { open: '07:00', close: '23:00', isOpen: true },
      saturday: { open: '07:00', close: '23:00', isOpen: true },
      sunday: { open: '07:00', close: '23:00', isOpen: true },
    },
    isAvailable: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export default function MapScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const currentLocation = useSelector((state: RootState) => state.app.currentLocation);
  const parkingLots = useSelector((state: RootState) => state.app.parkingLots);
  const [searchQuery, setSearchQuery] = useState('');
  const [region, setRegion] = useState({
    latitude: 35.658034,
    longitude: 139.701636,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    getCurrentLocation();
    dispatch(setParkingLots(dummyParkingLots));
  }, []);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('位置情報の許可が必要です', '設定から位置情報の許可を有効にしてください。');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const newLocation: LocationType = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      dispatch(setCurrentLocation(newLocation));
      
      setRegion({
        latitude: newLocation.latitude,
        longitude: newLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });

      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: newLocation.latitude,
          longitude: newLocation.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      }
    } catch (error) {
      console.error('位置情報の取得に失敗しました:', error);
      Alert.alert('エラー', '現在地の取得に失敗しました。');
    }
  };

  const handleMarkerPress = (parkingLot: ParkingLot) => {
    dispatch(setSelectedParkingLot(parkingLot));
  };

  const handleSearch = () => {
    // 検索機能の実装（将来的にGeocoding APIを使用）
    Alert.alert('検索機能', '検索機能は開発中です。');
  };

  const getMarkerColor = (parkingLot: ParkingLot) => {
    if (!parkingLot.isAvailable) return '#FF6B6B';
    const occupancyRate = parkingLot.currentOccupancy / parkingLot.maxCapacity;
    if (occupancyRate >= 0.8) return '#FFA500';
    return '#4CAF50';
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        region={region}
        onRegionChangeComplete={setRegion}
        showsUserLocation={true}
        showsMyLocationButton={false}
      >
        {parkingLots.map((parkingLot) => (
          <Marker
            key={parkingLot.id}
            coordinate={{
              latitude: parkingLot.latitude,
              longitude: parkingLot.longitude,
            }}
            onPress={() => handleMarkerPress(parkingLot)}
          >
            <View style={[styles.marker, { backgroundColor: getMarkerColor(parkingLot) }]}>
              <Text style={styles.markerText}>P</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      {/* 検索バー */}
      <View style={styles.searchContainer}>
        <Card style={styles.searchCard}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="目的地を検索..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            <TouchableOpacity onPress={handleSearch} style={styles.searchButton}>
              <Ionicons name="arrow-forward" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </Card>
      </View>

      {/* 現在地ボタン */}
      <TouchableOpacity style={styles.locationButton} onPress={getCurrentLocation}>
        <Ionicons name="locate" size={24} color="#007AFF" />
      </TouchableOpacity>

      {/* 駐車場詳細カード */}
      {parkingLots.length > 0 && (
        <View style={styles.detailContainer}>
          <Card style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <Text style={styles.detailTitle}>{parkingLots[0].name}</Text>
              <View style={[
                styles.availabilityBadge,
                { backgroundColor: getMarkerColor(parkingLots[0]) }
              ]}>
                <Text style={styles.availabilityText}>
                  {parkingLots[0].isAvailable ? '空きあり' : '満車'}
                </Text>
              </View>
            </View>
            
            <Text style={styles.detailAddress}>{parkingLots[0].address}</Text>
            
            <View style={styles.detailInfo}>
              <View style={styles.infoItem}>
                <Ionicons name="time-outline" size={16} color="#666" />
                <Text style={styles.infoText}>¥{parkingLots[0].pricePerHour}/時間</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="car-outline" size={16} color="#666" />
                <Text style={styles.infoText}>
                  {parkingLots[0].currentOccupancy}/{parkingLots[0].maxCapacity}台
                </Text>
              </View>
            </View>

            <Button
              title="詳細を見る"
              onPress={() => navigation.navigate('ParkingDetail')}
              style={styles.detailButton}
            />
          </Card>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  searchContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    right: 20,
  },
  searchCard: {
    padding: 0,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  searchButton: {
    padding: 8,
  },
  locationButton: {
    position: 'absolute',
    bottom: 200,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  detailContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
  },
  detailCard: {
    marginBottom: 20,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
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
  detailAddress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  detailInfo: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  infoText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 4,
  },
  detailButton: {
    marginTop: 8,
  },
  marker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  markerText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
