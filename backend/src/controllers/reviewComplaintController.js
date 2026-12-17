import Review from '../models/Review.js';
import Entrepreneur from '../models/Entrepreneur.js';
import ServiceRequest from '../models/ServiceRequest.js';
import Order from '../models/Order.js';
import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import { pushNotification } from '../utils/notify.js';

export async function createReview(req, res, next) {
  try {
    const data = req.validated;
    const ent = await Entrepreneur.findById(data.entrepreneurId);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur not found' });

    if (data.targetType === 'service' && data.serviceRequestId) {
      const sr = await ServiceRequest.findOne({
        _id: data.serviceRequestId,
        customer: req.user._id,
        status: 'completed',
      });
      if (!sr) {
        return res.status(400).json({
          success: false,
          message: 'Only completed service requests can be reviewed',
        });
      }
      if (sr.reviewed) {
        return res.status(409).json({ success: false, message: 'Service already reviewed' });
      }
      sr.reviewed = true;
      await sr.save();
    }

    if (data.targetType === 'order' && data.orderId) {
      const ord = await Order.findOne({
        _id: data.orderId,
        customer: req.user._id,
        status: 'delivered',
      });
      if (!ord) {
        return res.status(400).json({
          success: false,
          message: 'Only delivered orders can be reviewed',
        });
      }
      ord.reviewed = true;
      await ord.save();
    }

    const review = await Review.create({
      customer: req.user._id,
      entrepreneur: ent._id,
      targetType: data.targetType,
      serviceRequest: data.serviceRequestId || undefined,
      order: data.orderId || undefined,
      rating: data.rating,
      comment: data.comment,
    });

    const stats = await Review.aggregate([
      { $match: { entrepreneur: ent._id } },
      { $group: { _id: '$entrepreneur', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats[0]) {
      ent.ratingAvg = Number(stats[0].avg.toFixed(1));
      ent.ratingCount = stats[0].count;
      await ent.save();
    }

    await pushNotification({
      userId: ent.user,
      title: `New ${data.rating}★ Review Received`,
      message: `${req.user.name} left a review: "${data.comment.slice(0, 60)}"`,
      type: 'review',
      link: '/entrepreneur',
    });

    res.status(201).json({ success: true, review, ratingAvg: ent.ratingAvg, ratingCount: ent.ratingCount });
  } catch (err) {
    next(err);
  }
}

export async function createComplaint(req, res, next) {
  try {
    const data = req.validated;
    const complaint = await Complaint.create({
      raisedBy: req.user._id,
      againstEntrepreneur: data.againstEntrepreneurId || undefined,
      relatedType: data.relatedType,
      relatedRef: data.relatedRef || '',
      subject: data.subject,
      description: data.description,
      status: 'open',
    });

    const admins = await User.find({ role: 'admin' }).select('_id').lean();
    await Promise.all(
      admins.map((adm) =>
        pushNotification({
          userId: adm._id,
          title: 'New Customer Dispute / Complaint',
          message: `${req.user.name}: ${data.subject}`,
          type: 'dispute',
          link: '/admin?tab=disputes',
        })
      )
    );

    res.status(201).json({ success: true, complaint });
  } catch (err) {
    next(err);
  }
}

export async function getMyComplaints(req, res, next) {
  try {
    const complaints = await Complaint.find({ raisedBy: req.user._id })
      .populate('againstEntrepreneur', 'businessName city')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, complaints });
  } catch (err) {
    next(err);
  }
}
