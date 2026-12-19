export type FuelStatus = 'AVAILABLE' | 'LIMITED' | 'OUT_OF_STOCK';

export type StationOperationalStatus = 'OPEN' | 'PAUSED' | 'CLOSED';

export type FuelType = 'BENZINE' | 'DIESEL';

export type VehicleType =
  | 'SEDAN'
  | 'BAJAJ'
  | 'MINIBUS'
  | 'SUV_PICKUP'
  | 'TRUCK'
  | 'MOTORCYCLE';

export type QueueTicketStatus =
  | 'WAITING'
  | 'CALLED'
  | 'CHECKED_IN'
  | 'REFUELING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type DriverStatus = 'ACTIVE' | 'DAILY_LOCKED' | 'SUSPENDED';

export type CoordinatorRole = 'STATION_COORDINATOR' | 'CITY_SUPERVISOR';

export type IssueCategory =
  | 'ROAD_BLOCKED'
  | 'PUMP_DOWN'
  | 'FUEL_EMPTY'
  | 'QUEUE_MISMATCH'
  | 'OTHER';

export interface Driver {
  id: string;
  userId?: string;
  fullName: string;
  phoneNumber: string;
  plateNumber: string;
  vehicleType?: VehicleType;
  dailyRefillCount: number;
  lastRefillDate: string | null;
  isDailyLocked: boolean;
  coordinatorOverrideActive?: boolean;
  lastRefillStationName?: string | null;
  lastRefillReceiptCode?: string | null;
  onboardingCompleted?: boolean;
  status: DriverStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Station {
  id: string;
  name: string;
  brand: string;
  brandCode?: string;
  area: string;
  landmark?: string;
  plusCode: string;
  latitude?: number;
  longitude?: number;
  twentyFourHours?: boolean;
  isOpen: boolean;
  stationStatus?: StationOperationalStatus;
  fuelStatus: FuelStatus;
  activeQueueCount: number;
  currentServingNumber: string | null;
  currentServingSeq?: number;
  nextTicketNumber?: number;
  estimatedWaitMinutes: number;
  maxQueueCapacity: number;
  minutesPerCar: number;
  coordinatorNote?: string | null;
  updatedAt: string;
}

export interface QueueTicket {
  id: string;
  ticketNumber: string;
  queueNumber?: number;
  driverId: string;
  userId?: string;
  driverName: string;
  plateNumber: string;
  phoneNumber: string;
  stationId: string;
  stationName?: string;
  stationArea?: string;
  fuelType?: FuelType;
  estimatedWaitMinutes?: number;
  currentServingNumber?: number;
  quotaDateEat?: string;
  status: QueueTicketStatus;
  arrivalWindow: string;
  createdAt: string;
  checkedInAt: string | null;
  completedAt: string | null;
  updatedAt?: string;
}

export interface RefillLog {
  id: string;
  driverId: string;
  userId?: string;
  plateNumber: string;
  driverName?: string;
  phoneNumber?: string;
  stationId: string;
  stationName: string;
  ticketNumber: string;
  receiptCode?: string;
  fuelType?: FuelType;
  litersEstimate?: number;
  refillDateEAT: string;
  verifiedByCoordinator: string;
  overrideReason?: string | null;
  isOverride?: boolean;
  timestamp: string;
}

export interface IssueReport {
  id: string;
  driverId: string;
  userId?: string;
  plateNumber: string;
  stationId: string;
  stationName: string;
  category: IssueCategory;
  notes: string;
  status: 'SUBMITTED' | 'SYNCED';
  createdAt: string;
}

export interface SyncEvent {
  id: string;
  type: string;
  actor?: 'DRIVER' | 'COORDINATOR';
  summary?: string;
  stationId: string;
  ticketId: string | null;
  driverId: string | null;
  payload: Record<string, unknown>;
  timestamp: string;
}

export interface CoordinatorProfile {
  uid: string;
  email: string;
  fullName: string;
  badgeOrPhone: string;
  role: CoordinatorRole;
  assignedStationId: string | null;
}
