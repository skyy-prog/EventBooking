import { create } from 'zustand';
import type { Event, Seat, VenueLayoutConfig } from '../types';

export type CameraPreset = 'reset' | 'frontRow' | 'centre' | 'balcony' | 'top';

export interface SeatSocketPatch {
  seatIds: string[];
  status: 'available' | 'held' | 'booked';
  heldBy?: string | null;
  holdExpiresAt?: string | null;
}

interface SeatStoreState {
  event: Event | null;
  layout: VenueLayoutConfig | null;
  seats: Seat[];
  seatIndexById: Record<string, number>;
  inspectedSeatId: string | null;
  selectedSeatIds: string[];
  holdExpiresAt: string | null;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  viewFromSeatMode: boolean;
  highlightFrontRowUntil: number;
  nearbyHighlightIds: string[];
  pulsingSeatUntil: Record<string, number>;

  setSeatData: (
    event: Event,
    layout: VenueLayoutConfig,
    seats: Seat[],
    currentUserId?: string,
  ) => void;
  setInspectedSeatId: (id: string | null) => void;
  setSelectedSeats: (seatIds: string[], holdExpiresAt: string | null) => void;
  applySocketUpdate: (patch: SeatSocketPatch, currentUserId?: string) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  setViewFromSeatMode: (enabled: boolean) => void;
  setNearbyHighlightIds: (ids: string[]) => void;
  resetStore: () => void;
}

export const useSeatStore = create<SeatStoreState>((set) => ({
  event: null,
  layout: null,
  seats: [],
  seatIndexById: {},
  inspectedSeatId: null,
  selectedSeatIds: [],
  holdExpiresAt: null,
  cameraPreset: 'reset',
  cameraTrigger: 0,
  viewFromSeatMode: false,
  highlightFrontRowUntil: 0,
  nearbyHighlightIds: [],
  pulsingSeatUntil: {},

  setSeatData: (event, layout, seats, currentUserId) => {
    const seatIndexById: Record<string, number> = {};
    const myHeldIds: string[] = [];
    let latestExpiry: string | null = null;

    seats.forEach((s, idx) => {
      seatIndexById[s._id] = idx;
      if (
        s.status === 'held' &&
        (s.isMine || (currentUserId && s.heldBy === currentUserId))
      ) {
        myHeldIds.push(s._id);
        if (s.holdExpiresAt && (!latestExpiry || s.holdExpiresAt > latestExpiry)) {
          latestExpiry = s.holdExpiresAt;
        }
      }
    });

    set({
      event,
      layout,
      seats,
      seatIndexById,
      selectedSeatIds: myHeldIds,
      holdExpiresAt: latestExpiry,
    });
  },

  setInspectedSeatId: (inspectedSeatId) => set({ inspectedSeatId }),

  setSelectedSeats: (selectedSeatIds, holdExpiresAt) =>
    set({ selectedSeatIds, holdExpiresAt }),

  applySocketUpdate: (patch, currentUserId) =>
    set((state) => {
      const idSet = new Set(patch.seatIds);
      const pulseUntil = Date.now() + 1800;
      const nextPulse = { ...state.pulsingSeatUntil };
      patch.seatIds.forEach((id) => {
        nextPulse[id] = pulseUntil;
      });

      const seats = state.seats.map((seat) => {
        if (!idSet.has(seat._id)) return seat;
        const isMine = Boolean(
          patch.status === 'held' && currentUserId && patch.heldBy === currentUserId,
        );
        return {
          ...seat,
          status: patch.status,
          heldBy: patch.heldBy ?? null,
          isMine,
          holdExpiresAt: patch.holdExpiresAt ?? null,
        };
      });

      const myHeldIds = seats
        .filter((s) => s.status === 'held' && s.isMine)
        .map((s) => s._id);
      const latestExpiry =
        seats
          .filter((s) => s.status === 'held' && s.isMine && s.holdExpiresAt)
          .map((s) => s.holdExpiresAt!)
          .sort()
          .pop() ?? null;

      return {
        seats,
        selectedSeatIds: myHeldIds,
        holdExpiresAt: latestExpiry,
        pulsingSeatUntil: nextPulse,
      };
    }),

  triggerCameraPreset: (preset) =>
    set((state) => ({
      cameraPreset: preset,
      cameraTrigger: state.cameraTrigger + 1,
      viewFromSeatMode: false,
      highlightFrontRowUntil:
        preset === 'frontRow' ? Date.now() + 2600 : state.highlightFrontRowUntil,
    })),

  setViewFromSeatMode: (viewFromSeatMode) => set({ viewFromSeatMode }),

  setNearbyHighlightIds: (nearbyHighlightIds) => set({ nearbyHighlightIds }),

  resetStore: () =>
    set({
      event: null,
      layout: null,
      seats: [],
      seatIndexById: {},
      inspectedSeatId: null,
      selectedSeatIds: [],
      holdExpiresAt: null,
      cameraPreset: 'reset',
      cameraTrigger: 0,
      viewFromSeatMode: false,
      highlightFrontRowUntil: 0,
      nearbyHighlightIds: [],
      pulsingSeatUntil: {},
    }),
}));
