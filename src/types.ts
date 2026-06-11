export type RideStatus = 'requested' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
export type UserRole = 'passenger' | 'driver';

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
  avatar_url: string | null;
}

export interface Driver {
  id: string;
  vehicle_info: string | null;
  is_online: boolean;
  avg_rating: number;
  total_rides: number;
}

export interface Ride {
  id: string;
  passenger_id: string;
  driver_id: string | null;
  pickup_location: string;
  destination: string;
  status: RideStatus;
  rating: number | null;
  created_at: string;
  passenger_count?: number;
  driver_name?: string | null;
  driver_vehicle_info?: string | null;
  driver_upi_id?: string | null;
  driver_qr_code?: string | null;
  payment_status?: 'pending' | 'paid';
  payment_method?: 'cash' | 'upi';
  report_reason?: string | null;
  reported_by_passenger?: boolean;
  driver_phone?: string | null;
}
