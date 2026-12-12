import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from './env';

let io: Server | null = null;

export type SeatSocketEvent = 'seat:held' | 'seat:released' | 'seat:booked';

export interface SeatUpdatePayload {
  eventId: string;
  seatIds: string[];
  status: 'available' | 'held' | 'booked';
  heldBy?: string | null;
  holdExpiresAt?: string | null;
  bookedBy?: string | null;
}

export function initSocket(server: HttpServer) {
  io = new Server(server, {
    cors: {
      origin: env.CLIENT_ORIGIN,
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    socket.on('join:event', (eventId: string) => {
      if (typeof eventId === 'string' && /^[a-f0-9]{24}$/i.test(eventId)) {
        socket.join(`event:${eventId}`);
      }
    });

    socket.on('leave:event', (eventId: string) => {
      if (typeof eventId === 'string') {
        socket.leave(`event:${eventId}`);
      }
    });
  });

  return io;
}

export function emitSeatEvent(
  eventId: string,
  eventName: SeatSocketEvent,
  payload: SeatUpdatePayload,
) {
  if (!io) return;
  io.to(`event:${eventId}`).emit(eventName, payload);
}
