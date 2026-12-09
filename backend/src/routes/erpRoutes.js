
const express = require('express');
const { PrismaClient } = require('@prisma/client');
const requireAdmin = require('../middleware/authMiddleware');

const router = express.Router();
const prisma = new PrismaClient();

// Toutes les routes ERP nécessitent un Admin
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

// =====================================
// Helpers
// =====================================

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function isValidId(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0;
}

const STOCK_ITEM_TYPES = ['RAW_MATERIAL', 'FINISHED'];
const STOCK_MOVEMENT_TYPES = ['IN', 'OUT', 'ADJUST'];
const INVOICE_STATUSES = ['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'];
const PAYMENT_METHODS = ['CASH', 'CARD', 'TRANSFER', 'CHEQUE'];

// =====================================
// STOCK & INVENTAIRE
// =====================================

// GET /api/admin/erp/stock
router.get('/stock', async (req, res, next) => {
  try {
    const { search = '', type = 'ALL' } = req.query;
    const term = String(search).trim().toLowerCase();

    const where = {};

    if (STOCK_ITEM_TYPES.includes(type)) {
      where.type = type;
    }

    if (term) {
      where.OR = [
        { name: { contains: term } },
        { sku: { contains: term } }
      ];
    }

    const items = await prisma.stockItem.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        product: { select: { id: true, name: true } }
      }
    });

    // Filtre "low stock" calculé côté application
    const { lowOnly } = req.query;

    const result =
      String(lowOnly) === 'true'
        ? items.filter(item => item.quantity <= item.minQuantity)
        : items;

    res.json({
      success: true,
      count: result.length,
      items: result
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/erp/stock
router.post('/stock', async (req, res, next) => {
  try {
    const {
      name,
      sku,
      type = 'RAW_MATERIAL',
      unit = 'unité',
      quantity = 0,
      minQuantity = 0,
      unitCost = 0,
      productId
    } = req.body;

    if (!name || String(name).trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Le nom de l'article est obligatoire."
      });
    }

    if (!STOCK_ITEM_TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type d'article invalide."
      });
    }

    if (productId != null && !isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Produit associé invalide.'
      });
    }

    const item = await prisma.stockItem.create({
      data: {
        name: String(name).trim(),
        sku: sku ? String(sku).trim() : null,
        type,
        unit: String(unit || 'unité').trim(),
        quantity: toNumber(quantity),
        minQuantity: toNumber(minQuantity),
        unitCost: toNumber(unitCost),
        productId: productId != null ? Number(productId) : null
      }
    });

    res.status(201).json({
      success: true,
      message: 'Article de stock créé.',
      item
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Ce SKU ou ce produit est déjà associé à un article.'
      });
    }
    next(error);
  }
});

// PATCH /api/admin/erp/stock/:id
router.patch('/stock/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    const current = await prisma.stockItem.findUnique({ where: { id } });

    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'Article introuvable.'
      });
    }

    const {
      name,
      sku,
      type,
      unit,
      minQuantity,
      unitCost
    } = req.body;

    const data = {};

    if (name !== undefined) data.name = String(name).trim();
    if (sku !== undefined) data.sku = sku ? String(sku).trim() : null;
    if (unit !== undefined) data.unit = String(unit).trim();

    if (type !== undefined) {
      if (!STOCK_ITEM_TYPES.includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Type d'article invalide."
        });
      }
      data.type = type;
    }

    if (minQuantity !== undefined) data.minQuantity = toNumber(minQuantity);
    if (unitCost !== undefined) data.unitCost = toNumber(unitCost);

    const item = await prisma.stockItem.update({
      where: { id },
      data
    });

    res.json({
      success: true,
      message: 'Article mis à jour.',
      item
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Ce SKU est déjà utilisé.'
      });
    }
    next(error);
  }
});

// DELETE /api/admin/erp/stock/:id
router.delete('/stock/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    await prisma.stockItem.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Article supprimé.'
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Article introuvable.'
      });
    }
    next(error);
  }
});

