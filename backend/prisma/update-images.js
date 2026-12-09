
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const images = {
  'Chocolate Cake':
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800',

  'Strawberry Cake':
    'https://images.unsplash.com/photo-1464305795204-6f5bbfc7fb81?w=800',

  'Cheesecake':
    'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=800',

  'Red Velvet':
    'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=800',

  'Gâteau Pistache':
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800',

  'Forêt Noire':
    'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=800',

  'Macarons':
    'https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=800',

  'Macarons Framboise':
    'https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=800',

  'Macarons Pistache':
    'https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=800',

  'Vanilla Cupcakes':
    'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=800',

  'Chocolate Brownie':
    'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=800',

  'Éclair Chocolat':
    'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=800',

  'Mille-feuille':
    'https://images.unsplash.com/photo-1464305795204-6f5bbfc7fb81?w=800',

  'Tiramisu':
    'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=800',

  'Cookies Chocolat':
    'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800',

  'Cookies Noisette':
    'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800',

  'Tarte Citron':
    'https://images.unsplash.com/photo-1464305795204-6f5bbfc7fb81?w=800',

  'Tarte aux Fraises':
    'https://images.unsplash.com/photo-1464305795204-6f5bbfc7fb81?w=800'
};

async function main() {
  let updated = 0;

  for (const [name, image] of Object.entries(images)) {
    const result = await prisma.product.updateMany({
      where: { name },
      data: { image }
    });

    updated += result.count;
  }

  console.log(`${updated} produits mis à jour.`);
  console.log('Images DarnaMarket actualisées !');
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
