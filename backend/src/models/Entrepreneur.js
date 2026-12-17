import mongoose from 'mongoose';

const entrepreneurSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    categorySlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    categoryName: { type: String, required: true, trim: true },
    skills: [{ type: String, trim: true }],
    experienceYears: { type: Number, min: 0, max: 70, default: 1 },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, trim: true, default: 'India' },
    location: { type: String, required: true, trim: true },
    bio: { type: String, trim: true, maxlength: 1200, default: '' },
    photoUrl: { type: String, default: '' },
    availability: {
      days: {
        type: [String],
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      },
      slots: {
        type: [String],
        default: ['09:00-12:00', '12:00-15:00', '15:00-18:00'],
      },
      isAvailable: { type: Boolean, default: true },
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5, index: true },
    ratingCount: { type: Number, default: 0, min: 0 },
    startingPrice: { type: Number, default: 199, min: 0, index: true },
    completedJobsCount: { type: Number, default: 0, min: 0 },
    totalEarnings: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

entrepreneurSchema.index({ businessName: 'text', skills: 'text', location: 'text', city: 'text', bio: 'text' });

export default mongoose.model('Entrepreneur', entrepreneurSchema);
