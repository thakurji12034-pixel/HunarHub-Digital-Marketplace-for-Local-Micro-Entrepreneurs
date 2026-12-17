import Entrepreneur from '../models/Entrepreneur.js';
import Service from '../models/Service.js';
import ServiceRequest from '../models/ServiceRequest.js';
import { pushNotification } from '../utils/notify.js';

export async function createServiceRequest(req, res, next) {
  try {
    const data = req.validated;
    const ent = await Entrepreneur.findById(data.entrepreneurId);
    if (!ent || ent.verificationStatus !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Approved entrepreneur not found for booking',
      });
    }
    if (ent.availability && !ent.availability.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'This artisan is currently not accepting new bookings',
      });
    }

    let serviceTitle = data.serviceTitle || 'Custom Local Service';
    let agreedPrice = ent.startingPrice || 199;
    let serviceRef = undefined;

    if (data.serviceId) {
      const svc = await Service.findOne({ _id: data.serviceId, entrepreneur: ent._id });
      if (!svc) {
        return res.status(404).json({ success: false, message: 'Selected service not found' });
      }
      serviceRef = svc._id;
      serviceTitle = svc.title;
      agreedPrice = svc.price;
    }

    const request = await ServiceRequest.create({
      customer: req.user._id,
      entrepreneur: ent._id,
      service: serviceRef,
      serviceTitle,
      agreedPrice,
      scheduledDate: data.scheduledDate,
      timeSlot: data.timeSlot,
      description: data.description,
      address: data.address,
      city: data.city || req.user.city || ent.city,
      status: 'pending',
    });

    await pushNotification({
      userId: ent.user,
      title: 'New Service Booking Request',
      message: `${req.user.name} requested "${serviceTitle}" for ${data.scheduledDate} (${data.timeSlot}).`,
      type: 'request',
      link: '/entrepreneur/requests',
    });

    res.status(201).json({ success: true, request });
  } catch (err) {
    next(err);
  }
}

export async function getMyServiceRequests(req, res, next) {
  try {
    const requests = await ServiceRequest.find({ customer: req.user._id })
      .populate({
        path: 'entrepreneur',
        select: 'businessName categoryName city location photoUrl user',
        populate: { path: 'user', select: 'phone name' },
      })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, requests });
  } catch (err) {
    next(err);
  }
}

export async function getEntrepreneurRequests(req, res, next) {
  try {
    const ent = await Entrepreneur.findOne({ user: req.user._id }).lean();
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });

    const requests = await ServiceRequest.find({ entrepreneur: ent._id })
      .populate('customer', 'name phone city address')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, requests });
  } catch (err) {
    next(err);
  }
}

export async function updateServiceRequestStatus(req, res, next) {
  try {
    const { status, statusNote } = req.validated;
    const reqDoc = await ServiceRequest.findById(req.params.id).populate('entrepreneur');
    if (!reqDoc) {
      return res.status(404).json({ success: false, message: 'Service request not found' });
    }

    const isCustomerOwner = String(reqDoc.customer) === String(req.user._id);
    const isEntrepreneurOwner =
      reqDoc.entrepreneur && String(reqDoc.entrepreneur.user) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isCustomerOwner && !isEntrepreneurOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized for this booking' });
    }

    if (req.user.role === 'customer') {
      if (status !== 'cancelled' || !['pending', 'accepted'].includes(reqDoc.status)) {
        return res.status(400).json({
          success: false,
          message: 'Customers can only cancel pending or accepted requests',
        });
      }
    }

    if (req.user.role === 'entrepreneur') {
      const allowedTransitions = {
        pending: ['accepted', 'rejected'],
        accepted: ['in_progress', 'completed', 'cancelled'],
        in_progress: ['completed'],
      };
      const validNext = allowedTransitions[reqDoc.status] || [];
      if (!validNext.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot transition request from ${reqDoc.status} to ${status}`,
        });
      }
    }

    const prevStatus = reqDoc.status;
    reqDoc.status = status;
    if (statusNote !== undefined) reqDoc.statusNote = statusNote;
    await reqDoc.save();

    if (status === 'completed' && prevStatus !== 'completed') {
      await Entrepreneur.findByIdAndUpdate(reqDoc.entrepreneur._id, {
        $inc: { completedJobsCount: 1, totalEarnings: reqDoc.agreedPrice || 0 },
      });
    }

    // Notify opposite party
    if (isEntrepreneurOwner || isAdmin) {
      await pushNotification({
        userId: reqDoc.customer,
        title: `Service Request ${status.replace('_', ' ')}`,
        message: `${reqDoc.entrepreneur.businessName} updated "${reqDoc.serviceTitle}" to ${status.replace('_', ' ')}.`,
        type: 'request',
        link: '/my-requests',
      });
    } else if (isCustomerOwner && status === 'cancelled') {
      await pushNotification({
        userId: reqDoc.entrepreneur.user,
        title: 'Booking Cancelled by Customer',
        message: `Customer cancelled "${reqDoc.serviceTitle}" scheduled on ${reqDoc.scheduledDate}.`,
        type: 'request',
        link: '/entrepreneur/requests',
      });
    }

    res.json({ success: true, request: reqDoc });
  } catch (err) {
    next(err);
  }
}
