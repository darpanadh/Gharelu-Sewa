const prisma = require('../config/db');
const { z } = require('zod');
const { emitToUser } = require('../sockets/socket');

const verifySchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED'], {
    errorMap: () => ({ message: 'Status must be either APPROVED or REJECTED' })
  })
});

// GET /api/admin/professionals/pending (Admin only)
const getPendingProfessionals = async (req, res, next) => {
  try {
    const pendings = await prisma.professional.findMany({
      where: {
        verificationStatus: 'PENDING'
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        documents: true,
        categories: { include: { category: true } },
        wards: { include: { ward: true } }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    // Format response
    const formatted = pendings.map((p) => ({
      id: p.id,
      userId: p.userId,
      name: p.user.name,
      email: p.user.email,
      phone: p.user.phone,
      bio: p.bio,
      hourlyRate: p.hourlyRate,
      verificationStatus: p.verificationStatus,
      createdAt: p.createdAt,
      documents: p.documents,
      categories: p.categories.map((c) => c.category),
      wards: p.wards.map((w) => w.ward)
    }));

    res.json(formatted);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/professionals/:id/verify (Admin only)
const verifyProfessional = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validatedData = verifySchema.parse(req.body);

    const professional = await prisma.professional.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!professional) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const updated = await prisma.professional.update({
      where: { id },
      data: {
        verificationStatus: validatedData.status
      }
    });

    // Create a notification for the professional
    const message = validatedData.status === 'APPROVED' 
      ? 'Congratulations! Your professional profile has been approved and is now active.'
      : 'Your professional verification request was declined. Please verify your documents and try again.';

    await prisma.notification.create({
      data: {
        userId: professional.userId,
        type: 'VERIFICATION',
        message
      }
    });

    // Emit socket event to the professional
    emitToUser(professional.userId, 'notification:new', {
      type: 'VERIFICATION',
      message,
      verificationStatus: validatedData.status
    });

    res.json({
      message: `Professional status updated to ${validatedData.status}`,
      professional: updated
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/metrics (Admin only)
const getMetrics = async (req, res, next) => {
  try {
    const [
      totalBookings,
      activeProfessionals,
      activeCustomers,
      revenueResult
    ] = await Promise.all([
      prisma.booking.count(),
      prisma.professional.count({ where: { verificationStatus: 'APPROVED' } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      // Calculate total revenue of COMPLETED or PAID bookings
      prisma.booking.aggregate({
        where: {
          status: { in: ['COMPLETED', 'PAID', 'CLOSED'] }
        },
        _sum: {
          price: true
        }
      })
    ]);

    // Let's also count recent disputes/cancellations
    const cancelledBookings = await prisma.booking.count({
      where: { status: 'CANCELLED' }
    });

    res.json({
      totalBookings,
      activeProfessionals,
      activeCustomers,
      totalRevenue: revenueResult._sum.price || 0,
      cancelledBookings
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id/suspend (Admin only)
const toggleSuspendUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive status must be a boolean' });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === 'ADMIN') {
      return res.status(400).json({ error: 'Cannot suspend an administrator account' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, name: true, email: true, role: true, isActive: true }
    });

    res.json({
      message: `User account has been ${isActive ? 'reactivated' : 'suspended'}`,
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users (Admin only)
const getUsers = async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        createdAt: true
      }
    });
    res.json(users);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPendingProfessionals,
  verifyProfessional,
  getMetrics,
  toggleSuspendUser,
  getUsers
};
