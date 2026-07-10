const request = require('supertest');
const { app, server } = require('../src/app');
const prisma = require('../src/config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_ACCESS_SECRET } = require('../src/config/env');

const sign = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_ACCESS_SECRET, {
    expiresIn: '15m'
  });

describe('Booking Engine Integration Tests', () => {
  let customer, professionalUser, adminUser, professional;
  let customerToken, proToken, adminToken;
  let category, ward;

  const emails = [
    'booking_customer@test.com',
    'booking_pro@test.com',
    'booking_admin@test.com'
  ];

  const createBooking = async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: category.id,
        wardId: ward.id,
        scheduledTime: new Date(Date.now() + 86400000).toISOString(),
        address: 'Baneshwor, Kathmandu',
        description: 'Kitchen sink is leaking badly and needs urgent repair.',
        price: 1500
      });
    return res.body.booking;
  };

  beforeAll(async () => {
    category = await prisma.category.findFirst();
    ward = await prisma.ward.findFirst();

    await prisma.user.deleteMany({ where: { email: { in: emails } } });

    const passwordHash = await bcrypt.hash('password123', 10);

    customer = await prisma.user.create({
      data: { name: 'Booking Customer', email: emails[0], passwordHash, role: 'CUSTOMER', phone: '9800000001' }
    });
    professionalUser = await prisma.user.create({
      data: { name: 'Booking Pro', email: emails[1], passwordHash, role: 'PROFESSIONAL', phone: '9800000002' }
    });
    adminUser = await prisma.user.create({
      data: { name: 'Booking Admin', email: emails[2], passwordHash, role: 'ADMIN', phone: '9800000003' }
    });

    professional = await prisma.professional.create({
      data: {
        userId: professionalUser.id,
        bio: 'Experienced technician for the test suite.',
        hourlyRate: 500,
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

  it('lets a customer create a booking (201)', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: category.id,
        wardId: ward.id,
        scheduledTime: new Date(Date.now() + 86400000).toISOString(),
        address: 'Baneshwor, Kathmandu',
        description: 'Kitchen sink is leaking and needs repair soon.',
        price: 1200
      });
    expect(res.statusCode).toEqual(201);
    expect(res.body.booking.status).toEqual('REQUESTED');
    expect(res.body.booking.history.length).toBeGreaterThan(0);
  });

  it('forbids a non-customer from creating a booking (403)', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${proToken}`)
      .send({
        categoryId: category.id,
        wardId: ward.id,
        scheduledTime: new Date(Date.now() + 86400000).toISOString(),
        address: 'Baneshwor, Kathmandu',
        description: 'This should not be allowed for professionals.',
        price: 1000
      });
    expect(res.statusCode).toEqual(403);
  });

  it('lets an admin assign a professional and then the pro accept', async () => {
    const booking = await createBooking();

    const assignRes = await request(app)
      .patch(`/api/bookings/${booking.id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ professionalId: professional.id });
    expect(assignRes.statusCode).toEqual(200);
    expect(assignRes.body.booking.status).toEqual('PROFESSIONAL_ASSIGNED');

    const acceptRes = await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${proToken}`)
      .send({ status: 'ACCEPTED' });
    expect(acceptRes.statusCode).toEqual(200);
    expect(acceptRes.body.booking.status).toEqual('ACCEPTED');
  });

  it('supports decline → admin re-match flow', async () => {
    const booking = await createBooking();

    await request(app)
      .patch(`/api/bookings/${booking.id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ professionalId: professional.id });

    const declineRes = await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${proToken}`)
      .send({ status: 'DECLINED' });
    expect(declineRes.statusCode).toEqual(200);
    expect(declineRes.body.booking.status).toEqual('DECLINED');

    const rematchRes = await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RE_MATCHING' });
    expect(rematchRes.statusCode).toEqual(200);
    expect(rematchRes.body.booking.status).toEqual('RE_MATCHING');
  });

  it('supports the ACCEPTED → IN_PROGRESS → COMPLETED lifecycle', async () => {
    const booking = await createBooking();
    await request(app)
      .patch(`/api/bookings/${booking.id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ professionalId: professional.id });
    await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${proToken}`)
      .send({ status: 'ACCEPTED' });

    const startRes = await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${proToken}`)
      .send({ status: 'IN_PROGRESS' });
    expect(startRes.statusCode).toEqual(200);
    expect(startRes.body.booking.status).toEqual('IN_PROGRESS');

    const completeRes = await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${proToken}`)
      .send({ status: 'COMPLETED' });
    expect(completeRes.statusCode).toEqual(200);
    expect(completeRes.body.booking.status).toEqual('COMPLETED');
  });

  it('rejects an invalid transition with 400 + reason', async () => {
    const booking = await createBooking();
    // Customer is authorized on the booking, but REQUESTED → COMPLETED is not a valid edge
    const res = await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'COMPLETED' });
    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toBeDefined();
  });

  it('lets a customer cancel from REQUESTED', async () => {
    const booking = await createBooking();
    const res = await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'CANCELLED' });
    expect(res.statusCode).toEqual(200);
    expect(res.body.booking.status).toEqual('CANCELLED');
  });

  it('prevents a customer cancelling from IN_PROGRESS (400)', async () => {
    const booking = await createBooking();
    await request(app)
      .patch(`/api/bookings/${booking.id}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ professionalId: professional.id });
    await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${proToken}`)
      .send({ status: 'ACCEPTED' });
    await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${proToken}`)
      .send({ status: 'IN_PROGRESS' });

    const res = await request(app)
      .patch(`/api/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'CANCELLED' });
    expect(res.statusCode).toEqual(400);
  });

  it('lets a customer view their own bookings', async () => {
    const res = await request(app)
      .get('/api/bookings/mine')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('lets an admin view all bookings (paginated)', async () => {
    const res = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body.bookings)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  it('forbids a customer from the admin list endpoint (403)', async () => {
    const res = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.statusCode).toEqual(403);
  });
});
