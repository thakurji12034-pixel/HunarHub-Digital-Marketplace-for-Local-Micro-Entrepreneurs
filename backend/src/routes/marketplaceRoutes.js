import { Router } from 'express';
import {
  getCategories,
  browseEntrepreneurs,
  getEntrepreneurById,
  browseProducts,
  getProductById,
} from '../controllers/marketplaceController.js';

const router = Router();

router.get('/categories', getCategories);
router.get('/entrepreneurs', browseEntrepreneurs);
router.get('/entrepreneurs/:id', getEntrepreneurById);
router.get('/products', browseProducts);
router.get('/products/:id', getProductById);

export default router;
