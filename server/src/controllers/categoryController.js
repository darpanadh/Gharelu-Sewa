const prisma = require('../config/db');
const { z } = require('zod');

const categorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().optional(),
  iconUrl: z.string().optional()
});

// GET /api/categories
const getCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

// POST /api/categories (Admin only)
const createCategory = async (req, res, next) => {
  try {
    const validatedData = categorySchema.parse(req.body);

    const category = await prisma.category.create({
      data: validatedData
    });

    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/categories/:id (Admin only)
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validatedData = categorySchema.partial().parse(req.body);

    const category = await prisma.category.update({
      where: { id },
      data: validatedData
    });

    res.json(category);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory
};
