const request = require('supertest');
const { app, server } = require('../src/app');
const prisma = require('../src/config/db');
const path = require('path');
const fs = require('fs');

describe('Core Data & Professional Onboarding Integration Tests', () => {
  let professionalToken = '';
  let customerToken = '';
  let professionalUserId = '';
  let customerUserId = '';
  let sampleCategory = null;
  let sampleWard = null;

  beforeAll(async () => {
    // 1. Get a category and a ward from seed
    sampleCategory = await prisma.category.findFirst();
    sampleWard = await prisma.ward.findFirst();

    // Setup user credentials
    const profEmail = 'prof_test_onboard@example.com';
    const custEmail = 'cust_test_onboard@example.com';

    // Clear existing test users if any
    await prisma.user.deleteMany({
      where: { email: { in: [profEmail, custEmail] } }
    });

    // 2. Register professional user
    const regProfRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Prof Onboard User',
        email: profEmail,
        password: 'password123',
        role: 'PROFESSIONAL',
        phone: '9812345678'
      });
    professionalToken = regProfRes.body.accessToken;
    professionalUserId = regProfRes.body.user.id;

    // 3. Register customer user
    const regCustRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Cust Onboard User',
        email: custEmail,
        password: 'password123',
        role: 'CUSTOMER',
        phone: '9811223344'
      });
    customerToken = regCustRes.body.accessToken;
    customerUserId = regCustRes.body.user.id;

    // Create a mock document file in tests folder if it doesn't exist
    const testDir = __dirname;
    const mockFilePath = path.join(testDir, 'mock_license.png');
    if (!fs.existsSync(mockFilePath)) {
      fs.writeFileSync(mockFilePath, 'fake image bytes');
    }
  });

  afterAll(async () => {
    // Delete professional record and user records
    const profProfile = await prisma.professional.findUnique({
      where: { userId: professionalUserId }
    });

    if (profProfile) {
      // Cascade delete is configured, so deleting professional will clear documents/wards/categories
      await prisma.professional.delete({ where: { id: profProfile.id } });
    }

    await prisma.user.deleteMany({
      where: { id: { in: [professionalUserId, customerUserId] } }
    });

    // Delete mock file
    const mockFilePath = path.join(__dirname, 'mock_license.png');
    if (fs.existsSync(mockFilePath)) {
      fs.unlinkSync(mockFilePath);
    }

    await prisma.$disconnect();
    server.close();
  });

  it('should fetch categories successfully', async () => {
    const res = await request(app).get('/api/categories');
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('should fetch wards successfully', async () => {
    const res = await request(app).get('/api/wards');
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('should not allow customer to access onboarding endpoint', async () => {
    const res = await request(app)
      .post('/api/professionals/onboard')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bio: 'I am a skilled technician with years of practice.',
        hourlyRate: 350,
        categories: [sampleCategory.id],
        wards: [sampleWard.id]
      });

    expect(res.statusCode).toEqual(403);
    expect(res.body).toHaveProperty('error');
  });

  it('should successfully onboard a professional with document attachment', async () => {
    const mockFilePath = path.join(__dirname, 'mock_license.png');

    const res = await request(app)
      .post('/api/professionals/onboard')
      .set('Authorization', `Bearer ${professionalToken}`)
      .field('bio', 'I am a highly skilled technician with certificates.')
      .field('hourlyRate', '400')
      .field('categories', JSON.stringify([sampleCategory.id]))
      .field('wards', JSON.stringify([sampleWard.id]))
      .attach('documents', mockFilePath, 'mock_license.png');

    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty('professional');
    expect(res.body.professional.verificationStatus).toEqual('PENDING');
    expect(res.body.professional.hourlyRate).toEqual(400);
    expect(res.body.professional.documents.length).toBeGreaterThan(0);
    expect(res.body.professional.categories.length).toEqual(1);
    expect(res.body.professional.wards.length).toEqual(1);
  });

  it('should reject duplicate onboarding profile creation', async () => {
    const mockFilePath = path.join(__dirname, 'mock_license.png');

    const res = await request(app)
      .post('/api/professionals/onboard')
      .set('Authorization', `Bearer ${professionalToken}`)
      .field('bio', 'Attempting a second profile creation.')
      .field('hourlyRate', '450')
      .field('categories', JSON.stringify([sampleCategory.id]))
      .field('wards', JSON.stringify([sampleWard.id]))
      .attach('documents', mockFilePath, 'mock_license.png');

    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toEqual('Professional profile already exists');
  });
});
