const prisma = require('../config/db');
const { z } = require('zod');
const { emitToRole } = require('../sockets/socket');

const onboardSchema = z.object({
  bio: z.string().min(10, 'Bio must be at least 10 characters long').max(500).optional(),
  hourlyRate: z.preprocess(
    (val) => parseFloat(val),
    z.number().positive('Hourly rate must be a positive number')
  ),
  categories: z.preprocess(
    (val) => (typeof val === 'string' ? JSON.parse(val) : val),
    z.array(z.string()).min(1, 'Select at least one category')
  ),
  wards: z.preprocess(
    (val) => (typeof val === 'string' ? JSON.parse(val) : val),
    z.array(z.string()).min(1, 'Select at least one ward')
  )
});

// POST /api/professionals/onboard (Professional only)
const onboard = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Check if user has already onboarded
    const existingProfile = await prisma.professional.findUnique({
      where: { userId }
    });

    if (existingProfile) {
      return res.status(400).json({ error: 'Professional profile already exists' });
    }

    // 1. Validate form fields
    const validatedData = onboardSchema.parse(req.body);

    // 2. Validate uploaded files
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'At least one verification document is required' });
    }

    // Use a transaction to ensure all db writes succeed together
    const result = await prisma.$transaction(async (tx) => {
      // Create professional profile
      const professional = await tx.professional.create({
        data: {
          userId,
          bio: validatedData.bio || '',
          hourlyRate: validatedData.hourlyRate,
          verificationStatus: 'PENDING',
          avgRating: 0.0
        }
      });

      // Create documents records
      for (const file of files) {
        await tx.professionalDocument.create({
          data: {
            professionalId: professional.id,
            docType: file.fieldname.toUpperCase() || 'DOCUMENT',
            fileUrl: `/uploads/${file.filename}`
          }
        });
      }

      // Create category mappings
      for (const catId of validatedData.categories) {
        await tx.professionalCategory.create({
          data: {
            professionalId: professional.id,
            categoryId: catId
          }
        });
      }

      // Create ward mappings
      for (const wardId of validatedData.wards) {
        await tx.professionalWard.create({
          data: {
            professionalId: professional.id,
            wardId: wardId
          }
        });
      }

      // Return the fresh profile
      return tx.professional.findUnique({
        where: { id: professional.id },
        include: {
          documents: true,
          categories: { include: { category: true } },
          wards: { include: { ward: true } }
        }
      });
    });

    // Notify admins of new registration
    const user = await prisma.user.findUnique({ where: { id: userId } });
    
    // Create database notification for admins
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          type: 'VERIFICATION',
          message: `New professional registration from ${user.name} requires verification.`
        }
      });
    }

    // Emit socket event to Admin room
    emitToRole('ADMIN', 'professional:new_signup', {
      professionalId: result.id,
      name: user.name,
      email: user.email,
      createdAt: result.createdAt
    });

    res.status(201).json({
      message: 'Onboarding completed. Profile sent for admin verification.',
      professional: result
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/professionals (Public, handles filtering & searching)
const getProfessionals = async (req, res, next) => {
  try {
    const { ward, category, rating, priceMin, priceMax, search } = req.query;

    // Setup where criteria: only return APPROVED professionals
    const whereClause = {
      verificationStatus: 'APPROVED'
    };

    // Filter by ward
    if (ward) {
      whereClause.wards = {
        some: {
          wardId: ward
        }
      };
    }

    // Filter by category
    if (category) {
      whereClause.categories = {
        some: {
          categoryId: category
        }
      };
    }

    // Filter by min rating
    if (rating) {
      whereClause.avgRating = {
        gte: parseFloat(rating)
      };
    }

    // Filter by price range
    if (priceMin || priceMax) {
      whereClause.hourlyRate = {};
      if (priceMin) {
        whereClause.hourlyRate.gte = parseFloat(priceMin);
      }
      if (priceMax) {
        whereClause.hourlyRate.lte = parseFloat(priceMax);
      }
    }

    // Search query: filters by name or bio
    if (search) {
      whereClause.OR = [
        {
          user: {
            name: {
              contains: search
            }
          }
        },
        {
          bio: {
            contains: search
          }
        }
      ];
    }

    const professionals = await prisma.professional.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        categories: {
          include: {
            category: true
          }
        },
        wards: {
          include: {
            ward: true
          }
        }
      },
      orderBy: {
        avgRating: 'desc'
      }
    });

    // Clean up mapping before response
    const formatted = professionals.map((prof) => ({
      id: prof.id,
      name: prof.user.name,
      email: prof.user.email,
      phone: prof.user.phone,
      bio: prof.bio,
      hourlyRate: prof.hourlyRate,
      avgRating: prof.avgRating,
      categories: prof.categories.map((c) => c.category),
      wards: prof.wards.map((w) => w.ward)
    }));

    res.json(formatted);
  } catch (error) {
    next(error);
  }
};

// GET /api/professionals/:id (Public details)
const getProfessionalById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const prof = await prisma.professional.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        categories: { include: { category: true } },
        wards: { include: { ward: true } },
        reviews: {
          include: {
            customer: {
              select: {
                id: true,
                name: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!prof) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    res.json({
      id: prof.id,
      userId: prof.userId,
      name: prof.user.name,
      email: prof.user.email,
      phone: prof.user.phone,
      bio: prof.bio,
      hourlyRate: prof.hourlyRate,
      avgRating: prof.avgRating,
      verificationStatus: prof.verificationStatus,
      categories: prof.categories.map((c) => c.category),
      wards: prof.wards.map((w) => w.ward),
      reviews: prof.reviews
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  onboard,
  getProfessionals,
  getProfessionalById
};
