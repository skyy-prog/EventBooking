import type { Booking, Event, EventSeatsResponse, PageMeta, User } from '../types';
import { api } from './api';

type Data<T> = { data: T };
type Session = { user: User; token: string };

export const authApi = {
  login: (body: { email: string; password: string }) =>
    api.post<Data<Session>>('/auth/login', body).then((r) => r.data.data),
  register: (body: { name: string; email: string; password: string }) =>
    api.post<Data<Session>>('/auth/register', body).then((r) => r.data.data),
};

export type EventInput = Omit<Event, '_id' | 'availableSeats' | 'totalSeats'> & {
  totalSeats?: number;
};

export const eventApi = {
  list: (params: Record<string, string | number | undefined>) =>
    api
      .get<Data<Event[]> & { meta: PageMeta }>('/events/search', { params })
      .then((r) => r.data),
  get: (id: string) => api.get<Data<Event>>(`/events/${id}`).then((r) => r.data.data),
  create: (body: EventInput) => api.post('/events', body),
  update: (id: string, body: Partial<EventInput>) => api.put(`/events/${id}`, body),
  remove: (id: string) => api.delete(`/events/${id}`),
  addSeats: (id: string, seats: number) => api.post(`/events/${id}/add-seats`, { seats }),
  book: (id: string, tickets: number) =>
    api.post<Data<Booking>>(`/events/${id}/book`, { tickets }).then((r) => r.data.data),
  seats: (id: string) =>
    api.get<Data<EventSeatsResponse>>(`/events/${id}/seats`).then((r) => r.data.data),
  holdSeats: (id: string, seatIds: string[]) =>
    api
      .post<Data<{ holdExpiresAt: string; seats: Array<{ _id: string }> }>>(
        `/events/${id}/seats/hold`,
        { seatIds },
      )
      .then((r) => r.data.data),
  releaseSeats: (id: string, seatIds: string[]) =>
    api
      .post<Data<{ releasedIds: string[] }>>(`/events/${id}/seats/release`, { seatIds })
      .then((r) => r.data.data),
};

export const bookingApi = {
  mine: () => api.get<Data<Booking[]>>('/bookings/me').then((r) => r.data.data),
  confirmSeats: (eventId: string, seatIds: string[]) =>
    api.post<Data<Booking>>('/bookings', { eventId, seatIds }).then((r) => r.data.data),
  cancel: (id: string) => api.post(`/bookings/${id}/cancel`),
};
