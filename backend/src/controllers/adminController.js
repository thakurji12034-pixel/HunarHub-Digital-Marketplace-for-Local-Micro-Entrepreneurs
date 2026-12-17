import User from '../models/User.js';
import Entrepreneur from '../models/Entrepreneur.js';
import Category from '../models/Category.js';
import ServiceRequest from '../models/ServiceRequest.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import Complaint from '../models/Complaint.js';
import Product from '../models/Product.js';
import { pushNotification } from '../utils/notify.js';

export async function getAdminAnalytics(_req, res, next) {
  try {
    const [
      totalEntrepreneurs,
      approvedEntrepreneurs,
      pendingApprovals,
      activeUsers,
      totalRequests,
      completedRequests,
      orders,
      ratingAgg,
      categoryBreakdown,
    ] = await Promise.all([
      Entrepreneur.countDocuments(),
      Entrepreneur.countDocuments({ verificationStatus: 'approved' }),
      Entrepreneur.countDocuments({ verificationStatus: 'pending' }),
      User.countDocuments({ status: 'active' }),
      ServiceRequest.countDocuments(),
      ServiceRequest.countDocuments({ status: 'completed' }),
      Order.find({ status: { $ne: 'cancelled' } }).lean(),
      Review.aggregate([{ $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }]),
      Entrepreneur.aggregate([
        { $match: { verificationStatus: 'approved' } },
        {
          $group: {
            _id: '$categoryName',
            entrepreneurs: { $sum: 1 },
            earnings: { $sum: '$totalEarnings' },
          },
        },
        { $sort: { entrepreneurs: -1 } },
      ]),
    ]);

    const productSalesVolume = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const totalServiceEarnings = await Entrepreneur.aggregate([
      { $group: { _id: null, sum: { $sum: '$totalEarnings' } } },
    ]);
    const totalEntEarnings = totalServiceEarnings[0]?.sum || 0;
    const avgEntrepreneurEarnings = approvedEntrepreneurs
      ? Math.round(totalEntEarnings / approvedEntrepreneurs)
      : 0;
    const serviceConversionRate = totalRequests
      ? Number(((completedRequests / totalRequests) * 100).toFixed(1))
      : 0;
    const customerSatisfaction = ratingAgg[0] ? Number(ratingAgg[0].avg.toFixed(2)) : 0;

    // Build monthly activity trend across Orders & ServiceRequests
    const allRequests = await ServiceRequest.find().select('createdAt agreedPrice status').lean();
    const monthlyMap = new Map();
    for (const o of orders) {
      const d = new Date(o.createdAt);
      const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const row = monthlyMap.get(m) || { month: m, orders: 0, requests: 0, gmv: 0 };
      row.orders += 1;
      row.gmv += o.totalAmount || 0;
      monthlyMap.set(m, row);
    }
    for (const r of allRequests) {
      const d = new Date(r.createdAt);
      const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const row = monthlyMap.get(m) || { month: m, orders: 0, requests: 0, gmv: 0 };
      row.requests += 1;
      if (r.status === 'completed') row.gmv += r.agreedPrice || 0;
      monthlyMap.set(m, row);
    }
    const monthlyTrend = Array.from(monthlyMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    );

    res.json({
      success: true,
      kpis: {
        registeredEntrepreneurs: totalEntrepreneurs,
        approvedEntrepreneurs,
        pendingApprovals,
        activeUsers,
        serviceConversionRate,
        totalRequests,
        completedRequests,
        productSalesVolume,
        totalOrders: orders.length,
        avgEntrepreneurEarnings,
        customerSatisfaction,
        totalReviews: ratingAgg[0]?.count || 0,
      },
      categoryBreakdown: categoryBreakdown.map((c) => ({
        category: c._id,
        entrepreneurs: c.entrepreneurs,
        earnings: c.earnings,
      })),
      monthlyTrend,
    });
  } catch (err) {
    next(err);
  }
}

export async function listEntrepreneursForAdmin(req, res, next) {
  try {
    const { status } = req.query;
    const filter = status && status !== 'all' ? { verificationStatus: status } : {};
    const list = await Entrepreneur.find(filter)
      .populate('user', 'name email phone status city')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, entrepreneurs: list });
  } catch (err) {
    next(err);
  }
}

export async function verifyEntrepreneur(req, res, next) {
  try {
    const { status, rejectionReason = '' } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid verification status' });
    }
    const ent = await Entrepreneur.findByIdAndUpdate(
      req.params.id,
      { verificationStatus: status, rejectionReason },
      { new: true }
    );
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur not found' });

    await pushNotification({
      userId: ent.user,
      title: `Profile Verification: ${status.toUpperCase()}`,
      message:
        status === 'approved'
          ? `Congratulations! "${ent.businessName}" is now live on HunarHub marketplace.`
          : `Your verification status was updated to ${status}. ${rejectionReason}`,
      type: 'approval',
      link: '/entrepreneur',
    });

    res.json({ success: true, entrepreneur: ent });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { role, status, q } = req.query;
    const filter = {};
    if (role && role !== 'all') filter.role = role;
    if (status && status !== 'all') filter.status = status;
    if (q) {
      const rx = { $regex: String(q), $options: 'i' };
      filter.$or = [{ name: rx }, { email: rx }, { city: rx }];
    }
    const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).lean();
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['active', 'blocked'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be active or blocked' });
    }
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Cannot block your own admin account' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true }).select(
      '-passwordHash'
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

export async function listCategoriesAdmin(_req, res, next) {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const data = req.validated;
    const slug = (data.slug || data.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const cat = await Category.create({ ...data, slug });
    res.status(201).json({ success: true, category: cat });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const cat = await Category.findByIdAndUpdate(req.params.id, req.validated, { new: true });
    if (!cat) return res.status(404).json({ success: false, message: 'Category not found' });
    res.json({ success: true, category: cat });
  } catch (err) {
    next(err);
  }
}

export async function listAllOrdersAndRequests(_req, res, next) {
  try {
    const [orders, requests, productsCount] = await Promise.all([
      Order.find()
        .populate('customer', 'name email city')
        .populate('items.entrepreneur', 'businessName')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      ServiceRequest.find()
        .populate('customer', 'name email city')
        .populate('entrepreneur', 'businessName city')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Product.countDocuments(),
    ]);
    res.json({ success: true, orders, requests, productsCount });
  } catch (err) {
    next(err);
  }
}

export async function listComplaintsAdmin(_req, res, next) {
  try {
    const complaints = await Complaint.find()
      .populate('raisedBy', 'name email role')
      .populate('againstEntrepreneur', 'businessName city')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, complaints });
  } catch (err) {
    next(err);
  }
}

export async function updateComplaintAdmin(req, res, next) {
  try {
    const { status, adminNotes } = req.validated;
    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status, adminNotes },
      { new: true }
    );
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

    await pushNotification({
      userId: complaint.raisedBy,
      title: `Dispute Update: ${status.replace('_', ' ')}`,
      message: `Your complaint "${complaint.subject}" is now ${status.replace('_', ' ')}.`,
      type: 'dispute',
      link: '/complaints',
    });

    res.json({ success: true, complaint });
  } catch (err) {
    next(err);
  }
}
