import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { runSeed } from '../src/seed/seedData.js';

let mongod;
let app;
let adminToken;
let customerToken;
let newEntToken;
let newEntId;
let categoryList = [];

describe('HunarHub Backend API Integration Suite', () => {
  before(async () => {
    process.env.JWT_SECRET = 'test_secret_key_for_hunarhub_integration_suite_64_chars_long';
    process.env.NODE_ENV = 'test';
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await runSeed({ closeAfter: false });
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('1. GET /api/health & public seeded marketplace data', async () => {
    const h = await request(app).get('/api/health');
    assert.equal(h.status, 200);
    assert.equal(h.body.dbState, 'connected');

    const cats = await request(app).get('/api/marketplace/categories');
    assert.equal(cats.status, 200);
    assert.equal(cats.body.categories.length, 5);
    categoryList = cats.body.categories;

    const ents = await request(app).get('/api/marketplace/entrepreneurs?limit=50');
    assert.equal(ents.status, 200);
    assert.ok(ents.body.entrepreneurs.length >= 20);

    const prods = await request(app).get('/api/marketplace/products?limit=50');
    assert.equal(prods.status, 200);
    assert.ok(prods.body.products.length >= 40);
  });

  it('2. Auth registration, validation (400), and role logins', async () => {
    const bad = await request(app).post('/api/auth/register').send({ email: 'bad', password: '12' });
    assert.equal(bad.status, 400);

    const custReg = await request(app).post('/api/auth/register').send({
      name: 'Kiran Test',
      email: 'kiran.test@hunarhub.in',
      password: 'Password@123',
      phone: '9876500112',
      role: 'customer',
      city: 'Pune',
      address: 'FC Road, Pune',
    });
    assert.equal(custReg.status, 201);
    customerToken = custReg.body.token;

    const entReg = await request(app).post('/api/auth/register').send({
      name: 'Mohan Silk Weaver',
      email: 'mohan.weaver@hunarhub.in',
      password: 'Password@123',
      phone: '9876500119',
      role: 'entrepreneur',
      businessName: 'Mohan Handloom Studio',
      categorySlug: 'artisan',
      city: 'Varanasi',
      location: 'Madanpura, Varanasi',
      skills: ['Banarasi Weaving', 'Silk Tassels'],
      experienceYears: 8,
    });
    assert.equal(entReg.status, 201);
    assert.equal(entReg.body.entrepreneur.verificationStatus, 'pending');
    newEntToken = entReg.body.token;
    newEntId = entReg.body.entrepreneur._id;

    // Newly registered pending entrepreneur must NOT appear publicly yet
    const pubSearch = await request(app).get('/api/marketplace/entrepreneurs?q=Mohan Handloom');
    assert.equal(pubSearch.status, 200);
    assert.equal(pubSearch.body.entrepreneurs.length, 0);

    const admLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@hunarhub.in', password: 'Admin@HunarHub2026' });
    assert.equal(admLogin.status, 200);
    adminToken = admLogin.body.token;
  });

  it('3. RBAC enforcement returns 403 for unauthorized roles', async () => {
    const r1 = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(r1.status, 403);

    const r2 = await request(app)
      .get('/api/entrepreneur/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(r2.status, 403);

    const r3 = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${newEntToken}`);
    assert.equal(r3.status, 403);
  });

  it('4. Admin approves entrepreneur -> visible publicly -> analytics KPIs', async () => {
    const approve = await request(app)
      .patch(`/api/admin/entrepreneurs/${newEntId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });
    assert.equal(approve.status, 200);
    assert.equal(approve.body.entrepreneur.verificationStatus, 'approved');

    const pubSearch = await request(app).get('/api/marketplace/entrepreneurs?q=Mohan Handloom');
    assert.equal(pubSearch.body.entrepreneurs.length, 1);

    const kpis = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(kpis.status, 200);
    assert.ok(kpis.body.kpis.registeredEntrepreneurs >= 22);
    assert.ok(kpis.body.categoryBreakdown.length === 5);
  });

  it('5. Entrepreneur uploads image (<=500KB), creates service & product', async () => {
    const tinySvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>');
    const imgRes = await request(app)
      .post('/api/images/upload')
      .set('Authorization', `Bearer ${newEntToken}`)
      .attach('image', tinySvg, { filename: 'test.svg', contentType: 'image/svg+xml' });
    assert.equal(imgRes.status, 201);
    assert.ok(imgRes.body.image.url.startsWith('/api/images/'));

    const fetched = await request(app).get(imgRes.body.image.url);
    assert.equal(fetched.status, 200);

    // Reject image > 500 KB
    const bigBuf = Buffer.alloc(600000, 'a');
    const tooBig = await request(app)
      .post('/api/images/upload')
      .set('Authorization', `Bearer ${newEntToken}`)
      .attach('image', bigBuf, { filename: 'big.png', contentType: 'image/png' });
    assert.equal(tooBig.status, 400);

    const svc = await request(app)
      .post('/api/entrepreneur/services')
      .set('Authorization', `Bearer ${newEntToken}`)
      .send({ title: 'Custom Silk Saree Tassel Knotting', price: 350, estimatedDuration: '2 hours' });
    assert.equal(svc.status, 201);

    const prod = await request(app)
      .post('/api/entrepreneur/products')
      .set('Authorization', `Bearer ${newEntToken}`)
      .send({
        name: 'Pure Zari Silk Bookmark Set',
        description: 'Handwoven in Varanasi',
        price: 299,
        stock: 3,
        images: [imgRes.body.image.url],
      });
    assert.equal(prod.status, 201);
  });

  it('6. Service booking lifecycle + double-booking conflict protection (409)', async () => {
    const profileRes = await request(app).get(`/api/marketplace/entrepreneurs/${newEntId}`);
    const serviceId = profileRes.body.services[0]._id;

    const reqPayload = {
      entrepreneurId: newEntId,
      serviceId,
      scheduledDate: '2026-12-28',
      timeSlot: '09:00-12:00',
      description: 'Need saree tassel work before wedding',
      address: 'FC Road, Pune',
      city: 'Pune',
    };

    const book1 = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(reqPayload);
    assert.equal(book1.status, 201);

    // Concurrent/duplicate active booking on same entrepreneur + date + slot must fail with 409
    const bookDup = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(reqPayload);
    assert.equal(bookDup.status, 409);

    const reqId = book1.body.request._id;
    const acc = await request(app)
      .patch(`/api/requests/${reqId}/status`)
      .set('Authorization', `Bearer ${newEntToken}`)
      .send({ status: 'accepted' });
    assert.equal(acc.status, 200);

    const comp = await request(app)
      .patch(`/api/requests/${reqId}/status`)
      .set('Authorization', `Bearer ${newEntToken}`)
      .send({ status: 'completed' });
    assert.equal(comp.status, 200);

    const rev = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        entrepreneurId: newEntId,
        targetType: 'service',
        serviceRequestId: reqId,
        rating: 5,
        comment: 'Lovely zari work completed on schedule!',
      });
    assert.equal(rev.status, 201);
    assert.equal(rev.body.ratingAvg, 5);
  });

  it('7. Order placement atomic stock decrement & oversell prevention (409)', async () => {
    const profileRes = await request(app).get(`/api/marketplace/entrepreneurs/${newEntId}`);
    const prod = profileRes.body.products[0];
    assert.equal(prod.stock, 3);

    const order1 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: prod._id, quantity: 2 }],
        shippingAddress: 'FC Road, Pune',
        city: 'Pune',
        phone: '9876500112',
      });
    assert.equal(order1.status, 201);

    // Remaining stock is 1; requesting 2 must fail atomically with 409
    const oversell = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: prod._id, quantity: 2 }],
        shippingAddress: 'FC Road, Pune',
        city: 'Pune',
        phone: '9876500112',
      });
    assert.equal(oversell.status, 409);

    const deliv = await request(app)
      .patch(`/api/orders/${order1.body.order._id}/status`)
      .set('Authorization', `Bearer ${newEntToken}`)
      .send({ status: 'delivered' });
    assert.equal(deliv.status, 200);
  });

  it('8. Complaints workflow and Admin user block enforcement', async () => {
    const comp = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        relatedType: 'platform',
        subject: 'Sample complaint test',
        description: 'Testing customer dispute creation and admin resolution workflow.',
      });
    assert.equal(comp.status, 201);

    const resolve = await request(app)
      .patch(`/api/admin/complaints/${comp.body.complaint._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved', adminNotes: 'Resolved cleanly in test' });
    assert.equal(resolve.status, 200);
    assert.equal(resolve.body.complaint.status, 'resolved');

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${customerToken}`);
    const custId = me.body.user.id;

    const block = await request(app)
      .patch(`/api/admin/users/${custId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'blocked' });
    assert.equal(block.status, 200);

    const blockedCall = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(blockedCall.status, 403);
  });
});
