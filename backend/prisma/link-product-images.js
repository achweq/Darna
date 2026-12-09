
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const productImages = {
  'Chocolate Cake': 'chocolate-cake.png',
  'Strawberry Cake': 'strawberry-cake.png',
  'Cheesecake': 'cheesecake.png',
  'Red Velvet': 'red-velvet.png',
  'Gâteau Pistache': 'gateau-pistache.png',
  'Forêt Noire': 'foret-noire.png',
  'Macarons': 'macarons.png',
  'Macarons Framboise': 'macarons-framboise.png',
  'Macarons Pistache': 'macarons-pistache.png',
  'Vanilla Cupcakes': 'vanilla-cupcakes.png',
  'Chocolate Brownie': 'chocolate-brownie.png',
  'Éclair Chocolat': 'eclair-chocolat.png',
  'Mille-feuille': 'mille-feuille.png',
  'Tiramisu': 'tiramisu.png',
  'Cookies Chocolat': 'cookies-chocolat.png',
  'Cookies Noisette': 'cookies-noisette.png',
  'Tarte Citron': 'tarte-citron.png',
  'Tarte aux Fraises': 'tarte-fraises.png'
};

async function main() {
  for (const [name, filename] of Object.entries(productImages)) {
    const result = await prisma.product.updateMany({
      where: { name },
      data: { image: `/images/products/${filename}` }
    });

    console.log(`${name}: ${result.count} produit(s) mis à jour`);
  }

  console.log('Toutes les images ont été traitées !');
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
