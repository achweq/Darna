
const express = require('express');
const { PrismaClient } = require('@prisma/client');
const requireAdmin = require('../middleware/authMiddleware');

const router = express.Router();
const prisma = new PrismaClient();

// Toutes les routes suivantes nécessitent un Admin
router.use(requireAdmin);

// Vérifier que le compte Admin existe toujours
router.use(async (req, res, next) => {
  try {
    const admin = await prisma.user.findUnique({
      where: { id: req.admin.id },
      select: { id: true, role: true }
    });

    if (!admin || admin.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Accès administrateur refusé.'
      });
    }

    next();
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/orders
router.get('/orders', async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        items: {
          include: {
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

    res.json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    next(error);
  }
});

const allowedStatuses = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'DELIVERED',
  'CANCELLED'
];

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de commande invalide.'
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut de commande invalide.'
      });
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!existingOrder) {
      return res.status(404).json({
        success: false,
        message: 'Commande introuvable.'
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: { status }
    });

    res.json({
      success: true,
      message: 'Statut mis à jour avec succès.',
      order: updatedOrder
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
