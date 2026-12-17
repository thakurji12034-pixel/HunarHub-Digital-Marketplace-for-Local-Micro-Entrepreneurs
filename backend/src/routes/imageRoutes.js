import { Router } from 'express';
import { uploadMiddleware, uploadImage, getImage } from '../controllers/imageController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.post('/upload', protect, uploadMiddleware.single('image'), uploadImage);
router.get('/:id', getImage);

export default router;
