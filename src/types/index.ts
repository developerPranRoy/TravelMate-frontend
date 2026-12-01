export interface User {
  id: string;
  name: string;
  email: string;
  role: 'CUSTOMER' | 'AGENCY' | 'ADMIN';
  createdAt: string;
  agency?: Agency | null;
}

export interface Agency {
  id: string;
  agencyName: string;
  description?: string;
  contactNumber?: string;
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED';
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  slug: string;
  description: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  _count?: { packages: number };
  packages?: TourPackage[];
}

export interface TourPackage {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: string;
  durationDays: number;
  availableSeats: number;
  startDate: string;
  endDate: string;
  imageUrl?: string;
  status: 'DRAFT' | 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  agency: { id: string; agencyName: string };
  destination: { id: string; name: string; country: string; slug: string };
}

export interface Booking {
  id: string;
  bookingReference: string;
  customerId: string;
  packageId: string;
  travelerCount: number;
  unitPrice: string;
  totalPrice: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  createdAt: string;
  tourPackage: {
    id: string;
    title: string;
    startDate: string;
    endDate: string;
    imageUrl?: string;
    agency: { id: string; agencyName: string };
  };
  payment?: { id: string; amount: string; status: string };
}

// --- Places (OpenStreetMap) ---

export type PlaceType =
  | 'hotel'
  | 'motel'
  | 'resort'
  | 'guest_house'
  | 'hostel'
  | 'apartment'
  | 'chalet'
  | 'camp_site'
  | 'caravan_site'
  | 'attraction'
  | 'museum'
  | 'gallery'
  | 'viewpoint'
  | 'zoo'
  | 'theme_park';

export interface Place {
  id: string;
  destinationId: string;
  source: string;
  externalId: string;
  name: string;
  type: PlaceType;
  address: string | null;
  latitude: number;
  longitude: number;
  phone: string | null;
  website: string | null;
  stars: number | null;
  lastSyncedAt: string;
}

export interface PlaceSyncResult {
  destinationId: string;
  destinationName: string;
  fetched: number;
  saved: number;
  removed: number;
}

// --- Flights (Duffel) ---

export interface Airport {
  iataCode: string;
  name: string;
  city: string | null;
  country: string | null;
  type: string | null;
}

export interface FlightSegment {
  origin: string;
  originName: string;
  destination: string;
  destinationName: string;
  departingAt: string | null;
  arrivingAt: string | null;
  duration: string | null;
  flightNumber: string;
  airline: string;
  aircraft: string | null;
}

export interface FlightSlice {
  duration: string | null;
  segments: FlightSegment[];
}

export interface FlightOffer {
  id: string;
  totalAmount: number;
  currency: string;
  cabinClass: string | null;
  expiresAt: string | null;
  airline: { name: string; iataCode: string };
  slices: FlightSlice[];
}

export interface FlightOfferDetails extends FlightOffer {
  passengerIds: string[];
  identityDocumentsRequired: boolean;
  priceGuaranteeExpiresAt: string | null;
}

export interface FlightOrder {
  id: string;
  bookingReference: string;
  totalAmount: number;
  currency: string;
  airline: { name: string; iataCode: string };
  passengerCount: number;
  createdAt: string | null;
  liveMode: boolean;
  slices: FlightSlice[];
}

export interface FlightBooking {
  id: string;
  duffelOrderId: string;
  bookingReference: string;
  airlineName: string | null;
  origin: string;
  destination: string;
  departureAt: string;
  arrivingAt: string;
  passengerCount: number;
  totalAmount: string;
  currency: string;
  status: string;
  createdAt: string;
}

export interface PassengerDetails {
  title: 'mr' | 'ms' | 'mrs' | 'miss' | 'dr';
  givenName: string;
  familyName: string;
  bornOn: string;
  gender: 'm' | 'f';
  email: string;
  phoneNumber: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AuthResponse {
  user: User;
  token: string;
}
