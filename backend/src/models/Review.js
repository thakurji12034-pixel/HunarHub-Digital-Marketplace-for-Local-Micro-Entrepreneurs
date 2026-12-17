import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    entrepreneur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Entrepreneur',
      required: true,
      index: true,
    },
    targetType: { type: String, enum: ['service', 'order'], required: true },
    serviceRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest' },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 800 },
  },
  { timestamps: true }
);

export default mongoose.model('Review', reviewSchema);
