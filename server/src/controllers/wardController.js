const prisma = require('../config/db');
const { z } = require('zod');

const wardSchema = z.object({
  municipality: z.string().min(2, 'Municipality name required'),
  wardNumber: z.number().int().positive('Ward number must be positive'),
  wardName: z.string().min(2, 'Ward name required')
});

// GET /api/wards
const getWards = async (req, res, next) => {
  try {
    const wards = await prisma.ward.findMany({
      orderBy: [
        { municipality: 'asc' },
        { wardNumber: 'asc' }
      ]
    });
    res.json(wards);
  } catch (error) {
    next(error);
  }
};

// POST /api/wards (Admin only)
const createWard = async (req, res, next) => {
  try {
    const validatedData = wardSchema.parse(req.body);

    const ward = await prisma.ward.create({
      data: validatedData
    });

    res.status(201).json(ward);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/wards/:id (Admin only)
const updateWard = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validatedData = wardSchema.partial().parse(req.body);

    const ward = await prisma.ward.update({
      where: { id },
      data: validatedData
    });

    res.json(ward);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWards,
  createWard,
  updateWard
};
