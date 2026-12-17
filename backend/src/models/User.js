import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true, default: '' },
    role: {
      type: String,
      enum: ['customer', 'entrepreneur', 'admin'],
      default: 'customer',
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'blocked'],
      default: 'active',
      index: true,
    },
    city: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    preferredLang: { type: String, enum: ['en', 'hi'], default: 'en' },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
