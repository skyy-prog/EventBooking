import type { Request, Response } from 'express';
import * as bookingService from '../services/booking.service';
import * as seatService from '../services/seat.service';

type IdRequest = Request<{ id: string }>;

export async function getSeats(req: IdRequest, res: Response) {
  const result = await seatService.getEventSeats(req.params.id, req.user?.id);
  res.json({ data: result });
}

export async function holdSeats(req: IdRequest, res: Response) {
  const result = await seatService.holdSeats(
    req.user!.id,
    req.params.id,
    req.body.seatIds,
  );
  res.json({ data: result });
}

export async function releaseSeats(req: IdRequest, res: Response) {
  const result = await seatService.releaseSeats(
    req.user!.id,
    req.params.id,
    req.body.seatIds,
  );
  res.json({ data: result });
}

export async function confirmSeatBooking(req: Request, res: Response) {
  const booking = await bookingService.confirmSeatBooking(
    req.user!.id,
    req.body.eventId,
    req.body.seatIds,
  );
  res.status(201).json({ data: booking });
}
