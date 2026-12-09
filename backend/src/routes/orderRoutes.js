
const express = require('express');
const prisma = require('../config/prisma');

const router = express.Router();

// POST /api/orders
router.post('/', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      address,
      city,
      governorate,
      postalCode,
      paymentMethod,
      items
    } = req.body;

    // Vérification des informations client
    if (
      !firstName || !lastName || !email ||
      !phone || !address || !city || !governorate
    ) {
      return res.status(400).json({
        success: false,
        message: 'Informations client incomplètes.'
      });
    }

    if (paymentMethod !== 'cash') {
      return res.status(400).json({
        success: false,
        message: 'Seul le paiement à la livraison est disponible.'
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Le panier est vide.'
      });
    }

    // Vérifier les produits et quantités
    const quantities = new Map();

    for (const item of items) {
      if (
        !Number.isInteger(item.productId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: 'Produit ou quantité invalide.'
        });
      }

      quantities.set(
        item.productId,
        (quantities.get(item.productId) || 0) + item.quantity
      );
    }

    const productIds = [...quantities.keys()];

    // Lire les vrais prix depuis SQLite
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        available: true
      }
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Un produit est introuvable ou indisponible.'
      });
    }

    // Calculer le total côté serveur
    const orderItems = products.map(product => ({
      productId: product.id,
      quantity: quantities.get(product.id),
      price: product.price
    }));

    const total = Math.round(
      orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      ) * 100
    ) / 100;

    // Enregistrer la commande et ses produits
    const order = await prisma.order.create({
      data: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        governorate: governorate.trim(),
        postalCode: postalCode?.trim() || null,
        paymentMethod: 'cash',
        total,
        status: 'PENDING',
        items: {
          create: orderItems
        }
      },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Commande enregistrée avec succès !',
      order
    });

  } catch (error) {
    console.error('Erreur création commande :', error);

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la commande.'
    });
  }
});

module.exports = router;
