const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const DEMO_PASSWORD = 'password123';

async function main() {
  console.log('Seeding database...');
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // ---------------------------------------------------------------------------
  // 1. Categories
  // ---------------------------------------------------------------------------
  const categoriesData = [
    { name: 'Plumbing', description: 'Leaking pipes, tap replacement, bathroom fittings, and drain cleaning', iconUrl: 'Droplet' },
    { name: 'Electrical Repairs', description: 'Short circuits, wiring, light fixtures, switchboard installations, and fan repairs', iconUrl: 'Zap' },
    { name: 'Appliance Servicing', description: 'Washing machine, refrigerator, AC, microwave, and geyser repairs', iconUrl: 'Tv' },
    { name: 'Carpentry', description: 'Furniture repairs, door lock installation, hinge fixing, and wooden partition building', iconUrl: 'Wrench' },
    { name: 'House Cleaning', description: 'Deep house cleaning, kitchen scrubbing, bathroom cleaning, and carpet wash', iconUrl: 'Sparkles' }
  ];
  for (const cat of categoriesData) {
    await prisma.category.upsert({ where: { name: cat.name }, update: {}, create: cat });
  }
  console.log('Categories seeded.');

  // ---------------------------------------------------------------------------
  // 2. Wards (Kathmandu Metropolitan City 1–15)
  // ---------------------------------------------------------------------------
  const municipality = 'Kathmandu';
  const wardsData = [
    { wardNumber: 1, wardName: 'Naxal' }, { wardNumber: 2, wardName: 'Lazimpat' },
    { wardNumber: 3, wardName: 'Maharajgunj' }, { wardNumber: 4, wardName: 'Baluwatar' },
    { wardNumber: 5, wardName: 'Tangal' }, { wardNumber: 6, wardName: 'Boudha' },
    { wardNumber: 7, wardName: 'Chabahil' }, { wardNumber: 8, wardName: 'Gaushala' },
    { wardNumber: 9, wardName: 'Sinamangal' }, { wardNumber: 10, wardName: 'Baneshwor' },
    { wardNumber: 11, wardName: 'Tripureshwor' }, { wardNumber: 12, wardName: 'Teku' },
    { wardNumber: 13, wardName: 'Kalimati' }, { wardNumber: 14, wardName: 'Kuleshwor' },
    { wardNumber: 15, wardName: 'Swayambhu' }
  ];
  for (const w of wardsData) {
    await prisma.ward.upsert({
      where: { municipality_wardNumber: { municipality, wardNumber: w.wardNumber } },
      update: { wardName: w.wardName },
      create: { municipality, wardNumber: w.wardNumber, wardName: w.wardName }
    });
  }
  console.log('Wards seeded.');

  const categories = await prisma.category.findMany();
  const wards = await prisma.ward.findMany({ orderBy: { wardNumber: 'asc' } });
  const catByName = (n) => categories.find((c) => c.name === n);
  const wardByNo = (n) => wards.find((w) => w.wardNumber === n);

  // ---------------------------------------------------------------------------
  // 3. Users — clean demo slate first (cascades bookings/professionals/etc.)
  // ---------------------------------------------------------------------------
  const demoEmails = [
    'admin@gharelu.com',
    'sita@example.com', 'ram@example.com', 'gita@example.com',
    'bikash.plumber@example.com', 'hari.electric@example.com', 'maya.clean@example.com',
    'suresh.carpenter@example.com', 'anita.appliance@example.com'
  ];
  await prisma.user.deleteMany({ where: { email: { in: demoEmails } } });

  const admin = await prisma.user.create({
    data: { name: 'System Admin', email: 'admin@gharelu.com', passwordHash, role: 'ADMIN', phone: '9800000000' }
  });

  const customersData = [
    { name: 'Sita Sharma', email: 'sita@example.com', phone: '9841000001' },
    { name: 'Ram Thapa', email: 'ram@example.com', phone: '9841000002' },
    { name: 'Gita Gurung', email: 'gita@example.com', phone: '9841000003' }
  ];
  const customers = [];
  for (const c of customersData) {
    customers.push(await prisma.user.create({ data: { ...c, passwordHash, role: 'CUSTOMER' } }));
  }

  const prosData = [
    { name: 'Bikash Rai', email: 'bikash.plumber@example.com', phone: '9851000001', bio: 'Licensed plumber with 8 years of experience in residential fittings.', hourlyRate: 600, cats: ['Plumbing'], wardNos: [10, 11, 12] },
    { name: 'Hari Bahadur', email: 'hari.electric@example.com', phone: '9851000002', bio: 'Certified electrician specialising in wiring and switchboard work.', hourlyRate: 750, cats: ['Electrical Repairs', 'Appliance Servicing'], wardNos: [1, 4, 10] },
    { name: 'Maya Tamang', email: 'maya.clean@example.com', phone: '9851000003', bio: 'Professional deep-cleaning service for homes and offices.', hourlyRate: 400, cats: ['House Cleaning'], wardNos: [6, 7, 8] },
    { name: 'Suresh Magar', email: 'suresh.carpenter@example.com', phone: '9851000004', bio: 'Skilled carpenter for furniture, doors, and custom woodwork.', hourlyRate: 550, cats: ['Carpentry'], wardNos: [13, 14, 15] },
    { name: 'Anita Shrestha', email: 'anita.appliance@example.com', phone: '9851000005', bio: 'Appliance repair expert — AC, fridge, washing machine, geyser.', hourlyRate: 700, cats: ['Appliance Servicing'], wardNos: [4, 5, 10] }
  ];

  const professionals = [];
  for (const p of prosData) {
    const user = await prisma.user.create({ data: { name: p.name, email: p.email, passwordHash, role: 'PROFESSIONAL', phone: p.phone } });
    const professional = await prisma.professional.create({
      data: {
        userId: user.id,
        bio: p.bio,
        hourlyRate: p.hourlyRate,
        verificationStatus: 'APPROVED',
        categories: { create: p.cats.map((n) => ({ categoryId: catByName(n).id })) },
        wards: { create: p.wardNos.map((no) => ({ wardId: wardByNo(no).id })) },
        documents: {
          create: [
            { docType: 'CITIZENSHIP', fileUrl: '/uploads/sample-citizenship.png', verifiedAt: new Date() },
            { docType: 'LICENSE', fileUrl: '/uploads/sample-license.png', verifiedAt: new Date() }
          ]
        }
      }
    });
    professionals.push({ ...professional, catName: p.cats[0], wardNo: p.wardNos[0] });
  }
  console.log('Users (admin, customers, professionals) seeded.');

  // ---------------------------------------------------------------------------
  // 4. Bookings across the lifecycle
  // ---------------------------------------------------------------------------
  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();

  // Build a booking at a target status, writing a plausible history trail.
  const seedBooking = async ({ customer, pro, catName, wardNo, status, price, offsetDays, addReview, reviewRating, addPayment, paymentMethod }) => {
    const category = catByName(catName);
    const ward = wardByNo(wardNo);
    const scheduledTime = new Date(now + offsetDays * day);

    const booking = await prisma.booking.create({
      data: {
        customerId: customer.id,
        professionalId: ['REQUESTED', 'CANCELLED'].includes(status) ? null : pro?.id || null,
        categoryId: category.id,
        wardId: ward.id,
        status,
        scheduledTime,
        address: `${ward.wardName}, Kathmandu`,
        description: `Need help with ${category.name.toLowerCase()} — seeded demo booking.`,
        price
      }
    });

    // Compose a status trail up to the target status
    const trail = ['REQUESTED'];
    if (['PROFESSIONAL_ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'PAID', 'CLOSED'].includes(status)) trail.push('PROFESSIONAL_ASSIGNED');
    if (['ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'PAID', 'CLOSED'].includes(status)) trail.push('ACCEPTED');
    if (['IN_PROGRESS', 'COMPLETED', 'PAID', 'CLOSED'].includes(status)) trail.push('IN_PROGRESS');
    if (['COMPLETED', 'PAID', 'CLOSED'].includes(status)) trail.push('COMPLETED');
    if (['PAID', 'CLOSED'].includes(status)) trail.push('PAID');
    if (status === 'CLOSED') trail.push('CLOSED');
    if (status === 'CANCELLED') trail.push('CANCELLED');

    let prev = 'NONE';
    for (const s of trail) {
      await prisma.bookingStatusHistory.create({
        data: { bookingId: booking.id, fromStatus: prev, toStatus: s, changedBy: 'SYSTEM' }
      });
      prev = s;
    }

    if (addPayment && pro) {
      await prisma.payment.create({
        data: {
          bookingId: booking.id,
          amount: price,
          method: paymentMethod || 'MOCK',
          status: 'COMPLETED',
          transactionRef: `SEED-${booking.id.slice(0, 8)}`,
          paidAt: new Date()
        }
      });
    }

    if (addReview && pro) {
      await prisma.review.create({
        data: {
          bookingId: booking.id,
          customerId: customer.id,
          professionalId: pro.id,
          rating: reviewRating,
          comment: reviewRating >= 4 ? 'Great work, very professional and on time!' : 'Service was okay, room for improvement.'
        }
      });
    }

    return booking;
  };

  await seedBooking({ customer: customers[0], pro: null, catName: 'Plumbing', wardNo: 10, status: 'REQUESTED', price: 1500, offsetDays: 2 });
  await seedBooking({ customer: customers[1], pro: null, catName: 'House Cleaning', wardNo: 7, status: 'REQUESTED', price: 1200, offsetDays: 3 });
  await seedBooking({ customer: customers[0], pro: professionals[0], catName: 'Plumbing', wardNo: 11, status: 'PROFESSIONAL_ASSIGNED', price: 1800, offsetDays: 1 });
  await seedBooking({ customer: customers[2], pro: professionals[1], catName: 'Electrical Repairs', wardNo: 4, status: 'ACCEPTED', price: 2000, offsetDays: 1 });
  await seedBooking({ customer: customers[1], pro: professionals[3], catName: 'Carpentry', wardNo: 14, status: 'IN_PROGRESS', price: 2500, offsetDays: 0 });
  await seedBooking({ customer: customers[0], pro: professionals[2], catName: 'House Cleaning', wardNo: 6, status: 'COMPLETED', price: 1600, offsetDays: -1 });
  await seedBooking({ customer: customers[2], pro: professionals[4], catName: 'Appliance Servicing', wardNo: 10, status: 'PAID', price: 2200, offsetDays: -2, addReview: true, reviewRating: 5, addPayment: true, paymentMethod: 'ESEWA' });
  await seedBooking({ customer: customers[1], pro: professionals[0], catName: 'Plumbing', wardNo: 12, status: 'CLOSED', price: 1400, offsetDays: -3, addReview: true, reviewRating: 4, addPayment: true, paymentMethod: 'CASH' });
  await seedBooking({ customer: customers[0], pro: professionals[1], catName: 'Electrical Repairs', wardNo: 1, status: 'CLOSED', price: 1900, offsetDays: -5, addReview: true, reviewRating: 5, addPayment: true, paymentMethod: 'MOCK' });
  await seedBooking({ customer: customers[2], pro: professionals[2], catName: 'House Cleaning', wardNo: 8, status: 'CLOSED', price: 1100, offsetDays: -6, addReview: true, reviewRating: 3, addPayment: true, paymentMethod: 'MOCK' });
  await seedBooking({ customer: customers[1], pro: professionals[3], catName: 'Carpentry', wardNo: 15, status: 'PAID', price: 2700, offsetDays: -1, addReview: true, reviewRating: 4, addPayment: true, paymentMethod: 'CASH' });
  await seedBooking({ customer: customers[0], pro: null, catName: 'Plumbing', wardNo: 11, status: 'CANCELLED', price: 1300, offsetDays: 4 });
  console.log('Bookings, reviews, and payments seeded.');

  // ---------------------------------------------------------------------------
  // 5. Recompute professional avg ratings from seeded reviews
  // ---------------------------------------------------------------------------
  for (const pro of professionals) {
    const agg = await prisma.review.aggregate({ where: { professionalId: pro.id }, _avg: { rating: true } });
    await prisma.professional.update({
      where: { id: pro.id },
      data: { avgRating: Math.round((agg._avg.rating || 0) * 100) / 100 }
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Notifications
  // ---------------------------------------------------------------------------
  const notifData = [
    { userId: admin.id, type: 'VERIFICATION', message: 'A new professional registration requires verification.' },
    { userId: admin.id, type: 'BOOKING_NEW', message: 'New booking request from Sita Sharma for Plumbing.' },
    { userId: admin.id, type: 'BOOKING_NEW', message: 'New booking request from Ram Thapa for House Cleaning.' },
    { userId: customers[0].id, type: 'BOOKING_STATUS', message: 'Your Plumbing booking is now Assigned.' },
    { userId: customers[0].id, type: 'BOOKING_STATUS', message: 'Your Appliance Servicing booking is now Paid.' },
    { userId: customers[1].id, type: 'BOOKING_STATUS', message: 'Your Carpentry booking is now In Progress.' },
    { userId: customers[2].id, type: 'BOOKING_STATUS', message: 'Your Electrical Repairs booking was accepted.' },
    { userId: professionals[0].userId, type: 'BOOKING_NEW', message: 'You have been assigned a new Plumbing job in Tripureshwor.' },
    { userId: professionals[1].userId, type: 'BOOKING_NEW', message: 'You have been assigned a new Electrical job in Baluwatar.' },
    { userId: professionals[2].userId, type: 'SYSTEM', message: 'You received a 3-star review.' },
    { userId: professionals[4].userId, type: 'SYSTEM', message: 'You received a 5-star review.' }
  ];
  await prisma.notification.createMany({ data: notifData });
  console.log('Notifications seeded.');

  console.log('\nSeeding completed successfully!');
  console.log('Demo credentials (password for all: password123):');
  console.log('  Admin:        admin@gharelu.com');
  console.log('  Customer:     sita@example.com');
  console.log('  Professional: bikash.plumber@example.com');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
