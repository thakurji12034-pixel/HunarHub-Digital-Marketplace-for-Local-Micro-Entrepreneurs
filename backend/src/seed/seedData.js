import 'dotenv/config';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Image from '../models/Image.js';
import Category from '../models/Category.js';
import Entrepreneur from '../models/Entrepreneur.js';
import Service from '../models/Service.js';
import Product from '../models/Product.js';
import ServiceRequest from '../models/ServiceRequest.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import Complaint from '../models/Complaint.js';
import Notification from '../models/Notification.js';
import { buildAvatarSvgBuffer, buildProductSvgBuffer } from './svgArt.js';

const CATEGORIES_DATA = [
  {
    name: 'Cobbler',
    nameHi: 'मोची / चर्मकार',
    slug: 'cobbler',
    icon: 'footprints',
    description: 'Handcrafted leather mojris, Kolhapuris, shoe sole stitching, and leather repair.',
    suggestedSkills: ['Shoe Repair', 'Leather Mojri Making', 'Bag Zip & Strap Repair', 'Polishing'],
  },
  {
    name: 'Potter (Kumhar)',
    nameHi: 'कुम्हार / मिट्टी कला',
    slug: 'potter-kumhar',
    icon: 'vase',
    description: 'Terracotta matkas, kulhads, ceramic planters, diyas, and clay cookware.',
    suggestedSkills: ['Wheel Throwing', 'Terracotta Cookware', 'Diya Crafting', 'Glazed Ceramics'],
  },
  {
    name: 'Tailor',
    nameHi: 'दर्जी / सिलाई',
    slug: 'tailor',
    icon: 'scissors',
    description: 'Custom kurta stitching, bridal blouse tailoring, saree fall/pico, and alterations.',
    suggestedSkills: ['Blouse Tailoring', 'Kurta & Sherwani', 'Alterations', 'Embroidery Finishing'],
  },
  {
    name: 'Artisan',
    nameHi: 'हस्तशिल्प कलाकार',
    slug: 'artisan',
    icon: 'palette',
    description: 'Madhubani paintings, wood carving, Moradabad brassware, and chikankari.',
    suggestedSkills: ['Madhubani Art', 'Wood Carving', 'Brass Engraving', 'Chikankari'],
  },
  {
    name: 'Small Vendor',
    nameHi: 'स्थानीय विक्रेता',
    slug: 'small-vendor',
    icon: 'store',
    description: 'Homemade pickles, bamboo craft, handwoven cotton bags, spices, and organic honey.',
    suggestedSkills: ['Homemade Pickles', 'Bamboo Weaving', 'Spice Blending', 'Handloom Bags'],
  },
];

