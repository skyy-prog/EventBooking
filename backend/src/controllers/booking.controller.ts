import type { Request, Response } from 'express';
import * as bookingService from '../services/booking.service';

// authenticate runs first on these routes, so req.user is always set.
type IdRequest = Request<{ id: string }>;

export async function book(req: IdRequest, res: Response) {
  const booking = await bookingService.bookEvent(
    req.user!.id,
    req.params.id,
    req.body.tickets,
  );
  res.status(201).json({ data: booking });
}

export async function listMine(req: Request, res: Response) {
  res.json({ data: await bookingService.listMyBookings(req.user!.id) });
}

export async function cancel(req: IdRequest, res: Response) {
  res.json({ data: await bookingService.cancelBooking(req.user!.id, req.params.id) });
}
