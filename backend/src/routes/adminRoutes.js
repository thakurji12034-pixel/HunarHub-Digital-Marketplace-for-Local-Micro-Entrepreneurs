import { Router } from 'express';
import {
  getAdminAnalytics,
  listEntrepreneursForAdmin,
  verifyEntrepreneur,
  listUsers,
  updateUserStatus,
  listCategoriesAdmin,
  createCategory,
  updateCategory,
  listAllOrdersAndRequests,
  listComplaintsAdmin,
  updateComplaintAdmin,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { categorySchema, adminComplaintUpdateSchema } from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('admin'));

router.get('/analytics', getAdminAnalytics);
router.get('/entrepreneurs', listEntrepreneursForAdmin);
router.patch('/entrepreneurs/:id/verify', verifyEntrepreneur);

router.get('/users', listUsers);
router.patch('/users/:id/status', updateUserStatus);

router.get('/categories', listCategoriesAdmin);
router.post('/categories', validateBody(categorySchema), createCategory);
router.put('/categories/:id', validateBody(categorySchema), updateCategory);

router.get('/activity', listAllOrdersAndRequests);
router.get('/complaints', listComplaintsAdmin);
router.patch('/complaints/:id', validateBody(adminComplaintUpdateSchema), updateComplaintAdmin);

export default router;
