import { useEffect } from 'react';
import { getSeatSocket } from '../services/socket';
import { useSeatStore, type SeatSocketPatch } from '../store/useSeatStore';

export function useSeatSocket(eventId: string, currentUserId?: string) {
  const applySocketUpdate = useSeatStore((s) => s.applySocketUpdate);

  useEffect(() => {
    if (!eventId) return;
    const socket = getSeatSocket();
    if (!socket.connected) socket.connect();

    const join = () => socket.emit('join:event', eventId);
    join();
    socket.on('connect', join);

    const onUpdate = (payload: SeatSocketPatch & { eventId: string }) => {
      if (payload.eventId !== eventId) return;
      applySocketUpdate(payload, currentUserId);
    };

    socket.on('seat:held', onUpdate);
    socket.on('seat:released', onUpdate);
    socket.on('seat:booked', onUpdate);

    return () => {
      socket.emit('leave:event', eventId);
      socket.off('connect', join);
      socket.off('seat:held', onUpdate);
      socket.off('seat:released', onUpdate);
      socket.off('seat:booked', onUpdate);
    };
  }, [eventId, currentUserId, applySocketUpdate]);
}
