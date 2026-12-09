
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET manquant ou trop court.');
  }

  return secret;
}

function createToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      role: user.role
    },
    getJwtSecret(),
    {
      expiresIn: '2h',
      algorithm: 'HS256'
    }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

// INSCRIPTION CLIENT
// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs sont obligatoires.'
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (
      cleanName.length > 100 ||
      cleanEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Nom ou email invalide.'
      });
    }

    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe doit contenir entre 8 et 72 caractères.'
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: cleanEmail }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Cet email est déjà utilisé.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        password: hashedPassword,
        role: 'CUSTOMER'
      }
    });

    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: 'Compte créé avec succès.',
      token,
      user: publicUser(user)
    });

  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'Cet email est déjà utilisé.'
      });
    }

    console.error('Erreur inscription :', error);

    return res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur.'
    });
  }
});

// CONNEXION CLIENT + ADMIN
// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Email et mot de passe obligatoires.'
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase()
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants incorrects.'
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      user.password
    );

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants incorrects.'
      });
    }

    const token = createToken(user);

    return res.json({
      success: true,
      message: 'Connexion réussie.',
      token,
      user: publicUser(user),

      // Compatibilité avec le frontend Admin existant
      ...(user.role === 'ADMIN'
        ? { admin: publicUser(user) }
        : {})
    });

  } catch (error) {
    console.error('Erreur connexion :', error);

    return res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur.'
    });
  }
});

// PROFIL DE L'UTILISATEUR CONNECTÉ
// GET /api/auth/me
router.get('/me', async (req, res) => {
  try {
    const authorization = req.headers.authorization || '';

    if (!authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentification requise.'
      });
    }

    const token = authorization.slice(7);

    const decoded = jwt.verify(
      token,
      getJwtSecret(),
      { algorithms: ['HS256'] }
    );

    if (
      typeof decoded !== 'object' ||
      !Number.isInteger(decoded.userId)
    ) {
      return res.status(401).json({
        success: false,
        message: 'Token invalide.'
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user || user.role !== decoded.role) {
      return res.status(401).json({
        success: false,
        message: 'Session invalide.'
      });
    }

    return res.json({
      success: true,
      user: publicUser(user)
    });

  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'NotBeforeError'
    ) {
      return res.status(401).json({
        success: false,
        message: 'Session expirée ou invalide.'
      });
    }

    console.error('Erreur profil :', error);

    return res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur.'
    });
  }
});

module.exports = router;
