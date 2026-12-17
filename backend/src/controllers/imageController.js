import multer from 'multer';
import Image from '../models/Image.js';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 512000 }, // strictly <= 500 KB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, WebP, GIF, or SVG images are allowed'));
    }
    cb(null, true);
  },
});

export async function uploadImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach an image file' });
    }
    const img = await Image.create({
      data: req.file.buffer,
      contentType: req.file.mimetype,
      size: req.file.size,
      originalName: req.file.originalname || 'upload',
      uploadedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      image: {
        id: img._id,
        url: `/api/images/${img._id}`,
        size: img.size,
        contentType: img.contentType,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getImage(req, res, next) {
  try {
    const img = await Image.findById(req.params.id).lean();
    if (!img) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }
    res.set('Content-Type', img.contentType);
    res.set('Cache-Control', 'public, max-age=604800');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    const buf = Buffer.isBuffer(img.data) ? img.data : Buffer.from(img.data.buffer || img.data);
    res.send(buf);
  } catch (err) {
    next(err);
  }
}
