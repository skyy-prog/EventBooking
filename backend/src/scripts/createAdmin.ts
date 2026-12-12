import bcrypt from 'bcrypt';
import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';
import { registerSchema } from '../validators/auth.validators';

// Usage: npm run create-admin -- "Name" email password
async function createAdmin() {
  const [name, email, password] = process.argv.slice(2);
  const input = registerSchema.parse({ name, email, password });

  await connectDB(env.MONGO_URI);

  const existing = await User.findOne({ email: input.email });
  if (existing) {
    existing.role = 'admin';
    await existing.save();
    console.log(`${input.email} is now an admin (password unchanged)`);
  } else {
    const passwordHash = await bcrypt.hash(input.password, 10);
    await User.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'admin',
    });
    console.log(`Admin ${input.email} created`);
  }

  await disconnectDB();
}

createAdmin().catch((error) => {
  console.error('Could not create admin:', error.message);
  process.exit(1);
});
