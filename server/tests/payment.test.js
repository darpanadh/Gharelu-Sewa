const request = require('supertest');
const { app, server } = require('../src/app');
const prisma = require('../src/config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_ACCESS_SECRET } = require('../src/config/env');

const sign = (u) =>
  jwt.sign({ id: u.id, email: u.email, role: u.role }, JWT_ACCESS_SECRET, { expiresIn: '15m' });

describe('Payments Integration Tests', () => {
  let customer, professionalUser, adminUser, professional;
  let customerToken, proToken, adminToken;
  let category, ward;
  const emails = ['pay_customer@test.com', 'pay_pro@test.com', 'pay_admin@test.com'];

  const completedBooking = async (price = 1000) => {
    const create = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: category.id,
        wardId: ward.id,
        scheduledTime: new Date(Date.now() + 86400000).toISOString(),
        address: 'Baneshwor, Kathmandu',
        description: 'Full lifecycle booking for payment testing.',
        price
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

    customer = await prisma.user.create({ data: { name: 'Pay Customer', email: emails[0], passwordHash, role: 'CUSTOMER', phone: '9800000021' } });
    professionalUser = await prisma.user.create({ data: { name: 'Pay Pro', email: emails[1], passwordHash, role: 'PROFESSIONAL', phone: '9800000022' } });
    adminUser = await prisma.user.create({ data: { name: 'Pay Admin', email: emails[2], passwordHash, role: 'ADMIN', phone: '9800000023' } });

    professional = await prisma.professional.create({
      data: {
        userId: professionalUser.id,
        bio: 'Payable professional.',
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

  it('settles a CASH payment immediately and moves booking to PAID', async () => {
    const bookingId = await completedBooking(1000);
    const res = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId, method: 'CASH', amount: 1000 });
    expect(res.statusCode).toEqual(201);
    expect(res.body.payment.status).toEqual('COMPLETED');

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(booking.status).toEqual('PAID');
  });

  it('rejects paying for a non-completed booking (400)', async () => {
    const create = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: category.id,
        wardId: ward.id,
        scheduledTime: new Date(Date.now() + 86400000).toISOString(),
        address: 'Baneshwor, Kathmandu',
        description: 'Booking still in REQUESTED, cannot be paid.',
        price: 500
      });
    const res = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId: create.body.booking.id, method: 'CASH', amount: 500 });
    expect(res.statusCode).toEqual(400);
  });

  it('runs the eSewa flow: PENDING → callback → PAID', async () => {
    const bookingId = await completedBooking(1500);
    const init = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId, method: 'ESEWA', amount: 1500 });
    expect(init.statusCode).toEqual(201);
    expect(init.body.payment.status).toEqual('PENDING');
    expect(init.body.redirectUrl).toContain('/api/payments/esewa/callback');

    const ref = init.body.payment.transactionRef;
    const cb = await request(app).get(`/api/payments/esewa/callback?ref=${ref}&status=success`);
    expect(cb.statusCode).toEqual(200);
    expect(cb.body.payment.status).toEqual('COMPLETED');

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(booking.status).toEqual('PAID');
  });

  it('returns payments for a booking', async () => {
    const bookingId = await completedBooking(800);
    await request(app).post('/api/payments').set('Authorization', `Bearer ${customerToken}`).send({ bookingId, method: 'MOCK', amount: 800 });
    const res = await request(app).get(`/api/payments/booking/${bookingId}`).set('Authorization', `Bearer ${customerToken}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});
