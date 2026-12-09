
const express = require('express');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

// Vérification du token client
function requireClient(req, res, next) {
  const authorization = req.headers.authorization || '';

  if (!authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Connexion requise.'
    });
  }

  const token = authorization.slice(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    if (decoded.role !== 'CUSTOMER' || !Number.isInteger(decoded.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Accès réservé aux clients.'
      });
    }

    req.clientId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Session invalide ou expirée.'
    });
  }
}

// GET /api/client/orders
router.get('/orders', requireClient, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        userId: req.clientId
      },
      orderBy: {
        createdAt: 'desc'
      },
      select: {
        id: true,
        total: true,
        status: true,
        createdAt: true,
        paymentMethod: true,
        items: {
          select: {
            id: true,
            quantity: true,
            price: true,
            product: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        }
      }
    });

    return res.json({
      success: true,
      orders
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
