import Category from '../models/Category.js';
import Entrepreneur from '../models/Entrepreneur.js';
import Service from '../models/Service.js';
import Product from '../models/Product.js';
import ServiceRequest from '../models/ServiceRequest.js';
import Order from '../models/Order.js';

async function getOwnedEntrepreneur(userId) {
  return Entrepreneur.findOne({ user: userId });
}

export async function getDashboard(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) {
      return res.status(404).json({ success: false, message: 'Entrepreneur profile not initialized' });
    }

    const [servicesCount, productsCount, requests, orders] = await Promise.all([
      Service.countDocuments({ entrepreneur: ent._id, isActive: true }),
      Product.countDocuments({ entrepreneur: ent._id, isActive: true }),
      ServiceRequest.find({ entrepreneur: ent._id }).sort({ createdAt: -1 }).lean(),
      Order.find({ 'items.entrepreneur': ent._id }).sort({ createdAt: -1 }).lean(),
    ]);

    const requestCounts = {
      pending: requests.filter((r) => r.status === 'pending').length,
      active: requests.filter((r) => ['accepted', 'in_progress'].includes(r.status)).length,
      completed: requests.filter((r) => r.status === 'completed').length,
    };

    let productRevenue = 0;
    const monthlyMap = new Map();
    const recordMonth = (dateVal, serviceAmt, productAmt) => {
      const d = new Date(dateVal);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const cur = monthlyMap.get(key) || { month: key, services: 0, products: 0, total: 0 };
      cur.services += serviceAmt;
      cur.products += productAmt;
      cur.total = cur.services + cur.products;
      monthlyMap.set(key, cur);
    };

    for (const r of requests) {
      if (r.status === 'completed') {
        recordMonth(r.updatedAt || r.createdAt, r.agreedPrice || 0, 0);
      }
    }

    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      let myPart = 0;
      for (const item of o.items) {
        if (String(item.entrepreneur) === String(ent._id)) {
          myPart += item.price * item.quantity;
        }
      }
      if (o.status === 'delivered') {
        productRevenue += myPart;
      }
      recordMonth(o.createdAt, 0, myPart);
    }

    const serviceRevenue = requests
      .filter((r) => r.status === 'completed')
      .reduce((sum, r) => sum + (r.agreedPrice || 0), 0);

    const earningsTrend = Array.from(monthlyMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    );

    res.json({
      success: true,
      entrepreneur: ent,
      stats: {
        servicesCount,
        productsCount,
        requestCounts,
        ordersCount: orders.length,
        serviceRevenue,
        productRevenue,
        totalEarnings: serviceRevenue + productRevenue,
      },
      earningsTrend,
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertProfile(req, res, next) {
  try {
    const data = req.validated;
    const cat = await Category.findOne({ slug: data.categorySlug.toLowerCase() });
    if (!cat) {
      return res.status(400).json({ success: false, message: 'Invalid category selected' });
    }

    let ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) {
      ent = await Entrepreneur.create({
        user: req.user._id,
        businessName: data.businessName,
        category: cat._id,
        categorySlug: cat.slug,
        categoryName: cat.name,
        skills: data.skills,
        experienceYears: data.experienceYears,
        city: data.city,
        state: data.state || 'India',
        location: data.location,
        bio: data.bio || '',
        photoUrl: data.photoUrl || '',
        startingPrice: data.startingPrice || 199,
        verificationStatus: 'pending',
      });
    } else {
      ent.businessName = data.businessName;
      ent.category = cat._id;
      ent.categorySlug = cat.slug;
      ent.categoryName = cat.name;
      ent.skills = data.skills;
      ent.experienceYears = data.experienceYears;
      ent.city = data.city;
      ent.state = data.state || ent.state;
      ent.location = data.location;
      ent.bio = data.bio ?? ent.bio;
      if (data.photoUrl !== undefined) ent.photoUrl = data.photoUrl;
      if (data.startingPrice !== undefined) ent.startingPrice = data.startingPrice;
      await ent.save();
    }

    res.json({ success: true, entrepreneur: ent });
  } catch (err) {
    next(err);
  }
}

export async function updateAvailability(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });

    ent.availability = req.validated;
    await ent.save();
    res.json({ success: true, availability: ent.availability });
  } catch (err) {
    next(err);
  }
}

export async function getMyServices(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });
    const services = await Service.find({ entrepreneur: ent._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, services });
  } catch (err) {
    next(err);
  }
}

async function syncStartingPrice(entrepreneurId) {
  const minSvc = await Service.findOne({ entrepreneur: entrepreneurId, isActive: true })
    .sort({ price: 1 })
    .lean();
  if (minSvc) {
    await Entrepreneur.findByIdAndUpdate(entrepreneurId, { startingPrice: minSvc.price });
  }
}

export async function createService(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });

    const service = await Service.create({
      ...req.validated,
      entrepreneur: ent._id,
      categorySlug: ent.categorySlug,
    });
    await syncStartingPrice(ent._id);
    res.status(201).json({ success: true, service });
  } catch (err) {
    next(err);
  }
}

export async function updateService(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });

    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, entrepreneur: ent._id },
      req.validated,
      { new: true }
    );
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });
    await syncStartingPrice(ent._id);
    res.json({ success: true, service });
  } catch (err) {
    next(err);
  }
}

export async function deleteService(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });
    const deleted = await Service.findOneAndDelete({ _id: req.params.id, entrepreneur: ent._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Service not found' });
    await syncStartingPrice(ent._id);
    res.json({ success: true, message: 'Service deleted' });
  } catch (err) {
    next(err);
  }
}

export async function getMyProducts(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });
    const products = await Product.find({ entrepreneur: ent._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, products });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });
    const product = await Product.create({
      ...req.validated,
      entrepreneur: ent._id,
      categorySlug: ent.categorySlug,
    });
    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, entrepreneur: ent._id },
      req.validated,
      { new: true }
    );
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const ent = await getOwnedEntrepreneur(req.user._id);
    if (!ent) return res.status(404).json({ success: false, message: 'Entrepreneur profile not found' });
    const deleted = await Product.findOneAndDelete({ _id: req.params.id, entrepreneur: ent._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
}
