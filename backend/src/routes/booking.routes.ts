import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller';
import * as seatController from '../controllers/seat.controller';
import { authenticate } from '../middlewares/authenticate';
import { requireObjectId } from '../middlewares/requireObjectId';
import { validateBody } from '../middlewares/validate';
import { createSeatBookingSchema } from '../validators/seat.validators';

export const bookingRouter = Router();

bookingRouter.param('id', requireObjectId);
bookingRouter.use(authenticate);

bookingRouter.get('/me', bookingController.listMine);
bookingRouter.post(
  '/',
  validateBody(createSeatBookingSchema),
  seatController.confirmSeatBooking,
);
bookingRouter.post('/:id/cancel', bookingController.cancel);
