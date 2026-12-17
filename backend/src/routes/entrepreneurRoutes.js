import { Router } from 'express';
import {
  getDashboard,
  upsertProfile,
  updateAvailability,
  getMyServices,
  createService,
  updateService,
  deleteService,
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/entrepreneurController.js';
import { getEntrepreneurRequests } from '../controllers/serviceRequestController.js';
import { getEntrepreneurOrders } from '../controllers/orderController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  entrepreneurProfileSchema,
  availabilitySchema,
  serviceSchema,
  productSchema,
} from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('entrepreneur'));

router.get('/dashboard', getDashboard);
router.put('/profile', validateBody(entrepreneurProfileSchema), upsertProfile);
router.put('/availability', validateBody(availabilitySchema), updateAvailability);

router.get('/services', getMyServices);
router.post('/services', validateBody(serviceSchema), createService);
router.put('/services/:id', validateBody(serviceSchema), updateService);
router.delete('/services/:id', deleteService);

router.get('/products', getMyProducts);
router.post('/products', validateBody(productSchema), createProduct);
router.put('/products/:id', validateBody(productSchema), updateProduct);
router.delete('/products/:id', deleteProduct);

router.get('/requests', getEntrepreneurRequests);
router.get('/orders', getEntrepreneurOrders);

export default router;