const ENTREPRENEURS_SEED = [
  // Cobblers (4)
  {
    name: 'Suresh Jatav',
    email: 'suresh.cobbler@hunarhub.in',
    businessName: 'Agra Heritage Leather & Shoe Works',
    categorySlug: 'cobbler',
    city: 'Agra',
    state: 'Uttar Pradesh',
    location: 'Sadar Bazaar, Agra',
    experienceYears: 14,
    skills: ['Shoe Repair', 'Leather Mojri Making', 'Bag Strap Repair'],
    bio: 'Second-generation Agra leather craftsman specializing in hand-stitched jutti soles and orthopedic shoe repairs.',
    services: [
      { title: 'Full Sole Replacement & Stitching', price: 299, duration: '1 day' },
      { title: 'Leather Bag & Belt Restoration', price: 249, duration: '2 hours' },
    ],
    products: [
      { name: 'Handcrafted Tan Leather Mojri', price: 899, stock: 12 },
      { name: 'Pure Buff Leather Office Belt', price: 549, stock: 18 },
    ],
  },
  {
    name: 'Vithal Kamble',
    email: 'vithal.kolhapuri@hunarhub.in',
    businessName: 'Kamble Kolhapuri Chappal Kendra',
    categorySlug: 'cobbler',
    city: 'Kolhapur',
    state: 'Maharashtra',
    location: 'Chappal Line, Kolhapur',
    experienceYears: 19,
    skills: ['Kolhapuri Stitching', 'Shoe Repair', 'Vegetable Tanning'],
    bio: 'Crafting authentic hand-braided vegetable-tanned Kolhapuri chappals and durable footwear repairs.',
    services: [
      { title: 'Custom Fit Chappal Strap Adjustment', price: 149, duration: '1 hour' },
      { title: 'Formal Shoe Conditioning & Heel Fix', price: 199, duration: '2 hours' },
    ],
    products: [
      { name: 'Traditional Braided Kolhapuri Chappal', price: 1199, stock: 9 },
      { name: 'Nappa Leather Travel Pouch', price: 649, stock: 14 },
    ],
  },
  {
    name: 'Aslam Khan',
    email: 'aslam.kanpur@hunarhub.in',
    businessName: 'Kanpur Saddlery & Footwear Repair',
    categorySlug: 'cobbler',
    city: 'Kanpur',
    state: 'Uttar Pradesh',
    location: 'Meston Road, Kanpur',
    experienceYears: 11,
    skills: ['Zip & Luggage Repair', 'Boot Stitching', 'Leather Polishing'],
    bio: 'Doorstep shoe, backpack zipper, and leather jacket mending across central Kanpur.',
    services: [
      { title: 'School & Travel Bag Zip Replacement', price: 179, duration: '1 hour' },
      { title: 'Leather Boot Deep Polish & Resoling', price: 349, duration: '3 hours' },
    ],
    products: [
      { name: 'Hand-Stitched Leather Wallet', price: 499, stock: 22 },
      { name: 'Classic Brown Slip-On Sandals', price: 799, stock: 10 },
    ],
  },
  {
    name: 'Raju Verma',
    email: 'raju.delhi@hunarhub.in',
    businessName: 'Lajpat Nagar Express Shoe Care',
    categorySlug: 'cobbler',
    city: 'New Delhi',
    state: 'Delhi',
    location: 'Lajpat Nagar II, New Delhi',
    experienceYears: 9,
    skills: ['Sneaker Cleaning', 'Heel Tip Replacement', 'Bag Zip & Strap Repair'],
    bio: 'Quick doorstep sneaker regluing, stiletto heel tip fixes, and leather conditioning in South Delhi.',
    services: [
      { title: 'Sneaker Sole Reglue & Deep Clean', price: 249, duration: '2 hours' },
      { title: 'Stiletto & Heel Tip Repair Pair', price: 159, duration: '45 mins' },
    ],
    products: [
      { name: 'Natural Beeswax Shoe Care Cream', price: 229, stock: 30 },
      { name: 'Suede Leather Driving Loafers', price: 1349, stock: 7 },
    ],
  },

  // Potters / Kumhar (5 - including demo entrepreneur Ramesh)
  {
    name: 'Ramesh Prajapati',
    email: 'ramesh.kumhar@hunarhub.in',
    businessName: 'Khurja Clay & Terracotta Studio',
    categorySlug: 'potter-kumhar',
    city: 'Khurja',
    state: 'Uttar Pradesh',
    location: 'Pottery Colony, Khurja',
    experienceYears: 16,
    skills: ['Wheel Throwing', 'Terracotta Cookware', 'Glazed Ceramics'],
    bio: 'Third-generation Khurja kumhar crafting lead-free terracotta water matkas, clay handis, and glazed planters.',
    services: [
      { title: 'Custom Terracotta Planter Bulk Order', price: 599, duration: '2 days' },
      { title: 'Home Pottery Wheel Workshop (2 hrs)', price: 499, duration: '2 hours' },
    ],
    products: [
      { name: '5L Cooling Terracotta Water Matka', price: 449, stock: 16 },
      { name: 'Earthen Clay Cooking Handi with Lid', price: 379, stock: 20 },
      { name: 'Set of 12 Handcrafted Kulhad Cups', price: 249, stock: 35 },
    ],
  },
  {
    name: 'Bhanwar Lal Kumhar',
    email: 'bhanwar.molela@hunarhub.in',
    businessName: 'Molela Terracotta Relief Kala',
    categorySlug: 'potter-kumhar',
    city: 'Udaipur',
    state: 'Rajasthan',
    location: 'Molela Village, Udaipur',
    experienceYears: 24,
    skills: ['Terracotta Wall Plaques', 'Diya Crafting', 'Clay Sculpting'],
    bio: 'National merit awardee crafting traditional Molela terracotta wall reliefs and temple diyas.',
    services: [
      { title: 'Custom Wall Plaque Relief Commission', price: 1299, duration: '4 days' },
      { title: 'Festive Earthen Diya Decoration Setup', price: 399, duration: '3 hours' },
    ],
    products: [
      { name: 'Molela Terracotta Ganesha Wall Plaque', price: 1149, stock: 8 },
      { name: 'Set of 24 Carved Festive Clay Diyas', price: 299, stock: 40 },
    ],
  },
  {
    name: 'Shanti Devi Kumhar',
    email: 'shanti.jaipur@hunarhub.in',
    businessName: 'Jaipur Blue & Terracotta Pots',
    categorySlug: 'potter-kumhar',
    city: 'Jaipur',
    state: 'Rajasthan',
    location: 'Sanganer, Jaipur',
    experienceYears: 13,
    skills: ['Blue Pottery Glazing', 'Terracotta Cookware', 'Garden Planters'],
    bio: 'Women-led pottery workshop offering hand-painted ceramic mugs, tulip planters, and clay curd bowls.',
    services: [
      { title: 'Balcony Terracotta Garden Setup', price: 899, duration: '4 hours' },
      { title: 'Personalized Nameplate Ceramic Tile', price: 549, duration: '2 days' },
    ],
    products: [
      { name: 'Jaipur Hand-Painted Ceramic Tea Mugs (Set of 2)', price: 599, stock: 15 },
      { name: 'Terracotta Tulsi Vrindavan Planter', price: 479, stock: 12 },
    ],
  },
  {
    name: 'Kantilal Kumbhar',
    email: 'kantilal.bhuj@hunarhub.in',
    businessName: 'Kutch Painted Mud Pottery',
    categorySlug: 'potter-kumhar',
    city: 'Bhuj',
    state: 'Gujarat',
    location: 'Khavda Road, Bhuj',
    experienceYears: 18,
    skills: ['Wheel Throwing', 'Natural Pigment Painting', 'Terracotta Water Jugs'],
    bio: 'Artisan clay pots painted with natural white and red geru earth pigments from Kutch.',
    services: [
      { title: 'Custom Clay Tawa & Cookware Seasoning', price: 199, duration: '1 day' },
      { title: 'Traditional Lippan Clay Mirror Art Panel', price: 1499, duration: '3 days' },
    ],
    products: [
      { name: 'Geru Painted Earthen Water Surahi', price: 529, stock: 14 },
      { name: 'Natural Clay Roti Tawa', price: 259, stock: 25 },
    ],
  },
  {
    name: 'Tapan Pal',
    email: 'tapan.bankura@hunarhub.in',
    businessName: 'Bankura Panchmura Terracotta',
    categorySlug: 'potter-kumhar',
    city: 'Bankura',
    state: 'West Bengal',
    location: 'Panchmura, Bankura',
    experienceYears: 21,
    skills: ['Bankura Horse Sculpting', 'Wheel Throwing', 'Diya Crafting'],
    bio: 'Handcrafting iconic long-necked Bankura terracotta horses and earthen lanterns.',
    services: [
      { title: 'Custom Courtyard Terracotta Lamp Pair', price: 999, duration: '3 days' },
    ],
    products: [
      { name: 'Iconic Bankura Terracotta Horse Pair (12 in)', price: 949, stock: 11 },
      { name: 'Terracotta Hanging Garden Bell', price: 349, stock: 19 },
    ],
  },

  // Tailors (4)
  {
    name: 'Farida Begum',
    email: 'farida.tailor@hunarhub.in',
    businessName: 'Jaipur Boutique & Bridal Tailoring',
    categorySlug: 'tailor',
    city: 'Jaipur',
    state: 'Rajasthan',
    location: 'Johari Bazaar, Jaipur',
    experienceYears: 15,
    skills: ['Blouse Tailoring', 'Lehenga Alterations', 'Saree Fall & Pico'],
    bio: 'Precision bridal blouse fitting, gota-patti border work, and same-week ethnic wear alterations.',
    services: [
      { title: 'Designer Padded Blouse Stitching', price: 699, duration: '2 days' },
      { title: 'Express Saree Fall & Pico Finish', price: 149, duration: '3 hours' },
    ],
    products: [
      { name: 'Block-Print Cotton Reversible Jacket', price: 1299, stock: 10 },
      { name: 'Hand-Piped Leheriya Potli Bag', price: 399, stock: 22 },
    ],
  },
  {
    name: 'Mahendra Darji',
    email: 'mahendra.surat@hunarhub.in',
    businessName: 'Surat Bespoke Menswear Studio',
    categorySlug: 'tailor',
    city: 'Surat',
    state: 'Gujarat',
    location: 'Ring Road, Surat',
    experienceYears: 20,
    skills: ['Kurta & Sherwani', 'Formal Trousers Fit', 'Alterations'],
    bio: 'Master menswear tailor offering crisp cotton kurtas, Nehru jackets, and office trouser fittings.',
    services: [
      { title: 'Custom Cotton Kurta & Pajama Stitching', price: 799, duration: '2 days' },
      { title: 'Shirt & Trouser Size Alteration (Up to 3 pcs)', price: 299, duration: '4 hours' },
    ],
    products: [
      { name: 'Handloom Khadi Nehru Waistcoat', price: 1499, stock: 9 },
      { name: 'Pure Cotton White Festive Kurta', price: 899, stock: 16 },
    ],
  },
  {
    name: 'Sunita Sharma',
    email: 'sunita.ludhiana@hunarhub.in',
    businessName: 'Phulkari Thread & Stitch Studio',
    categorySlug: 'tailor',
    city: 'Ludhiana',
    state: 'Punjab',
    location: 'Model Town, Ludhiana',
    experienceYears: 12,
    skills: ['Salwar Suit Tailoring', 'Phulkari Finishing', 'Alterations'],
    bio: 'Custom Patiala salwar suits, woollen kurti alterations, and hand-embroidered dupattas.',
    services: [
      { title: 'Custom Salwar Kameez Tailoring', price: 599, duration: '2 days' },
      { title: 'Winter Coat & Kurti Fitting', price: 249, duration: '1 day' },
    ],
    products: [
      { name: 'Hand-Embroidered Phulkari Dupatta', price: 1399, stock: 8 },
      { name: 'Cotton Floral Printed Everyday Kurti', price: 699, stock: 17 },
    ],
  },
  {
    name: 'Irshad Ansari',
    email: 'irshad.varanasi@hunarhub.in',
    businessName: 'Banaras Heritage Silk Tailors',
    categorySlug: 'tailor',
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    location: 'Godowlia, Varanasi',
    experienceYears: 17,
    skills: ['Silk Blouse Stitching', 'Kurta & Sherwani', 'Zari Edging'],
    bio: 'Specialists in handling delicate Banarasi silk sarees, brocade blouses, and festive menswear.',
    services: [
      { title: 'Banarasi Silk Brocade Blouse Stitching', price: 849, duration: '2 days' },
      { title: 'Festive Silk Kurta Tailoring', price: 949, duration: '3 days' },
    ],
    products: [
      { name: 'Banarasi Brocade Clutch Wallet', price: 649, stock: 14 },
      { name: 'Handwoven Silk Pocket Square Set', price: 449, stock: 24 },
    ],
  },

  // Artisans (5)
  {
    name: 'Dulari Kumari',
    email: 'dulari.madhubani@hunarhub.in',
    businessName: 'Mithila Lok Chitra Kendra',
    categorySlug: 'artisan',
    city: 'Madhubani',
    state: 'Bihar',
    location: 'Ranti Village, Madhubani',
    experienceYears: 16,
    skills: ['Madhubani Art', 'Natural Dye Painting', 'Custom Wall Murals'],
    bio: 'Creating authentic Bharni and Kachni Madhubani artworks using natural turmeric, indigo, and rice paste.',
    services: [
      { title: 'Custom Family Portrait in Madhubani Style', price: 1599, duration: '4 days' },
      { title: 'Living Room Accent Wall Mural Painting', price: 2499, duration: '2 days' },
    ],
    products: [
      { name: 'Madhubani Tree of Life Framed Painting', price: 1299, stock: 10 },
      { name: 'Hand-Painted Madhubani Silk Stole', price: 999, stock: 13 },
    ],
  },
  {
    name: 'Naeem Ahmed',
    email: 'naeem.woodcraft@hunarhub.in',
    businessName: 'Saharanpur Sheesham Wood Carving',
    categorySlug: 'artisan',
    city: 'Saharanpur',
    state: 'Uttar Pradesh',
    location: 'Lakdi Bazaar, Saharanpur',
    experienceYears: 22,
    skills: ['Wood Carving', 'Jali Work', 'Wooden Decor Restoration'],
    bio: 'Fine hand-chiseled Sheesham wood jali screens, spice boxes, and carved home temple mandirs.',
    services: [
      { title: 'Antique Wooden Furniture Polishing & Repair', price: 799, duration: '1 day' },
      { title: 'Custom Carved Nameboard in Sheesham', price: 949, duration: '3 days' },
    ],
    products: [
      { name: 'Carved Sheesham Wood Spice Box (7 Compartments)', price: 849, stock: 15 },
      { name: 'Hand-Chiseled Wooden Tea Coaster Set', price: 399, stock: 25 },
    ],
  },
  {
    name: 'Harish Bhatnagar',
    email: 'harish.moradabad@hunarhub.in',
    businessName: 'Moradabad Pital Brass Craft',
    categorySlug: 'artisan',
    city: 'Moradabad',
    state: 'Uttar Pradesh',
    location: 'Peeli Kothi, Moradabad',
    experienceYears: 19,
    skills: ['Brass Engraving', 'Metal Polishing', 'Kalai Tinning'],
    bio: 'Traditional Moradabad brassware artisans offering kalai tinning for copper cookware and engraved brass decor.',
    services: [
      { title: 'Copper & Brass Cookware Kalai Tinning', price: 449, duration: '3 hours' },
      { title: 'Puja Brassware Buffing & Restoration', price: 349, duration: '2 hours' },
    ],
    products: [
      { name: 'Engraved Brass Akhand Puja Diya', price: 699, stock: 18 },
      { name: 'Hammered Pure Copper Water Bottle (1L)', price: 799, stock: 20 },
    ],
  },
  {
    name: 'Shabnam Bano',
    email: 'shabnam.lucknow@hunarhub.in',
    businessName: 'Awadh Chikankari Craft Guild',
    categorySlug: 'artisan',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    location: 'Chowk, Lucknow',
    experienceYears: 14,
    skills: ['Chikankari', 'Shadow Work Embroidery', 'Mukaish Craft'],
    bio: 'Collective of 8 women artisans crafting pure Lucknowi hand-embroidered chikankari kurtas and table linen.',
    services: [
      { title: 'Custom Hand Chikankari Saree Border Work', price: 1199, duration: '5 days' },
    ],
    products: [
      { name: 'Hand-Embroidered Cotton Chikankari Kurta', price: 1249, stock: 14 },
      { name: 'White Mulmul Chikankari Cushion Covers (Pair)', price: 649, stock: 20 },
    ],
  },
  {
    name: 'Bibhuti Maharana',
    email: 'bibhuti.puri@hunarhub.in',
    businessName: 'Raghurajpur Pattachitra Studio',
    categorySlug: 'artisan',
    city: 'Puri',
    state: 'Odisha',
    location: 'Raghurajpur Craft Village, Puri',
    experienceYears: 25,
    skills: ['Pattachitra Scroll Art', 'Palm Leaf Etching', 'Natural Mineral Colors'],
    bio: 'Traditional Odisha Pattachitra paintings on tussar silk and treated cotton cloth (patta).',
    services: [
      { title: 'Custom Palm-Leaf Etched Wedding Invite Art', price: 899, duration: '3 days' },
    ],
    products: [
      { name: 'Pattachitra Krishna Leela Scroll Painting', price: 1499, stock: 7 },
      { name: 'Hand-Painted Coconut Shell Hanging Planter', price: 349, stock: 21 },
    ],
  },

  // Small Vendors (3 approved + 1 pending)
  {
    name: 'Kavita Joshi',
    email: 'kavita.indore@hunarhub.in',
    businessName: 'Malwa Ghar-Bana Pickles & Spices',
    categorySlug: 'small-vendor',
    city: 'Indore',
    state: 'Madhya Pradesh',
    location: 'Sarafa Colony, Indore',
    experienceYears: 8,
    skills: ['Homemade Pickles', 'Spice Blending', 'Cold-Pressed Oils'],
    bio: 'Sun-dried Malwa mango achaar, hand-pounded garam masala, and millet papads prepared in small home batches.',
    services: [
      { title: 'Custom Festive Gift Hamper Packing (10 boxes)', price: 999, duration: '1 day' },
    ],
    products: [
      { name: 'Homemade Rajasthani Kairi Mango Achaar (500g)', price: 299, stock: 28 },
      { name: 'Stone-Ground Indore Garam Masala (250g)', price: 229, stock: 34 },
    ],
  },
  {
    name: 'Biren Das',
    email: 'biren.bamboo@hunarhub.in',
    businessName: 'Assam Eco Bamboo Craft Co.',
    categorySlug: 'small-vendor',
    city: 'Guwahati',
    state: 'Assam',
    location: 'Pan Bazaar, Guwahati',
    experienceYears: 12,
    skills: ['Bamboo Weaving', 'Cane Basketry', 'Eco Home Utility'],
    bio: 'Lightweight, termite-treated Assam bamboo storage baskets, lamp shades, and kitchen trays.',
    services: [
      { title: 'Custom Cafe Cane Lamp Shade Installation', price: 1099, duration: '1 day' },
    ],
    products: [
      { name: 'Handwoven Bamboo Fruit & Roti Basket', price: 429, stock: 22 },
      { name: 'Woven Cane Living Room Pendant Lamp', price: 899, stock: 12 },
    ],
  },
  {
    name: 'Lakshmi Nair',
    email: 'lakshmi.mysuru@hunarhub.in',
    businessName: 'Chamundi Handloom Totes & Soaps',
    categorySlug: 'small-vendor',
    city: 'Mysuru',
    state: 'Karnataka',
    location: 'Gokulam, Mysuru',
    experienceYears: 7,
    skills: ['Handloom Bags', 'Herbal Soap Crafting', 'Natural Dyeing'],
    bio: 'Zero-waste canvas shopping bags stitched from handloom offcuts paired with sandalwood herbal soaps.',
    services: [
      { title: 'Custom Printed Cloth Bags for Events (25 pcs)', price: 1499, duration: '3 days' },
    ],
    products: [
      { name: 'Heavy Cotton Handloom Market Tote Bag', price: 349, stock: 32 },
      { name: 'Mysuru Sandalwood & Vetiver Soap Bar (Pack of 3)', price: 329, stock: 26 },
    ],
  },
  // Pending entrepreneur (awaiting admin approval)
  {
    name: 'Meena Kumari',
    email: 'meena.pending@hunarhub.in',
    businessName: 'Meena Handloom & Bamboo Store',
    categorySlug: 'small-vendor',
    city: 'Patna',
    state: 'Bihar',
    location: 'Boring Road, Patna',
    experienceYears: 4,
    verificationStatus: 'pending',
    skills: ['Bamboo Weaving', 'Handloom Bags'],
    bio: 'Newly onboarded micro-entrepreneur crafting eco-friendly sikki grass coasters and tote bags.',
    services: [{ title: 'Custom Eco Gift Basket Weaving', price: 499, duration: '2 days' }],
    products: [{ name: 'Sikki Grass Handwoven Roti Box', price: 399, stock: 12 }],
  },
];

