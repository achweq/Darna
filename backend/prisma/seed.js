
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Génère une URL d'image fiable et pertinente pour chaque spécialité tunisienne.
function productImage(prompt) {
  return (
    'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=' +
    encodeURIComponent(prompt) +
    '&image_size=square_hd'
  );
}

// CATÉGORIES
const categoryNames = [
  'Pâtisseries traditionnelles',
  'Biscuits & Douceurs',
  'Spécialités saisonnières'
];

// CATALOGUE — SPÉCIALITÉS TUNISIENNES (prix en dinars tunisiens)
const products = [
  // PÂTISSERIES TRADITIONNELLES
  {
    name: 'Makroudh tunisien',
    description:
      'Le célèbre makroudh de Kairouan, à la datte et à la semoule, doré et fondant sous une fine pellicule de miel.',
    price: 1.5,
    category: 'Pâtisseries traditionnelles',
    image: productImage(
      'close up of Tunisian makroudh date and semolina diamond pastries glazed with honey, golden brown, on a rustic ceramic plate, traditional North African sweets, professional food photography'
    )
  },
  {
    name: 'Baklawa tunisienne',
    description:
      'Fines feuilles de malsouka garnies d’amandes et de miel, découpées en losanges dorés et parsemées de fruits secs.',
    price: 2.5,
    category: 'Pâtisseries traditionnelles',
    image: productImage(
      'Tunisian baklawa layered filo pastry with almonds and honey, diamond shaped pieces with pistachio garnish on an ornate brass tray, traditional Tunisian sweets, food photography'
    )
  },
  {
    name: 'Kaak Warka',
    description:
      'Anneau traditionnel tunisien fourré d’une pâte d’amande parfumée à l’eau de rose, légèrement enrobé de sucre glace.',
    price: 2,
    category: 'Pâtisseries traditionnelles',
    image: productImage(
      'Tunisian kaak warka ring shaped almond pastry covered in powdered sugar, white ring biscuits, traditional Tunisian sweets, food photography'
    )
  },
  {
    name: 'Samsa tunisienne',
    description:
      'Triangle croustillant de feuilles de malsouka fourré d’amandes grillées et de sésame, nappé de miel.',
    price: 1.8,
    category: 'Pâtisseries traditionnelles',
    image: productImage(
      'Tunisian samsa triangular fried pastry filled with almonds and sesame glazed with honey, golden triangles, traditional North African sweets, food photography'
    )
  },
  {
    name: 'Mlabes',
    description:
      'Petits chaussons moelleux à la pâte d’amande délicatement parfumée, saupoudrés de sucre.',
    price: 1.5,
    category: 'Pâtisseries traditionnelles',
    image: productImage(
      'Tunisian mlabes small almond paste half moon pastries dusted with sugar, pale golden, traditional Tunisian sweets on a plate, food photography'
    )
  },
  {
    name: 'Mchewek',
    description:
      'Petit four traditionnel aux amandes et aux noix, surmonté d’une touche de sucre glace.',
    price: 1.6,
    category: 'Pâtisseries traditionnelles',
    image: productImage(
      'Tunisian mchewek almond and walnut small cookies topped with powdered sugar and a nut, beige color, traditional North African sweets, food photography'
    )
  },
  {
    name: 'Debla',
    description:
      'Pâtisserie en spirale croustillante, enrobée de miel et d’amandes concassées.',
    price: 1.5,
    category: 'Pâtisseries traditionnelles',
    image: productImage(
      'Tunisian debla spiral fried pastry coated in honey and crushed almonds, coiled golden sweet, traditional sweets on a plate, food photography'
    )
  },

  // BISCUITS & DOUCEURS
  {
    name: 'Ghraiba homs',
    description:
      'Biscuit fondant à base de pois chiches, enrobé de sucre glace, qui fond délicatement en bouche.',
    price: 1.2,
    category: 'Biscuits & Douceurs',
    image: productImage(
      'Tunisian ghraiba chickpea flour shortbread cookies covered with powdered sugar, round pale cookies, traditional Tunisian biscuits, food photography'
    )
  },
  {
    name: 'Ghraiba droô',
    description:
      'Sablé traditionnel au sorgho, délicatement parfumé et légèrement doré.',
    price: 1.5,
    category: 'Biscuits & Douceurs',
    image: productImage(
      'Tunisian ghraiba sorghum shortbread round cookies golden brown, traditional North African biscuits on a plate, food photography'
    )
  },
  {
    name: 'Yoyo tunisien',
    description:
      'Beignet moelleux tunisien, doré à la friture puis généreusement trempé dans le miel.',
    price: 1.3,
    category: 'Biscuits & Douceurs',
    image: productImage(
      'Tunisian yoyo fried dough balls soaked in honey, golden orange color, traditional Tunisian sweets piled on a plate, food photography'
    )
  },
  {
    name: 'Zlabia',
    description:
      'Pâtisserie dorée au sirop, croustillante à l’extérieur et fondante à l’intérieur.',
    price: 1,
    category: 'Biscuits & Douceurs',
    image: productImage(
      'Tunisian zlabia orange fried syrupy sweet pretzels dripping honey, sticky golden, traditional North African sweets, food photography'
    )
  },
  {
    name: 'Griwech',
    description:
      'Couronnes croustillantes tressées, enrobées de miel et parsemées de sésame.',
    price: 1.4,
    category: 'Biscuits & Douceurs',
    image: productImage(
      'Tunisian griwech honey sesame fried pastry braids, golden plaited cookies coated in honey and sesame, traditional sweets, food photography'
    )
  },
  {
    name: 'Béchkoutou',
    description:
      'Biscuit roulé traditionnel, léger et sablé, parfait pour accompagner un café.',
    price: 1,
    category: 'Biscuits & Douceurs',
    image: productImage(
      'Tunisian bechkoutou rolled sponge biscuits, pale cylindrical cookies, traditional Tunisian coffee biscuits on a plate, food photography'
    )
  },
  {
    name: 'Halkoum tunisien',
    description:
      'Tendres cubes de loukoum parfumés, saupoudrés de sucre glace.',
    price: 1.2,
    category: 'Biscuits & Douceurs',
    image: productImage(
      'Tunisian halkoum turkish delight soft cubes dusted with powdered sugar, pastel colored sweets on a plate, North African sweets, food photography'
    )
  },

  // SPÉCIALITÉS SAISONNIÈRES
  {
    name: 'Assida Zgougou',
    description:
      'Grande spécialité de la fête du Mouled : crème onctueuse aux graines de pin d’Alep (zgougou), garnie de fruits secs.',
    price: 9,
    category: 'Spécialités saisonnières',
    image: productImage(
      'Tunisian assidat zgougou creamy pine nut pudding in a white bowl topped with dried fruits, almonds and pistachios, traditional Tunisian dessert, food photography'
    )
  },
  {
    name: 'Ftair Zgougou',
    description:
      'Galette festive garnie de crème de zgougou et de fruits secs, servie pendant la saison du Mouled.',
    price: 2,
    category: 'Spécialités saisonnières',
    image: productImage(
      'Tunisian ftair zgougou round flat pastry topped with pine nut cream and dried fruits, traditional Tunisian festive sweet, food photography'
    )
  },
  {
    name: 'Bambalouni',
    description:
      'Beignet tunisien moelleux et doré, légèrement saupoudré de sucre, à savourer bien chaud.',
    price: 1.5,
    category: 'Spécialités saisonnières',
    image: productImage(
      'Tunisian bambalouni deep fried doughnut covered in sugar, golden round beignets, traditional Tunisian street food, food photography'
    )
  },
  {
    name: 'Assidat Zmila',
    description:
      'Douceur de célébration à base de semoule grillée et de fruits secs, préparée pour les grandes occasions.',
    price: 7,
    category: 'Spécialités saisonnières',
    image: productImage(
      'Tunisian assidat zmila roasted semolina dessert topped with nuts and honey, traditional Tunisian celebration sweet in a bowl, food photography'
    )
  }
];

