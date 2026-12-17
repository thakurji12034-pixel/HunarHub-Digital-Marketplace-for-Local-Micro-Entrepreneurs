import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    entrepreneur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Entrepreneur',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 1200, default: '' },
    price: { type: Number, required: true, min: 1, index: true },
    stock: { type: Number, required: true, min: 0, default: 1 },
    categorySlug: { type: String, required: true, trim: true, lowercase: true, index: true },
    images: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text' });

export default mongoose.model('Product', productSchema);