const CUSTOMERS_SEED = [
  { name: 'Ananya Verma', email: 'ananya@hunarhub.in', phone: '9876543210', city: 'New Delhi', address: 'B-24 Lajpat Nagar, New Delhi' },
  { name: 'Rohan Kulkarni', email: 'rohan.k@hunarhub.in', phone: '9822334455', city: 'Pune', address: '12 Kothrud Main Road, Pune' },
  { name: 'Priya Nair', email: 'priya.nair@hunarhub.in', phone: '9845112233', city: 'Bengaluru', address: '42 Indiranagar 100ft Rd, Bengaluru' },
  { name: 'Vikram Rathore', email: 'vikram.r@hunarhub.in', phone: '9829011223', city: 'Jaipur', address: '18 Malviya Nagar, Jaipur' },
  { name: 'Sneha Agarwal', email: 'sneha.a@hunarhub.in', phone: '9837055667', city: 'Agra', address: '88 Kamla Nagar, Agra' },
  { name: 'Karthik Iyer', email: 'karthik.i@hunarhub.in', phone: '9840123456', city: 'Chennai', address: '15 Adyar 2nd Main, Chennai' },
  { name: 'Neha Bansal', email: 'neha.b@hunarhub.in', phone: '9811229988', city: 'Noida', address: 'Sector 62, Noida' },
  { name: 'Arjun Deshmukh', email: 'arjun.d@hunarhub.in', phone: '9823456789', city: 'Kolhapur', address: 'Rajarampuri 4th Lane, Kolhapur' },
  { name: 'Divya Sharma', email: 'divya.s@hunarhub.in', phone: '9826012345', city: 'Indore', address: 'Vijay Nagar Scheme 54, Indore' },
  { name: 'Manish Tiwari', email: 'manish.t@hunarhub.in', phone: '9839123456', city: 'Lucknow', address: 'Gomti Nagar Vibhuti Khand, Lucknow' },
  { name: 'Pooja Chatterjee', email: 'pooja.c@hunarhub.in', phone: '9830198765', city: 'Kolkata', address: 'Salt Lake Sector II, Kolkata' },
  { name: 'Siddharth Patel', email: 'siddharth.p@hunarhub.in', phone: '9825098765', city: 'Surat', address: 'Adajan Patiya, Surat' },
];

