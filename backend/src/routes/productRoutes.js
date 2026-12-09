
const express = require('express');
const prisma = require('../config/prisma');

const router = express.Router();

// GET /api/products
// Récupérer tous les produits
router.get('/', async (req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      include: {
        category: true
      },
      orderBy: {
        id: 'asc'
      }
    });

    res.json({
      success: true,
      count: products.length,
      products
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
