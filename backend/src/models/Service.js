import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    entrepreneur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Entrepreneur',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 800, default: '' },
    price: { type: Number, required: true, min: 1, index: true },
    estimatedDuration: { type: String, trim: true, default: '1-2 hours' },
    categorySlug: { type: String, trim: true, lowercase: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Service', serviceSchema);