export async function runSeed({ closeAfter = true } = {}) {
  if (process.env.MONGODB_URI) {
    await connectDB(process.env.MONGODB_URI);
  }

  await Promise.all([
    User.deleteMany({}),
    Image.deleteMany({}),
    Category.deleteMany({}),
    Entrepreneur.deleteMany({}),
    Service.deleteMany({}),
    Product.deleteMany({}),
    ServiceRequest.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    Complaint.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const adminPassHash = await bcrypt.hash('Admin@HunarHub2026', 12);
  const demoPassHash = await bcrypt.hash('Hunar@123', 12);

  const adminUser = await User.create({
    name: 'HunarHub Admin',
    email: 'admin@hunarhub.in',
    passwordHash: adminPassHash,
    phone: '9999000011',
    role: 'admin',
    city: 'New Delhi',
    address: 'HunarHub Operations Hub, New Delhi',
  });

  const categories = await Category.insertMany(CATEGORIES_DATA);
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

  const createdCustomers = [];
  for (const c of CUSTOMERS_SEED) {
    const u = await User.create({
      ...c,
      passwordHash: demoPassHash,
      role: 'customer',
      status: 'active',
    });
    createdCustomers.push(u);
  }

  const createdEnts = [];
  const allProducts = [];
  const allServices = [];

  for (const e of ENTREPRENEURS_SEED) {
    const u = await User.create({
      name: e.name,
      email: e.email,
      passwordHash: demoPassHash,
      phone: `98${Math.floor(10000000 + Math.random() * 89999999)}`,
      role: 'entrepreneur',
      city: e.city,
      address: e.location,
    });

    const avatarBuf = buildAvatarSvgBuffer(e.categorySlug, e.name, e.city);
    const avatarImg = await Image.create({
      data: avatarBuf,
      contentType: 'image/svg+xml',
      size: avatarBuf.length,
      originalName: `${e.name}-avatar.svg`,
      uploadedBy: u._id,
    });

    const cat = catBySlug[e.categorySlug];
    const minPrice = Math.min(...e.services.map((s) => s.price));

    const ent = await Entrepreneur.create({
      user: u._id,
      businessName: e.businessName,
      category: cat._id,
      categorySlug: cat.slug,
      categoryName: cat.name,
      skills: e.skills,
      experienceYears: e.experienceYears,
      city: e.city,
      state: e.state,
      location: e.location,
      bio: e.bio,
      photoUrl: `/api/images/${avatarImg._id}`,
      verificationStatus: e.verificationStatus || 'approved',
      startingPrice: minPrice,
      availability: {
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        slots: ['09:00-12:00', '12:00-15:00', '15:00-18:00'],
        isAvailable: true,
      },
    });
    createdEnts.push(ent);

    for (const svc of e.services) {
      const createdSvc = await Service.create({
        entrepreneur: ent._id,
        title: svc.title,
        description: `${svc.title} performed carefully by ${e.businessName} in ${e.city}.`,
        price: svc.price,
        estimatedDuration: svc.duration,
        categorySlug: cat.slug,
      });
      allServices.push(createdSvc);
    }

    for (const prod of e.products) {
      const pBuf = buildProductSvgBuffer(cat.slug, prod.name, `${e.city} · Rs ${prod.price}`);
      const pImg = await Image.create({
        data: pBuf,
        contentType: 'image/svg+xml',
        size: pBuf.length,
        originalName: `${prod.name}.svg`,
        uploadedBy: u._id,
      });
      const createdProd = await Product.create({
        entrepreneur: ent._id,
        name: prod.name,
        description: `Authentic handmade ${prod.name} crafted in ${e.city} by ${e.businessName}.`,
        price: prod.price,
        stock: prod.stock,
        categorySlug: cat.slug,
        images: [`/api/images/${pImg._id}`],
      });
      allProducts.push(createdProd);
    }
  }

  const approvedEnts = createdEnts.filter((x) => x.verificationStatus === 'approved');
  const now = new Date();
  const monthsAgo = (m, dayOffset = 5) => {
    const d = new Date(now.getFullYear(), now.getMonth() - m, dayOffset, 11, 30, 0);
    return d;
  };

  // Seed ServiceRequests across ALL statuses (completed, in_progress, accepted, pending, rejected, cancelled)
  const reqStatuses = ['completed', 'completed', 'accepted', 'in_progress', 'pending', 'rejected', 'cancelled'];
  const slots = ['09:00-12:00', '12:00-15:00', '15:00-18:00'];
  const createdRequests = [];

  for (let i = 0; i < 24; i += 1) {
    const ent = approvedEnts[i % approvedEnts.length];
    const cust = createdCustomers[i % createdCustomers.length];
    const svc = allServices.find((s) => String(s.entrepreneur) === String(ent._id));
    const status = reqStatuses[i % reqStatuses.length];
    const mOffset = i % 5;
    const createdAt = monthsAgo(mOffset, 4 + (i % 20));
    const futureDate = new Date(now.getTime() + (i + 2) * 86400000).toISOString().slice(0, 10);

    const sr = await ServiceRequest.create({
      customer: cust._id,
      entrepreneur: ent._id,
      service: svc._id,
      serviceTitle: svc.title,
      agreedPrice: svc.price,
      scheduledDate: futureDate,
      timeSlot: slots[i % slots.length],
      description: `Need ${svc.title.toLowerCase()} at my residence in ${cust.city}.`,
      address: cust.address,
      city: cust.city,
      status,
      reviewed: status === 'completed',
      createdAt,
      updatedAt: createdAt,
    });
    createdRequests.push(sr);

    if (status === 'completed') {
      await Entrepreneur.findByIdAndUpdate(ent._id, {
        $inc: { completedJobsCount: 1, totalEarnings: svc.price },
      });
    }
  }

  // Seed Orders across ALL statuses (delivered, shipped, confirmed, placed, cancelled)
  const orderStatuses = ['delivered', 'delivered', 'shipped', 'confirmed', 'placed', 'cancelled'];
  const createdOrders = [];

  for (let i = 0; i < 18; i += 1) {
    const prodA = allProducts[(i * 2) % (allProducts.length - 1)];
    const cust = createdCustomers[i % createdCustomers.length];
    const status = orderStatuses[i % orderStatuses.length];
    const qty = (i % 2) + 1;
    const createdAt = monthsAgo(i % 5, 8 + (i % 15));
    const order = await Order.create({
      orderNumber: `HH-260${100 + i}`,
      customer: cust._id,
      items: [
        {
          product: prodA._id,
          entrepreneur: prodA.entrepreneur,
          name: prodA.name,
          price: prodA.price,
          quantity: qty,
          imageUrl: prodA.images[0],
        },
      ],
      totalAmount: prodA.price * qty,
      shippingAddress: cust.address,
      city: cust.city,
      phone: cust.phone,
      paymentMethod: 'COD',
      status,
      reviewed: status === 'delivered',
      createdAt,
      updatedAt: createdAt,
    });
    createdOrders.push(order);

    if (status === 'delivered') {
      await Entrepreneur.findByIdAndUpdate(prodA.entrepreneur, {
        $inc: { totalEarnings: prodA.price * qty },
      });
    }
  }

  // Seed realistic Reviews for approved entrepreneurs so sorting by rating works richly
  const sampleComments = [
    'Superb traditional craftsmanship and punctual doorstep service. Worth every rupee!',
    'Authentic handmade finish, polite artisan, and fair pricing without middlemen.',
    'Very neat stitching and finished right on time before our family function.',
    'The earthen matka keeps water naturally cool — packaging was very careful.',
    'Great attention to detail and very respectful communication.',
  ];
  for (let i = 0; i < approvedEnts.length; i += 1) {
    const ent = approvedEnts[i];
    const custA = createdCustomers[i % createdCustomers.length];
    const custB = createdCustomers[(i + 3) % createdCustomers.length];
    const r1 = i % 4 === 0 ? 4 : 5;
    const r2 = i % 3 === 0 ? 5 : 4;
    await Review.create([
      {
        customer: custA._id,
        entrepreneur: ent._id,
        targetType: 'service',
        rating: r1,
        comment: sampleComments[i % sampleComments.length],
      },
      {
        customer: custB._id,
        entrepreneur: ent._id,
        targetType: 'order',
        rating: r2,
        comment: sampleComments[(i + 2) % sampleComments.length],
      },
    ]);
    ent.ratingAvg = Number(((r1 + r2) / 2).toFixed(1));
    ent.ratingCount = 2;
    await ent.save();
  }

  // Seed Complaints / Disputes across open, in_review, resolved
  await Complaint.insertMany([
    {
      raisedBy: createdCustomers[0]._id,
      againstEntrepreneur: approvedEnts[0]._id,
      relatedType: 'order',
      relatedRef: 'HH-260103',
      subject: 'Delayed dispatch for leather mojri size exchange',
      description: 'Requested a size swap from UK 8 to UK 9 two days ago and waiting for pickup confirmation.',
      status: 'open',
    },
    {
      raisedBy: createdCustomers[2]._id,
      againstEntrepreneur: approvedEnts[4]._id,
      relatedType: 'service_request',
      relatedRef: 'Terracotta Planter Order',
      subject: 'One terracotta pot chipped during local auto transit',
      description: 'Out of 6 planters, one arrived with a rim chip. Requesting replacement on next trip.',
      status: 'in_review',
      adminNotes: 'Spoke with Khurja Clay Studio; replacement scheduled for Friday.',
    },
    {
      raisedBy: createdCustomers[4]._id,
      relatedType: 'platform',
      subject: 'Address pin update question',
      description: 'Needed help updating pin code on my saved delivery address.',
      status: 'resolved',
      adminNotes: 'Guided customer to update address inside Account Profile; verified working.',
    },
  ]);

  await Notification.insertMany([
    {
      user: adminUser._id,
      title: '1 Entrepreneur Verification Pending',
      message: 'Meena Handloom & Bamboo Store (Patna) awaits review.',
      type: 'approval',
      link: '/admin?tab=approvals',
    },
    {
      user: createdEnts[4].user,
      title: 'New Order & Service Requests Active',
      message: 'You have completed jobs and active customer inquiries on HunarHub.',
      type: 'request',
      link: '/entrepreneur/requests',
    },
    {
      user: createdCustomers[0]._id,
      title: 'Welcome to HunarHub',
      message: 'Discover verified cobblers, kumhars, tailors, and artisans near you.',
      type: 'order',
      link: '/browse',
    },
  ]);

  const summary = {
    admin: 1,
    customers: createdCustomers.length,
    entrepreneurs: createdEnts.length,
    approvedEntrepreneurs: approvedEnts.length,
    categories: categories.length,
    services: allServices.length,
    products: allProducts.length,
    serviceRequests: createdRequests.length,
    orders: createdOrders.length,
    reviews: approvedEnts.length * 2,
    complaints: 3,
  };

  console.log('Seeded HunarHub database successfully:', summary);
  if (closeAfter) {
    process.exit(0);
  }
  return summary;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runSeed({ closeAfter: true }).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