// GET /api/admin/erp/stock/:id/movements
router.get('/stock/:id/movements', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    const movements = await prisma.stockMovement.findMany({
      where: { stockItemId: id },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    res.json({
      success: true,
      count: movements.length,
      movements
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/erp/stock/:id/movements
router.post('/stock/:id/movements', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    const { type, quantity, reason } = req.body;

    if (!STOCK_MOVEMENT_TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type de mouvement invalide.'
      });
    }

    const qty = toNumber(quantity);

    if (qty < 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantité invalide.'
      });
    }

    const current = await prisma.stockItem.findUnique({ where: { id } });

    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'Article introuvable.'
      });
    }

    let delta = 0;

    if (type === 'IN') delta = qty;
    else if (type === 'OUT') delta = -qty;
    else if (type === 'ADJUST') delta = qty - current.quantity;

    const newQuantity = current.quantity + delta;

    if (newQuantity < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock insuffisant pour ce mouvement.'
      });
    }

    const [movement, item] = await prisma.$transaction([
      prisma.stockMovement.create({
        data: {
          stockItemId: id,
          type,
          quantity: delta,
          reason: reason ? String(reason).trim() : null
        }
      }),
      prisma.stockItem.update({
        where: { id },
        data: { quantity: newQuantity }
      })
    ]);

    res.status(201).json({
      success: true,
      message: 'Mouvement enregistré.',
      movement,
      item
    });
  } catch (error) {
    next(error);
  }
});

// =====================================
// FACTURATION & PAIEMENTS
// =====================================

async function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const prefix = `FAC-${year}-`;

  const count = await prisma.invoice.count({
    where: { number: { startsWith: prefix } }
  });

  const next = String(count + 1).padStart(4, '0');
  return `${prefix}${next}`;
}

// GET /api/admin/erp/invoices
router.get('/invoices', async (req, res, next) => {
  try {
    const { search = '', status = 'ALL' } = req.query;
    const term = String(search).trim().toLowerCase();

    const where = {};

    if (INVOICE_STATUSES.includes(status)) {
      where.status = status;
    }

    const invoices = await prisma.invoice.findMany({
      where,
      orderBy: { issuedAt: 'desc' },
      include: {
        items: true,
        payments: true
      }
    });

    const enriched = invoices.map(invoice => {
      const paid = invoice.payments.reduce(
        (sum, p) => sum + p.amount,
        0
      );
      return {
        ...invoice,
        paid,
        balance: invoice.total - paid
      };
    });

    const filtered = term
      ? enriched.filter(
          inv =>
            inv.number.toLowerCase().includes(term) ||
            inv.customerName.toLowerCase().includes(term) ||
            (inv.customerEmail || '').toLowerCase().includes(term)
        )
      : enriched;

    res.json({
      success: true,
      count: filtered.length,
      invoices: filtered
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/erp/invoices/:id
router.get('/invoices/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        items: true,
        payments: { orderBy: { paidAt: 'desc' } }
      }
    });

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Facture introuvable.'
      });
    }

    const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);

    res.json({
      success: true,
      invoice: { ...invoice, paid, balance: invoice.total - paid }
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/erp/invoices
router.post('/invoices', async (req, res, next) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      items = [],
      taxRate = 0,
      dueAt,
      notes,
      userId,
      orderId,
      status = 'DRAFT'
    } = req.body;

    if (!customerName || String(customerName).trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Le nom du client est obligatoire.'
      });
    }

    if (!INVOICE_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut de facture invalide.'
      });
    }

    const cleanItems = (Array.isArray(items) ? items : [])
      .map(item => {
        const quantity = toNumber(item.quantity, 1);
        const unitPrice = toNumber(item.unitPrice, 0);
        return {
          description: String(item.description || 'Article').trim(),
          quantity,
          unitPrice,
          total: Number((quantity * unitPrice).toFixed(2))
        };
      })
      .filter(item => item.quantity > 0);

    if (cleanItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Au moins une ligne de facture est requise.'
      });
    }

    const subtotal = cleanItems.reduce((s, i) => s + i.total, 0);
    const rate = toNumber(taxRate, 0);
    const taxAmount = Number((subtotal * (rate / 100)).toFixed(2));
    const total = Number((subtotal + taxAmount).toFixed(2));

    const number = await generateInvoiceNumber();

    const invoice = await prisma.invoice.create({
      data: {
        number,
        customerName: String(customerName).trim(),
        customerEmail: customerEmail ? String(customerEmail).trim() : null,
        customerPhone: customerPhone ? String(customerPhone).trim() : null,
        subtotal,
        taxRate: rate,
        taxAmount,
        total,
        status,
        dueAt: dueAt ? new Date(dueAt) : null,
        notes: notes ? String(notes).trim() : null,
        userId: userId != null && isValidId(userId) ? Number(userId) : null,
        orderId: orderId != null && isValidId(orderId) ? Number(orderId) : null,
        items: { create: cleanItems }
      },
      include: { items: true }
    });

    res.status(201).json({
      success: true,
      message: 'Facture créée.',
      invoice
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Une facture existe déjà pour cette commande.'
      });
    }
    next(error);
  }
});

