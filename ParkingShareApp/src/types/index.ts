// ユーザー関連の型
export interface User {
  id: string;
  email: string;
  nickname: string;
  role: 'user' | 'owner';
  createdAt: Date;
}

// 駐車場関連の型
export interface ParkingLot {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  pricePerHour: number;
  pricePerDay: number;
  maxCapacity: number;
  currentOccupancy: number;
  images: string[];
  description: string;
  ownerId: string;
  businessHours: BusinessHours;
  isAvailable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface BusinessHours {
  monday: { open: string; close: string; isOpen: boolean };
  tuesday: { open: string; close: string; isOpen: boolean };
  wednesday: { open: string; close: string; isOpen: boolean };
  thursday: { open: string; close: string; isOpen: boolean };
  friday: { open: string; close: string; isOpen: boolean };
  saturday: { open: string; close: string; isOpen: boolean };
  sunday: { open: string; close: string; isOpen: boolean };
}

// 予約関連の型
export interface Booking {
  id: string;
  parkingLotId: string;
  userId: string;
  startTime: Date;
  endTime: Date;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  paymentStatus: 'pending' | 'paid' | 'refunded';
  createdAt: Date;
  updatedAt: Date;
}

// 位置情報の型
export interface Location {
  latitude: number;
  longitude: number;
}

// 検索フィルターの型
export interface SearchFilter {
  date: Date;
  startTime: string;
  endTime: string;
  maxPrice?: number;
  radius: number;
}

// アプリの状態の型
export interface AppState {
  user: User | null;
  currentLocation: Location | null;
  parkingLots: ParkingLot[];
  bookings: Booking[];
  selectedParkingLot: ParkingLot | null;
  searchFilter: SearchFilter;
  isLoading: boolean;
  error: string | null;
}
