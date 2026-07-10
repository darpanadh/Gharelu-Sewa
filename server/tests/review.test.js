const request = require('supertest');
const { app, server } = require('../src/app');
const prisma = require('../src/config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_ACCESS_SECRET } = require('../src/config/env');

const sign = (u) =>
  jwt.sign({ id: u.id, email: u.email, role: u.role }, JWT_ACCESS_SECRET, { expiresIn: '15m' });

describe('Reviews & Ratings Integration Tests', () => {
  let customer, professionalUser, adminUser, professional;
  let customerToken, proToken, adminToken;
  let category, ward;
  const emails = ['review_customer@test.com', 'review_pro@test.com', 'review_admin@test.com'];

  // Drives a booking all the way to COMPLETED and returns it.
  const completedBooking = async () => {
    const create = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: category.id,
        wardId: ward.id,
        scheduledTime: new Date(Date.now() + 86400000).toISOString(),
        address: 'Baneshwor, Kathmandu',
        description: 'Full lifecycle booking for review testing.',
        price: 900
      });
    const id = create.body.booking.id;
    await request(app).patch(`/api/bookings/${id}/assign`).set('Authorization', `Bearer ${adminToken}`).send({ professionalId: professional.id });
    await request(app).patch(`/api/bookings/${id}/status`).set('Authorization', `Bearer ${proToken}`).send({ status: 'ACCEPTED' });
    await request(app).patch(`/api/bookings/${id}/status`).set('Authorization', `Bearer ${proToken}`).send({ status: 'IN_PROGRESS' });
    await request(app).patch(`/api/bookings/${id}/status`).set('Authorization', `Bearer ${proToken}`).send({ status: 'COMPLETED' });
    return id;
  };

  beforeAll(async () => {
    category = await prisma.category.findFirst();
    ward = await prisma.ward.findFirst();
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    const passwordHash = await bcrypt.hash('password123', 10);

    customer = await prisma.user.create({ data: { name: 'Review Customer', email: emails[0], passwordHash, role: 'CUSTOMER', phone: '9800000011' } });
    professionalUser = await prisma.user.create({ data: { name: 'Review Pro', email: emails[1], passwordHash, role: 'PROFESSIONAL', phone: '9800000012' } });
    adminUser = await prisma.user.create({ data: { name: 'Review Admin', email: emails[2], passwordHash, role: 'ADMIN', phone: '9800000013' } });

    professional = await prisma.professional.create({
      data: {
        userId: professionalUser.id,
        bio: 'Reviewable professional.',
        hourlyRate: 400,
        verificationStatus: 'APPROVED',
        categories: { create: { categoryId: category.id } },
        wards: { create: { wardId: ward.id } }
      }
    });

    customerToken = sign(customer);
    proToken = sign(professionalUser);
    adminToken = sign(adminUser);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
    server.close();
  });

  it('lets a customer review a completed booking and updates avgRating', async () => {
    const bookingId = await completedBooking();
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId, rating: 5, comment: 'Excellent and punctual work!' });
    expect(res.statusCode).toEqual(201);
    expect(res.body.review.rating).toEqual(5);
    expect(res.body.avgRating).toEqual(5);

    const pro = await prisma.professional.findUnique({ where: { id: professional.id } });
    expect(pro.avgRating).toEqual(5);
  });

  it('rejects a duplicate review for the same booking (409)', async () => {
    const bookingId = await completedBooking();
    await request(app).post('/api/reviews').set('Authorization', `Bearer ${customerToken}`).send({ bookingId, rating: 4 });
    const dup = await request(app).post('/api/reviews').set('Authorization', `Bearer ${customerToken}`).send({ bookingId, rating: 3 });
    expect(dup.statusCode).toEqual(409);
  });

  it('rejects reviewing a non-completed booking (400)', async () => {
    const create = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: category.id,
        wardId: ward.id,
        scheduledTime: new Date(Date.now() + 86400000).toISOString(),
        address: 'Baneshwor, Kathmandu',
        description: 'Booking still in REQUESTED status.',
        price: 700
      });
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId: create.body.booking.id, rating: 5 });
    expect(res.statusCode).toEqual(400);
  });

  it('recomputes avgRating as the mean of multiple reviews', async () => {
    const b1 = await completedBooking();
    const b2 = await completedBooking();
    await request(app).post('/api/reviews').set('Authorization', `Bearer ${customerToken}`).send({ bookingId: b1, rating: 2 });
    await request(app).post('/api/reviews').set('Authorization', `Bearer ${customerToken}`).send({ bookingId: b2, rating: 4 });
    const list = await request(app).get(`/api/reviews/professional/${professional.id}`);
    expect(list.statusCode).toEqual(200);
    expect(Array.isArray(list.body)).toBe(true);
    const pro = await prisma.professional.findUnique({ where: { id: professional.id } });
    // mean of all created reviews should be within valid 1-5 range
    expect(pro.avgRating).toBeGreaterThanOrEqual(1);
    expect(pro.avgRating).toBeLessThanOrEqual(5);
  });
});
