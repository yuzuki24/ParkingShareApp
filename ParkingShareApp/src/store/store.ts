import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AppState, User, ParkingLot, Booking, Location, SearchFilter } from '../types';

// 初期状態
const initialState: AppState = {
  user: null,
  currentLocation: null,
  parkingLots: [],
  bookings: [],
  selectedParkingLot: null,
  searchFilter: {
    date: new Date(),
    startTime: '09:00',
    endTime: '18:00',
    radius: 5000,
  },
  isLoading: false,
  error: null,
};

// アプリスライス
const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload;
    },
    setCurrentLocation: (state, action: PayloadAction<Location>) => {
      state.currentLocation = action.payload;
    },
    setParkingLots: (state, action: PayloadAction<ParkingLot[]>) => {
      state.parkingLots = action.payload;
    },
    addParkingLot: (state, action: PayloadAction<ParkingLot>) => {
      state.parkingLots.push(action.payload);
    },
    updateParkingLot: (state, action: PayloadAction<ParkingLot>) => {
      const index = state.parkingLots.findIndex(p => p.id === action.payload.id);
      if (index !== -1) {
        state.parkingLots[index] = action.payload;
      }
    },
    removeParkingLot: (state, action: PayloadAction<string>) => {
      state.parkingLots = state.parkingLots.filter(p => p.id !== action.payload);
    },
    setBookings: (state, action: PayloadAction<Booking[]>) => {
      state.bookings = action.payload;
    },
    addBooking: (state, action: PayloadAction<Booking>) => {
      state.bookings.push(action.payload);
    },
    updateBooking: (state, action: PayloadAction<Booking>) => {
      const index = state.bookings.findIndex(b => b.id === action.payload.id);
      if (index !== -1) {
        state.bookings[index] = action.payload;
      }
    },
    setSelectedParkingLot: (state, action: PayloadAction<ParkingLot | null>) => {
      state.selectedParkingLot = action.payload;
    },
    setSearchFilter: (state, action: PayloadAction<Partial<SearchFilter>>) => {
      state.searchFilter = { ...state.searchFilter, ...action.payload };
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const {
  setUser,
  setCurrentLocation,
  setParkingLots,
  addParkingLot,
  updateParkingLot,
  removeParkingLot,
  setBookings,
  addBooking,
  updateBooking,
  setSelectedParkingLot,
  setSearchFilter,
  setLoading,
  setError,
} = appSlice.actions;

// ストアの設定
export const store = configureStore({
  reducer: {
    app: appSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
