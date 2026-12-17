import mongoose from 'mongoose';

const serviceRequestSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    entrepreneur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Entrepreneur',
      required: true,
      index: true,
    },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    serviceTitle: { type: String, required: true, trim: true },
    agreedPrice: { type: Number, required: true, min: 0 },
    scheduledDate: { type: String, required: true, trim: true }, // YYYY-MM-DD
    timeSlot: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    city: { type: String, trim: true, default: '' },
    paymentMode: { type: String, enum: ['Pay on Service'], default: 'Pay on Service' },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'in_progress', 'completed', 'rejected', 'cancelled'],
      default: 'pending',
      index: true,
    },
    statusNote: { type: String, default: '' },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent double-booking of an entrepreneur on the same active date + slot under concurrent writes
serviceRequestSchema.index(
  { entrepreneur: 1, scheduledDate: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'accepted', 'in_progress'] },
    },
  }
);

export default mongoose.model('ServiceRequest', serviceRequestSchema);
