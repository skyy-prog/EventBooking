import { io, type Socket } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';
const SOCKET_ORIGIN = API_URL.replace(/\/api\/?$/, '');

let socket: Socket | null = null;

export function getSeatSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_ORIGIN, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
}
