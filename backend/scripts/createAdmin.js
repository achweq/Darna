
require('dotenv').config();

const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password || password.length < 12) {
      throw new Error(
        'Définissez ADMIN_EMAIL et ADMIN_PASSWORD (12 caractères minimum) dans .env'
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      console.log(
        'Un utilisateur possède déjà cet email. Aucun compte modifié.'
      );
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await prisma.user.create({
      data: {
        name: 'DarnaMarket Admin',
        email,
        password: hashedPassword,
        role: 'ADMIN'
      }
    });

    console.log('Compte administrateur créé !');
    console.log('ID :', admin.id);
    console.log('Email :', admin.email);
    console.log('Rôle :', admin.role);

  } catch (error) {
    console.error('Erreur création Admin :', error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
