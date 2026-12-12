import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller';
import * as eventController from '../controllers/event.controller';
import * as seatController from '../controllers/seat.controller';
import { authenticate, optionalAuthenticate } from '../middlewares/authenticate';
import { requireObjectId } from '../middlewares/requireObjectId';
import { requireRole } from '../middlewares/requireRole';
import { validateBody } from '../middlewares/validate';
import { bookingSchema } from '../validators/booking.validators';
import {
  addSeatsSchema,
  createEventSchema,
  updateEventSchema,
} from '../validators/event.validators';
import { seatSelectionSchema } from '../validators/seat.validators';

export const eventRouter = Router();
const adminOnly = [authenticate, requireRole('admin')];

eventRouter.param('id', requireObjectId);

eventRouter.get('/', eventController.list);
// Must be declared before "/:id", or "search" would be read as an id.
eventRouter.get('/search', eventController.list);
eventRouter.get('/:id', eventController.get);

// Seat-level endpoints
eventRouter.get('/:id/seats', optionalAuthenticate, seatController.getSeats);
eventRouter.post(
  '/:id/seats/hold',
  authenticate,
  validateBody(seatSelectionSchema),
  seatController.holdSeats,
);
eventRouter.post(
  '/:id/seats/release',
  authenticate,
  validateBody(seatSelectionSchema),
  seatController.releaseSeats,
);

eventRouter.post('/', adminOnly, validateBody(createEventSchema), eventController.create);
eventRouter.put(
  '/:id',
  adminOnly,
  validateBody(updateEventSchema),
  eventController.update,
);
eventRouter.delete('/:id', adminOnly, eventController.remove);
eventRouter.post(
  '/:id/add-seats',
  adminOnly,
  validateBody(addSeatsSchema),
  eventController.addSeats,
);
eventRouter.post(
  '/:id/book',
  authenticate,
  validateBody(bookingSchema),
  bookingController.book,
);
