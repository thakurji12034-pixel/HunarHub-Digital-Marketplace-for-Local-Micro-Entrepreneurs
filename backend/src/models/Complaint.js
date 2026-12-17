import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    againstEntrepreneur: { type: mongoose.Schema.Types.ObjectId, ref: 'Entrepreneur' },
    relatedType: {
      type: String,
      enum: ['order', 'service_request', 'platform'],
      default: 'platform',
    },
    relatedRef: { type: String, trim: true, default: '' },
    subject: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 1200 },
    status: {
      type: String,
      enum: ['open', 'in_review', 'resolved'],
      default: 'open',
      index: true,
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Complaint', complaintSchema);
