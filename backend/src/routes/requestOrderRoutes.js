import { Router } from 'express';
import {
  createServiceRequest,
  getMyServiceRequests,
  updateServiceRequestStatus,
} from '../controllers/serviceRequestController.js';
import { placeOrder, getMyOrders, updateOrderStatus } from '../controllers/orderController.js';
import {
  createReview,
  createComplaint,
  getMyComplaints,
} from '../controllers/reviewComplaintController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  serviceRequestCreateSchema,
  serviceRequestStatusSchema,
  orderCreateSchema,
  orderStatusSchema,
  reviewCreateSchema,
  complaintCreateSchema,
} from '../utils/validators.js';

const router = Router();

// Service requests
router.post('/requests', protect, requireRole('customer'), validateBody(serviceRequestCreateSchema), createServiceRequest);
router.get('/requests/mine', protect, requireRole('customer'), getMyServiceRequests);
router.patch('/requests/:id/status', protect, validateBody(serviceRequestStatusSchema), updateServiceRequestStatus);

// Orders
router.post('/orders', protect, requireRole('customer'), validateBody(orderCreateSchema), placeOrder);
router.get('/orders/mine', protect, requireRole('customer'), getMyOrders);
router.patch('/orders/:id/status', protect, validateBody(orderStatusSchema), updateOrderStatus);

// Reviews & Complaints
router.post('/reviews', protect, requireRole('customer'), validateBody(reviewCreateSchema), createReview);
router.post('/complaints', protect, validateBody(complaintCreateSchema), createComplaint);
router.get('/complaints/mine', protect, getMyComplaints);

export default router;
