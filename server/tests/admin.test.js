const request = require('supertest');
const { app, server } = require('../src/app');
const prisma = require('../src/config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_ACCESS_SECRET } = require('../src/config/env');

describe('Admin Integration Tests', () => {
  let adminToken = '';
  let customerToken = '';
  let adminUserId = '';
  let customerUserId = '';

  beforeAll(async () => {
    // Setup credentials
    const adminEmail = 'admin_test@example.com';
    const custEmail = 'cust_test_admin@example.com';

    // Clear existing
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, custEmail] } }
    });

    // 1. Create Admin manually
    const passwordHash = await bcrypt.hash('password123', 10);
    const adminUser = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: adminEmail,
        passwordHash,
        role: 'ADMIN',
        phone: '9812312312'
      }
    });
    adminUserId = adminUser.id;
    adminToken = jwt.sign(
      { id: adminUser.id, email: adminUser.email, role: adminUser.role },
      JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );

    // 2. Create Customer
    const regCustRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Customer User',
        email: custEmail,
        password: 'password123',
        role: 'CUSTOMER',
        phone: '9812341234'
      });
    customerToken = regCustRes.body.accessToken;
    customerUserId = regCustRes.body.user.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { id: { in: [adminUserId, customerUserId] } }
    });
    await prisma.$disconnect();
    server.close();
  });

  it('should block non-admins from admin routes', async () => {
    const res = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.statusCode).toEqual(403);
  });

  it('should allow admins to fetch metrics', async () => {
    const res = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('totalBookings');
    expect(res.body).toHaveProperty('activeProfessionals');
    expect(res.body).toHaveProperty('totalRevenue');
  });

  it('should allow admins to list all users', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('should allow admins to suspend and reactivate a customer', async () => {
    // 1. Suspend
    let res = await request(app)
      .patch(`/api/admin/users/${customerUserId}/suspend`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.statusCode).toEqual(200);
    expect(res.body.user.isActive).toBe(false);

    // Verify database state
    let dbUser = await prisma.user.findUnique({ where: { id: customerUserId } });
    expect(dbUser.isActive).toBe(false);

    // 2. Reactivate
    res = await request(app)
      .patch(`/api/admin/users/${customerUserId}/suspend`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });

    expect(res.statusCode).toEqual(200);
    expect(res.body.user.isActive).toBe(true);

    dbUser = await prisma.user.findUnique({ where: { id: customerUserId } });
    expect(dbUser.isActive).toBe(true);
  });
});
