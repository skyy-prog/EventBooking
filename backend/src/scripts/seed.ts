import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import { Event } from '../models/Event';
import { Seat } from '../models/Seat';
import { ensureSeatsForEvent } from '../services/seat.service';

// Fictional sample events. Dates are relative to today, so they stay upcoming.
// [code, name, venue, category, days from now, hour (UTC), price in ₹, seats, featured]
const samples = [
  [
    'MON-01',
    'Monsoon Sessions Live',
    'Riverside Amphitheatre, Pune',
    'concert',
    9,
    13,
    1499,
    800,
    true,
  ],
  [
    'DEV-02',
    'Build India Developer Summit',
    'Harbour Convention Centre, Mumbai',
    'conference',
    16,
    4,
    2999,
    450,
    true,
  ],
  [
    'CRK-03',
    'Coastal Cup T20 Final',
    'Marina Sports Park, Chennai',
    'sports',
    22,
    13,
    899,
    5000,
    true,
  ],
  [
    'PLY-04',
    'The Last Lantern',
    'Blackbox Studio Theatre, Bengaluru',
    'theatre',
    6,
    14,
    650,
    120,
    false,
  ],
  [
    'RAG-05',
    'Evening Ragas by the Lake',
    'Lakeview Open Grounds, Udaipur',
    'concert',
    34,
    12,
    1200,
    300,
    false,
  ],
  [
    'DSG-06',
    'Design Matters Conference',
    'The Foundry, Hyderabad',
    'conference',
    41,
    4,
    1999,
    220,
    false,
  ],
  [
    'MAR-07',
    'City Half Marathon',
    'Central Boulevard, Delhi',
    'sports',
    48,
    1,
    750,
    3000,
    false,
  ],
  [
    'CMD-08',
    'Two Chairs and a Table',
    'Little Courtyard Playhouse, Kolkata',
    'theatre',
    12,
    14,
    500,
    90,
    false,
  ],
  [
    'EDM-09',
    'Afterglow Electronic Night',
    'Dockyard Warehouse, Goa',
    'concert',
    27,
    15,
    2499,
    1500,
    true,
  ],
  [
    'KBD-10',
    'Kabaddi Super Weekend',
    'Indoor Stadium, Jaipur',
    'sports',
    15,
    11,
    399,
    2000,
    false,
  ],
  [
    'STU-11',
    'Founders and Funding Day',
    'Skyline Hub, Gurugram',
    'conference',
    55,
    5,
    0,
    150,
    false,
  ],
  [
    'MUS-12',
    'Letters from the Hills',
    'Cedar Hall, Shimla',
    'theatre',
    63,
    13,
    800,
    180,
    false,
  ],
] as const;

async function seed() {
  await connectDB(env.MONGO_URI);

  let addedEvents = 0;
  let generatedSeatEvents = 0;

  for (const [
    eventCode,
    name,
    venue,
    category,
    days,
    hour,
    rupees,
    seats,
    isFeatured,
  ] of samples) {
    const startsAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    startsAt.setUTCHours(hour, 30, 0, 0);

    // $setOnInsert: running the script again never resets seats already booked.
    const result = await Event.updateOne(
      { eventCode },
      {
        $setOnInsert: {
          eventCode,
          name,
          venue,
          category,
          startsAt,
          isFeatured,
          ticketPrice: rupees * 100,
          totalSeats: seats,
          availableSeats: seats,
          description: `${name} comes to ${venue}. Doors open 45 minutes before the start time. Bring a photo ID that matches the name on your account.`,
        },
      },
      { upsert: true },
    );
    addedEvents += result.upsertedCount;
  }

  const events = await Event.find().lean();
  for (const event of events) {
    const existingSeats = await Seat.countDocuments({ eventId: event._id });
    if (existingSeats === 0) {
      await ensureSeatsForEvent(event);
      generatedSeatEvents += 1;
    }
  }

  const totalSeatsCount = await Seat.countDocuments();
  console.log(
    `Added ${addedEvents} sample events; initialized seats for ${generatedSeatEvents} events (${totalSeatsCount} total seats in DB)`,
  );
  await disconnectDB();
}

seed().catch((error) => {
  console.error('Seeding failed:', error.message);
  process.exit(1);
});