// PATCH /api/admin/erp/invoices/:id/status
router.patch('/invoices/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    if (!INVOICE_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut de facture invalide.'
      });
    }

    const invoice = await prisma.invoice.update({
      where: { id },
      data: { status }
    });

    res.json({
      success: true,
      message: 'Statut de facture mis à jour.',
      invoice
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Facture introuvable.'
      });
    }
    next(error);
  }
});

// DELETE /api/admin/erp/invoices/:id
router.delete('/invoices/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    await prisma.invoice.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Facture supprimée.'
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Facture introuvable.'
      });
    }
    next(error);
  }
});

// POST /api/admin/erp/invoices/:id/payments
router.post('/invoices/:id/payments', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { amount, method = 'CASH', reference, note } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    if (!PAYMENT_METHODS.includes(method)) {
      return res.status(400).json({
        success: false,
        message: 'Moyen de paiement invalide.'
      });
    }

    const value = toNumber(amount);

    if (value <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Montant de paiement invalide.'
      });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { payments: true }
    });

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Facture introuvable.'
      });
    }

    const alreadyPaid = invoice.payments.reduce((s, p) => s + p.amount, 0);
    const newPaid = alreadyPaid + value;

    const updatedStatus =
      newPaid >= invoice.total && invoice.status !== 'CANCELLED'
        ? 'PAID'
        : invoice.status;

    await prisma.$transaction([
      prisma.payment.create({
        data: {
          invoiceId: id,
          amount: value,
          method,
          reference: reference ? String(reference).trim() : null,
          note: note ? String(note).trim() : null
        }
      }),
      prisma.invoice.update({
        where: { id },
        data: { status: updatedStatus }
      })
    ]);

    res.status(201).json({
      success: true,
      message: 'Paiement enregistré.',
      paid: newPaid,
      balance: invoice.total - newPaid,
      status: updatedStatus
    });
  } catch (error) {
    next(error);
  }
});

// =====================================
// CLIENTS & CRM
// =====================================

// GET /api/admin/erp/customers
router.get('/customers', async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const term = String(search).trim().toLowerCase();

    const customers = await prisma.user.findMany({
      where: { role: 'CUSTOMER' },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { orders: true } },
        orders: {
          where: { status: { not: 'CANCELLED' } },
          select: { total: true, createdAt: true }
        }
      }
    });

    const enriched = customers.map(customer => {
      const totalSpent = customer.orders.reduce(
        (sum, o) => sum + o.total,
        0
      );

      const lastOrder = customer.orders
        .map(o => o.createdAt)
        .sort((a, b) => b.getTime() - a.getTime())[0] || null;

      return {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        isActive: customer.isActive,
        notes: customer.notes,
        createdAt: customer.createdAt,
        ordersCount: customer._count.orders,
        totalSpent,
        lastOrderAt: lastOrder
      };
    });

    const filtered = term
      ? enriched.filter(
          c =>
            c.name.toLowerCase().includes(term) ||
            c.email.toLowerCase().includes(term) ||
            (c.phone || '').includes(term)
        )
      : enriched;

    res.json({
      success: true,
      count: filtered.length,
      customers: filtered
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/erp/customers/:id
router.get('/customers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    const customer = await prisma.user.findUnique({
      where: { id },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          include: {
            items: {
              include: {
                product: { select: { id: true, name: true } }
              }
            }
          }
        },
        invoices: {
          orderBy: { issuedAt: 'desc' },
          select: {
            id: true,
            number: true,
            total: true,
            status: true,
            issuedAt: true
          }
        }
      }
    });

    if (!customer || customer.role !== 'CUSTOMER') {
      return res.status(404).json({
        success: false,
        message: 'Client introuvable.'
      });
    }

    const { password, ...safe } = customer;

    res.json({ success: true, customer: safe });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admin/erp/customers/:id
