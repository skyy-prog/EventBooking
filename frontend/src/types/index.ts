export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface Event {
  _id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  ticketPrice: number; // paise
  totalSeats: number;
  availableSeats: number;
  description: string;
  imageUrl: string;
  isFeatured: boolean;
}

export interface BookedSeatSnapshot {
  seatId: string;
  section: string;
  row: string;
  number: number;
  price: number;
}

export interface Booking {
  _id: string;
  event: Pick<
    Event,
    '_id' | 'name' | 'venue' | 'category' | 'startsAt' | 'imageUrl' | 'eventCode'
  >;
  tickets: number;
  ticketPriceAtBooking: number;
  totalPrice: number;
  seats?: BookedSeatSnapshot[];
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export type SeatSection = 'Front Row' | 'Premium' | 'Standard' | 'Balcony';
export type SeatStatus = 'available' | 'held' | 'booked';

export interface Seat {
  _id: string;
  section: SeatSection;
  row: string;
  number: number;
  price: number;
  status: SeatStatus;
  heldBy: string | null;
  isMine: boolean;
  holdExpiresAt: string | null;
  rowIndex: number;
  colIndex: number;
  x: number;
  y: number;
  z: number;
  rotationY: number;
}

export interface SectionLayoutConfig {
  name: SeatSection;
  tier: string;
  price: number;
  rows: number;
  baseRadius: number;
  rowSpacing: number;
  baseElevation: number;
  elevationStep: number;
  arcAngle: number;
}

export interface VenueLayoutConfig {
  stage: {
    width: number;
    depth: number;
    elevation: number;
    z: number;
  };
  sections: SectionLayoutConfig[];
  totalGeneratedSeats: number;
}

export interface EventSeatsResponse {
  event: Event;
  layout: VenueLayoutConfig;
  seats: Seat[];
}
