import { model, Schema } from 'mongoose';

export const USER_ROLES = ['user', 'admin'] as const;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    // select: false means queries don't return the hash unless we ask for it.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, required: true, default: 'user' },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      // Second safety net: a newly created document still holds the hash in memory.
      transform: (_doc, ret: { passwordHash?: string }) => {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

export const User = model('User', userSchema);
