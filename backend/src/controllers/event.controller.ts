import type { Request, Response } from 'express';
import * as eventService from '../services/event.service';
import { eventQuerySchema } from '../validators/event.validators';

type IdRequest = Request<{ id: string }>;

// Used by both GET /events and GET /events/search.
export async function list(req: Request, res: Response) {
  const { events, meta } = await eventService.listEvents(
    eventQuerySchema.parse(req.query),
  );
  res.json({ data: events, meta });
}

export async function get(req: IdRequest, res: Response) {
  res.json({ data: await eventService.getEvent(req.params.id) });
}

export async function create(req: Request, res: Response) {
  res.status(201).json({ data: await eventService.createEvent(req.body) });
}

export async function update(req: IdRequest, res: Response) {
  res.json({ data: await eventService.updateEvent(req.params.id, req.body) });
}

export async function remove(req: IdRequest, res: Response) {
  await eventService.deleteEvent(req.params.id);
  res.status(204).end();
}

export async function addSeats(req: IdRequest, res: Response) {
  res.json({ data: await eventService.addSeats(req.params.id, req.body.seats) });
}
