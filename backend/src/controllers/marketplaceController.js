import Category from '../models/Category.js';
import Entrepreneur from '../models/Entrepreneur.js';
import Service from '../models/Service.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import ServiceRequest from '../models/ServiceRequest.js';
import User from '../models/User.js';

export async function getCategories(_req, res, next) {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
}

export async function browseEntrepreneurs(req, res, next) {
  try {
    const {
      category,
      q,
      city,
      skill,
      minPrice,
      maxPrice,
      sort = 'rating',
      page = 1,
      limit = 12,
    } = req.query;

    const blockedUsers = await User.find({ status: 'blocked' }).select('_id').lean();
    const blockedIds = blockedUsers.map((u) => u._id);

    const filter = {
      verificationStatus: 'approved',
      ...(blockedIds.length ? { user: { $nin: blockedIds } } : {}),
    };

    if (category && category !== 'all') {
      filter.categorySlug = String(category).toLowerCase();
    }
    if (city) {
      filter.$or = [
        { city: { $regex: String(city), $options: 'i' } },
        { location: { $regex: String(city), $options: 'i' } },
      ];
    }
    if (skill) {
      filter.skills = { $regex: String(skill), $options: 'i' };
    }
    if (minPrice || maxPrice) {
      filter.startingPrice = {};
      if (minPrice) filter.startingPrice.$gte = Number(minPrice);
      if (maxPrice) filter.startingPrice.$lte = Number(maxPrice);
    }
    if (q) {
      const regex = { $regex: String(q), $options: 'i' };
      const searchOr = [
        { businessName: regex },
        { categoryName: regex },
        { skills: regex },
        { city: regex },
        { location: regex },
        { bio: regex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
        delete filter.$or;
      } else {
        filter.$or = searchOr;
      }
    }

    const sortMap = {
      rating: { ratingAvg: -1, ratingCount: -1 },
      price_asc: { startingPrice: 1 },
      price_desc: { startingPrice: -1 },
      experience: { experienceYears: -1 },
    };
    const sortSpec = sortMap[sort] || sortMap.rating;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));

    const [items, total, cities] = await Promise.all([
      Entrepreneur.find(filter)
        .populate('user', 'name phone city status')
        .sort(sortSpec)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Entrepreneur.countDocuments(filter),
      Entrepreneur.distinct('city', { verificationStatus: 'approved' }),
    ]);

    res.json({
      success: true,
      entrepreneurs: items,
      cities: cities.sort(),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getEntrepreneurById(req, res, next) {
  try {
    const entrepreneur = await Entrepreneur.findById(req.params.id)
      .populate('user', 'name phone city')
      .lean();
    if (!entrepreneur) {
      return res.status(404).json({ success: false, message: 'Entrepreneur not found' });
    }
    if (entrepreneur.verificationStatus !== 'approved') {
      return res.status(404).json({ success: false, message: 'Entrepreneur profile is not public' });
    }

    const [services, products, reviews, activeBookings] = await Promise.all([
      Service.find({ entrepreneur: entrepreneur._id, isActive: true }).sort({ price: 1 }).lean(),
      Product.find({ entrepreneur: entrepreneur._id, isActive: true }).sort({ createdAt: -1 }).lean(),
      Review.find({ entrepreneur: entrepreneur._id })
        .populate('customer', 'name city')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      ServiceRequest.find({
        entrepreneur: entrepreneur._id,
        status: { $in: ['pending', 'accepted', 'in_progress'] },
      })
        .select('scheduledDate timeSlot')
        .lean(),
    ]);

    res.json({
      success: true,
      entrepreneur,
      services,
      products,
      reviews,
      bookedSlots: activeBookings,
    });
  } catch (err) {
    next(err);
  }
}

export async function browseProducts(req, res, next) {
  try {
    const {
      category,
      q,
      minPrice,
      maxPrice,
      inStock,
      sort = 'newest',
      page = 1,
      limit = 16,
    } = req.query;

    const approvedIds = await Entrepreneur.find({ verificationStatus: 'approved' }).distinct('_id');
    const filter = {
      isActive: true,
      entrepreneur: { $in: approvedIds },
    };

    if (category && category !== 'all') {
      filter.categorySlug = String(category).toLowerCase();
    }
    if (inStock === 'true') {
      filter.stock = { $gt: 0 };
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (q) {
      const regex = { $regex: String(q), $options: 'i' };
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
    };
    const sortSpec = sortMap[sort] || sortMap.newest;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(48, Math.max(1, Number(limit) || 16));

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('entrepreneur', 'businessName city categoryName ratingAvg verificationStatus')
        .sort(sortSpec)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProductById(req, res, next) {
  try {
    const product = await Product.findById(req.params.id)
      .populate('entrepreneur', 'businessName city location categoryName ratingAvg ratingCount verificationStatus')
      .lean();
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const related = await Product.find({
      entrepreneur: product.entrepreneur._id,
      _id: { $ne: product._id },
      isActive: true,
    })
      .limit(4)
      .lean();

    res.json({ success: true, product, related });
  } catch (err) {
    next(err);
  }
}