router.patch('/customers/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant invalide.'
      });
    }

    const { phone, notes, isActive } = req.body;

    const data = {};
    if (phone !== undefined) data.phone = phone ? String(phone).trim() : null;
    if (notes !== undefined) data.notes = notes ? String(notes).trim() : null;
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    const customer = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        notes: true,
        isActive: true
      }
    });

    res.json({
      success: true,
      message: 'Fiche client mise à jour.',
      customer
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Client introuvable.'
      });
    }
    next(error);
  }
});

// =====================================
// RAPPORTS & ANALYTICS
// =====================================

// GET /api/admin/erp/reports/summary
router.get('/reports/summary', async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      select: { total: true, status: true, createdAt: true }
    });

    const validOrders = orders.filter(o => o.status !== 'CANCELLED');
    const revenue = validOrders.reduce((s, o) => s + o.total, 0);
    const ordersCount = validOrders.length;
    const aov = ordersCount > 0 ? revenue / ordersCount : 0;

    const invoices = await prisma.invoice.findMany({
      include: { payments: true }
    });

    let paidRevenue = 0;
    let unpaidAmount = 0;

    invoices.forEach(inv => {
      if (inv.status === 'CANCELLED') return;
      const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
      paidRevenue += paid;
      unpaidAmount += Math.max(inv.total - paid, 0);
    });

    const stockItems = await prisma.stockItem.findMany({
      select: { quantity: true, minQuantity: true, unitCost: true }
    });

    const lowStockCount = stockItems.filter(
      i => i.quantity <= i.minQuantity
    ).length;

    const stockValue = stockItems.reduce(
      (s, i) => s + i.quantity * i.unitCost,
      0
    );

    const customerCount = await prisma.user.count({
      where: { role: 'CUSTOMER' }
    });

    res.json({
      success: true,
      summary: {
        revenue: Number(revenue.toFixed(2)),
        ordersCount,
        averageOrderValue: Number(aov.toFixed(2)),
        paidRevenue: Number(paidRevenue.toFixed(2)),
        unpaidAmount: Number(unpaidAmount.toFixed(2)),
        invoicesCount: invoices.length,
        lowStockCount,
        stockValue: Number(stockValue.toFixed(2)),
        customerCount
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/erp/reports/sales-by-category
router.get('/reports/sales-by-category', async (req, res, next) => {
  try {
    const orderItems = await prisma.orderItem.findMany({
      where: { order: { status: { not: 'CANCELLED' } } },
      include: {
        product: {
          select: {
            category: { select: { id: true, name: true } }
          }
        }
      }
    });

    const map = new Map();

    orderItems.forEach(item => {
      const category = item.product.category;
      const key = category ? category.name : 'Sans catégorie';
      const current = map.get(key) || { category: key, quantity: 0, revenue: 0 };
      current.quantity += item.quantity;
      current.revenue += item.quantity * item.price;
      map.set(key, current);
    });

    const data = Array.from(map.values())
      .map(d => ({ ...d, revenue: Number(d.revenue.toFixed(2)) }))
      .sort((a, b) => b.revenue - a.revenue);

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/erp/reports/top-products
router.get('/reports/top-products', async (req, res, next) => {
  try {
    const orderItems = await prisma.orderItem.findMany({
      where: { order: { status: { not: 'CANCELLED' } } },
      include: {
        product: { select: { id: true, name: true, image: true } }
      }
    });

    const map = new Map();

    orderItems.forEach(item => {
      const key = item.productId;
      const current = map.get(key) || {
        productId: key,
        name: item.product.name,
        image: item.product.image,
        quantity: 0,
        revenue: 0
      };
      current.quantity += item.quantity;
      current.revenue += item.quantity * item.price;
      map.set(key, current);
    });

    const data = Array.from(map.values())
      .map(d => ({ ...d, revenue: Number(d.revenue.toFixed(2)) }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/erp/reports/monthly-sales
router.get('/reports/monthly-sales', async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { status: { not: 'CANCELLED' } },
      select: { total: true, createdAt: true }
    });

    const now = new Date();
    const months = [];

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('fr-FR', {
          month: 'short',
          year: '2-digit'
        }),
        revenue: 0,
        orders: 0
      });
    }

    orders.forEach(order => {
      const d = new Date(order.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const month = months.find(m => m.key === key);
      if (month) {
        month.revenue += order.total;
        month.orders += 1;
      }
    });

    const data = months.map(m => ({
      label: m.label,
      revenue: Number(m.revenue.toFixed(2)),
      orders: m.orders
    }));

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
