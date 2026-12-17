import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().min(8, 'Valid phone number is required').max(16).optional().or(z.literal('')),
  role: z.enum(['customer', 'entrepreneur']).default('customer'),
  city: z.string().max(80).optional().default(''),
  address: z.string().max(250).optional().default(''),
  // Optional entrepreneur onboarding fields when registering as entrepreneur
  businessName: z.string().max(100).optional(),
  categorySlug: z.string().max(60).optional(),
  skills: z.array(z.string()).optional(),
  experienceYears: z.coerce.number().min(0).max(70).optional(),
  location: z.string().max(120).optional(),
  bio: z.string().max(1200).optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const entrepreneurProfileSchema = z.object({
  businessName: z.string().min(2).max(100),
  categorySlug: z.string().min(2).max(60),
  skills: z.array(z.string().min(1)).min(1, 'Add at least one skill'),
  experienceYears: z.coerce.number().min(0).max(70),
  city: z.string().min(2).max(80),
  state: z.string().max(80).optional().default('India'),
  location: z.string().min(2).max(140),
  bio: z.string().max(1200).optional().default(''),
  photoUrl: z.string().max(500).optional().default(''),
  startingPrice: z.coerce.number().min(1).max(500000).optional(),
});

export const availabilitySchema = z.object({
  days: z.array(z.string()).min(1, 'Select at least one working day'),
  slots: z.array(z.string()).min(1, 'Select at least one time slot'),
  isAvailable: z.boolean().default(true),
});

export const serviceSchema = z.object({
  title: z.string().min(3, 'Service title must be at least 3 characters').max(120),
  description: z.string().max(800).optional().default(''),
  price: z.coerce.number().min(10, 'Minimum service price is Rs 10').max(500000),
  estimatedDuration: z.string().max(60).optional().default('1-2 hours'),
  isActive: z.boolean().optional().default(true),
});

export const productSchema = z.object({
  name: z.string().min(2, 'Product name must be at least 2 characters').max(140),
  description: z.string().max(1200).optional().default(''),
  price: z.coerce.number().min(10, 'Minimum price is Rs 10').max(500000),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative').max(10000),
  images: z.array(z.string()).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

export const serviceRequestCreateSchema = z.object({
  entrepreneurId: z.string().min(10),
  serviceId: z.string().optional(),
  serviceTitle: z.string().min(2).max(140).optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  timeSlot: z.string().min(3, 'Select a time slot'),
  description: z.string().min(5, 'Describe your requirement (min 5 chars)').max(1000),
  address: z.string().min(5, 'Service address is required').max(300),
  city: z.string().max(80).optional().default(''),
});

export const serviceRequestStatusSchema = z.object({
  status: z.enum(['pending', 'accepted', 'in_progress', 'completed', 'rejected', 'cancelled']),
  statusNote: z.string().max(300).optional().default(''),
});

export const orderCreateSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(10),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1, 'Cart cannot be empty'),
  shippingAddress: z.string().min(5, 'Delivery address is required').max(300),
  city: z.string().min(2, 'City is required').max(80),
  phone: z.string().min(8, 'Contact phone is required').max(16),
});

export const orderStatusSchema = z.object({
  status: z.enum(['placed', 'confirmed', 'shipped', 'delivered', 'cancelled']),
});

export const reviewCreateSchema = z.object({
  entrepreneurId: z.string().min(10),
  targetType: z.enum(['service', 'order']),
  serviceRequestId: z.string().optional(),
  orderId: z.string().optional(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(3, 'Please write a short review').max(800),
});

export const complaintCreateSchema = z.object({
  againstEntrepreneurId: z.string().optional(),
  relatedType: z.enum(['order', 'service_request', 'platform']).default('platform'),
  relatedRef: z.string().max(120).optional().default(''),
  subject: z.string().min(4, 'Subject is required').max(140),
  description: z.string().min(10, 'Describe the issue in at least 10 characters').max(1200),
});

export const adminComplaintUpdateSchema = z.object({
  status: z.enum(['open', 'in_review', 'resolved']),
  adminNotes: z.string().max(600).optional().default(''),
});

export const categorySchema = z.object({
  name: z.string().min(2).max(60),
  nameHi: z.string().max(60).optional().default(''),
  slug: z.string().min(2).max(60).optional(),
  icon: z.string().max(40).optional().default('sparkles'),
  description: z.string().max(300).optional().default(''),
  suggestedSkills: z.array(z.string()).optional().default([]),
  isActive: z.boolean().optional().default(true),
});
