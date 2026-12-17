import mongoose from 'mongoose';

/**
 * Binary image storage inside MongoDB (<= 500 KB per image)
 * so Render's ephemeral disk never loses uploaded artisan/product photos.
 */
const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true, max: 512000 },
    originalName: { type: String, default: 'image' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Image', imageSchema);
