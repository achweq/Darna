
require('dotenv').config();

const orderRoutes = require('./routes/orderRoutes');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');

const productRoutes = require('./routes/productRoutes');

const app = express();

const adminRoutes = require('./routes/adminRoutes');
const erpRoutes = require('./routes/erpRoutes');
const clientRoutes = require('./routes/clientRoutes');


app.use(cors({
  origin: [
    'http://localhost:4200',
    'http://localhost:53133',
    'http://localhost:53741'
  ]
}));


app.use(express.json());

// Test du backend
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'DarnaMarket API is running!'
  });
});

// Routes des produits
app.use('/api/products', productRoutes);

app.use('/api/orders', orderRoutes);


app.use('/api/auth', authRoutes);


app.use('/api/admin/erp', erpRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/client', clientRoutes);
// Route inconnue
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Gestion des erreurs
app.use((err, req, res, next) => {
  console.error('Erreur serveur:', err);

  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

const PORT = Number(process.env.PORT) || 5000;

const server = app.listen(PORT, () => {
  console.log(`DarnaMarket server running on port ${PORT}`);
});

server.on('error', (error) => {
  console.error('Erreur de démarrage:', error);
});

server.on('close', () => {
  console.log('Le serveur HTTP a été fermé.');
});