async function main() {
  // 1. CRÉATION / MISE À JOUR DES CATÉGORIES
  const categories = {};

  for (const name of categoryNames) {
    categories[name] = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }

  const newCategoryIds = Object.values(categories).map(c => c.id);

  // 2. REMPLACEMENT DU CATALOGUE
  //    On met à jour les produits existants "en place" (par ordre d'id) afin de
  //    préserver les commandes passées, puis on crée ceux qui manquent.
  const existingProducts = await prisma.product.findMany({
    orderBy: { id: 'asc' }
  });

  let updated = 0;
  let created = 0;

  for (let i = 0; i < products.length; i++) {
    const item = products[i];

    const data = {
      name: item.name,
      description: item.description,
      price: item.price,
      image: item.image,
      available: true,
      categoryId: categories[item.category].id
    };

    if (existingProducts[i]) {
      await prisma.product.update({
        where: { id: existingProducts[i].id },
        data
      });
      updated++;
    } else {
      await prisma.product.create({ data });
      created++;
    }
  }

  // Produits résiduels éventuels (si la base en contenait davantage)
  const surplus = existingProducts.slice(products.length);

  for (const product of surplus) {
    try {
      await prisma.product.delete({ where: { id: product.id } });
    } catch (error) {
      // Produit référencé par une commande : on le rend indisponible
      await prisma.product.update({
        where: { id: product.id },
        data: { available: false }
      });
    }
  }

  // 3. NETTOYAGE DES ANCIENNES CATÉGORIES DEVENUES INUTILES
  await prisma.category.deleteMany({
    where: { id: { notIn: newCategoryIds } }
  });

  // 4. MISE À JOUR DE L'IDENTITÉ DE L'ADMINISTRATEUR
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@darnamarket.local';

  const admin = await prisma.user.findFirst({
    where: { role: 'ADMIN' }
  });

  if (admin) {
    const emailTaken = await prisma.user.findUnique({
      where: { email: adminEmail }
    });

    await prisma.user.update({
      where: { id: admin.id },
      data: {
        name: 'DarnaMarket Admin',
        ...(emailTaken && emailTaken.id !== admin.id
          ? {}
          : { email: adminEmail })
      }
    });
  }

  // 5. STOCK & INVENTAIRE (ERP) — matières premières + produits finis
  const rawMaterials = [
    { name: 'Semoule fine', sku: 'MP-SEMOULE', unit: 'kg', quantity: 40, minQuantity: 10, unitCost: 2.2 },
    { name: 'Farine', sku: 'MP-FARINE', unit: 'kg', quantity: 35, minQuantity: 10, unitCost: 1.8 },
    { name: 'Dattes Deglet Nour', sku: 'MP-DATTES', unit: 'kg', quantity: 18, minQuantity: 6, unitCost: 9.5 },
    { name: 'Amandes', sku: 'MP-AMANDES', unit: 'kg', quantity: 12, minQuantity: 5, unitCost: 18 },
    { name: 'Miel', sku: 'MP-MIEL', unit: 'L', quantity: 15, minQuantity: 5, unitCost: 16 },
    { name: 'Sucre', sku: 'MP-SUCRE', unit: 'kg', quantity: 30, minQuantity: 10, unitCost: 1.6 },
    { name: 'Beurre', sku: 'MP-BEURRE', unit: 'kg', quantity: 8, minQuantity: 4, unitCost: 22 },
    { name: 'Feuilles de malsouka', sku: 'MP-MALSOUKA', unit: 'paquet', quantity: 25, minQuantity: 8, unitCost: 3.5 },
    { name: 'Eau de rose', sku: 'MP-EAUROSE', unit: 'L', quantity: 6, minQuantity: 2, unitCost: 12 },
    { name: 'Sésame', sku: 'MP-SESAME', unit: 'kg', quantity: 7, minQuantity: 3, unitCost: 11 },
    { name: 'Pistache', sku: 'MP-PISTACHE', unit: 'kg', quantity: 4, minQuantity: 3, unitCost: 32 },
    { name: 'Graines de zgougou', sku: 'MP-ZGOUGOU', unit: 'kg', quantity: 3, minQuantity: 4, unitCost: 45 },
    { name: 'Huile de friture', sku: 'MP-HUILE', unit: 'L', quantity: 20, minQuantity: 8, unitCost: 2.8 },
    { name: 'Levure', sku: 'MP-LEVURE', unit: 'kg', quantity: 5, minQuantity: 2, unitCost: 4 }
  ];

  for (const raw of rawMaterials) {
    await prisma.stockItem.upsert({
      where: { sku: raw.sku },
      update: {},
      create: { ...raw, type: 'RAW_MATERIAL' }
    });
  }

  // Produits finis : un article de stock par produit du catalogue
  const allProducts = await prisma.product.findMany({
    orderBy: { id: 'asc' }
  });

  let stockCreated = 0;

  for (const product of allProducts) {
    const existingStock = await prisma.stockItem.findUnique({
      where: { productId: product.id }
    });

    if (existingStock) continue;

    await prisma.stockItem.create({
      data: {
        name: product.name,
        type: 'FINISHED',
        unit: 'pièce',
        quantity: 30,
        minQuantity: 10,
        unitCost: Number((product.price * 0.55).toFixed(2)),
        productId: product.id
      }
    });

    stockCreated++;
  }

  console.log(
    `${rawMaterials.length} matières premières, ${stockCreated} produits finis en stock.`
  );

  console.log(`${updated} produits mis à jour, ${created} créés.`);
  console.log('Catalogue DarnaMarket prêt !');
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
