import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Entrepreneur from '../models/Entrepreneur.js';
import Notification from '../models/Notification.js';
import { pushNotification } from '../utils/notify.js';

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    city: user.city,
    address: user.address,
    preferredLang: user.preferredLang,
  };
}

export async function register(req, res, next) {
  try {
    const data = req.validated;
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await User.create({
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash,
      phone: data.phone || '',
      role: data.role,
      city: data.city || data.location || '',
      address: data.address || '',
    });

    let entrepreneur = null;
    if (data.role === 'entrepreneur') {
      const cat =
        (data.categorySlug && (await Category.findOne({ slug: data.categorySlug.toLowerCase() }))) ||
        (await Category.findOne({ isActive: true }));

      if (cat) {
        entrepreneur = await Entrepreneur.create({
          user: user._id,
          businessName: data.businessName || `${data.name}'s Craft Studio`,
          category: cat._id,
          categorySlug: cat.slug,
          categoryName: cat.name,
          skills: data.skills?.length ? data.skills : [cat.name],
          experienceYears: data.experienceYears ?? 1,
          city: data.city || 'Delhi',
          location: data.location || data.city || 'Delhi',
          bio: data.bio || '',
          verificationStatus: 'pending',
        });
      }

      const admins = await User.find({ role: 'admin' }).select('_id').lean();
      await Promise.all(
        admins.map((adm) =>
          pushNotification({
            userId: adm._id,
            title: 'New Entrepreneur Verification Pending',
            message: `${user.name} (${entrepreneur?.businessName || 'New Artisan'}) registered and awaits approval.`,
            type: 'approval',
            link: '/admin?tab=approvals',
          })
        )
      );
    }

    const token = signToken(user);
    res.status(201).json({
      success: true,
      token,
      user: formatUser(user),
      entrepreneur,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.validated;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been blocked by an administrator.',
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const entrepreneur =
      user.role === 'entrepreneur' ? await Entrepreneur.findOne({ user: user._id }).lean() : null;

    const token = signToken(user);
    res.json({
      success: true,
      token,
      user: formatUser(user),
      entrepreneur,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const entrepreneur =
      req.user.role === 'entrepreneur'
        ? await Entrepreneur.findOne({ user: req.user._id }).lean()
        : null;
    res.json({ success: true, user: formatUser(req.user), entrepreneur });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const allowed = {};
    ['name', 'phone', 'city', 'address', 'preferredLang'].forEach((k) => {
      if (req.body[k] !== undefined) allowed[k] = req.body[k];
    });
    const user = await User.findByIdAndUpdate(req.user._id, allowed, { new: true }).select(
      '-passwordHash'
    );
    res.json({ success: true, user: formatUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function getNotifications(req, res, next) {
  try {
    const items = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();
    const unreadCount = items.filter((n) => !n.isRead).length;
    res.json({ success: true, notifications: items, unreadCount });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    res.json({ success: true, message: 'Notifications marked as read' });
  } catch (err) {
    next(err);
  }
}
