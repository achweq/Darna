
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const descriptions = {
  'Chocolate Cake':
    'Succombez à notre gâteau au chocolat, préparé avec une génoise moelleuse et une crème chocolatée généreuse. Sa texture fondante et son goût intense en font un dessert idéal pour les anniversaires, les fêtes ou les moments de gourmandise.',

  'Strawberry Cake':
    'Découvrez un gâteau délicat aux fraises, composé de couches moelleuses et d’une crème légère. Sa douceur fruitée apporte une touche de fraîcheur à chaque bouchée. Parfait pour les célébrations et les occasions spéciales.',

  'Macarons':
    'Découvrez notre assortiment de macarons aux couleurs délicates. Leurs coques légèrement croustillantes et leurs garnitures fondantes offrent une expérience gourmande raffinée. Idéals pour accompagner un café, partager ou offrir.',

  'Vanilla Cupcakes':
    'Laissez-vous séduire par nos cupcakes à la vanille, préparés avec une pâte tendre et surmontés d’une crème onctueuse. Leur saveur douce et leur présentation élégante en font une gourmandise parfaite pour les petites fêtes.',

  'Chocolate Brownie':
    'Savourez un brownie au chocolat à la texture dense et fondante. Son goût chocolaté généreux ravira les amateurs de desserts intenses. À déguster lors d’une pause gourmande ou à partager avec vos proches.',

  'Cheesecake':
    'Découvrez notre cheesecake crémeux, reposant sur une base biscuitée délicatement croustillante. Son équilibre entre douceur et fraîcheur en fait un dessert raffiné, idéal pour terminer un repas.',

  'Red Velvet':
    'Notre Red Velvet séduit par sa génoise rouge moelleuse, sa légère note de cacao et sa crème douce. Son apparence élégante et son goût délicat en font un choix parfait pour les anniversaires et les célébrations.',

  'Gâteau Pistache':
    'Appréciez un gâteau raffiné à la pistache, associant une génoise tendre à une crème gourmande. Sa saveur délicatement parfumée et sa texture fondante offrent une expérience idéale pour les amateurs de pistache.',

  'Forêt Noire':
    'Retrouvez le charme de la Forêt Noire avec ses couches de gâteau au chocolat, sa crème légère et ses cerises. Un grand classique de la pâtisserie, parfait pour les fêtes et les moments à partager.',

  'Macarons Framboise':
    'Craquez pour nos macarons à la framboise, aux coques délicates et au cœur fruité. Leur équilibre entre douceur et saveur acidulée apporte une touche élégante à vos pauses gourmandes.',

  'Macarons Pistache':
    'Savourez nos macarons à la pistache, caractérisés par leurs coques légèrement croustillantes et leur garniture fondante. Leur parfum délicat séduira les amateurs de pâtisseries raffinées.',

  'Éclair Chocolat':
    'Découvrez notre éclair au chocolat, préparé avec une pâte à choux légère, une garniture crémeuse au chocolat et un glaçage gourmand. Une pâtisserie classique pour une pause sucrée pleine de plaisir.',

  'Mille-feuille':
    'Laissez-vous tenter par notre mille-feuille, composé de fines couches de pâte feuilletée croustillante et de crème pâtissière à la vanille. Un dessert élégant qui associe légèreté et gourmandise.',

  'Tiramisu':
    'Savourez notre tiramisu inspiré de la tradition italienne, associant des biscuits délicatement imbibés de café, une crème mascarpone onctueuse et une touche de cacao. Un dessert doux et généreux.',

  'Cookies Chocolat':
    'Découvrez nos cookies au chocolat, dorés à l’extérieur et tendres à l’intérieur. Leurs pépites chocolatées apportent une touche de gourmandise à chaque bouchée. Parfaits pour accompagner une boisson chaude.',

  'Cookies Noisette':
    'Appréciez nos cookies aux noisettes, avec leur texture tendre et leurs notes délicatement grillées. Une gourmandise réconfortante à savourer au goûter ou à partager en famille.',

  'Tarte Citron':
    'Découvrez notre tarte au citron, associant une pâte croustillante à une crème citronnée douce et acidulée. Son équilibre de saveurs offre une touche de fraîcheur idéale en fin de repas.',

  'Tarte aux Fraises':
    'Laissez-vous séduire par notre tarte aux fraises, composée d’une pâte dorée, d’une crème pâtissière délicate et de fraises fraîches. Un dessert fruité et élégant pour toutes les occasions.'
};

async function main() {
  let updated = 0;

  for (const [name, description] of Object.entries(descriptions)) {
    const result = await prisma.product.updateMany({
      where: { name },
      data: { description }
    });

    updated += result.count;
    console.log(`${name} : ${result.count} produit(s) mis à jour`);
  }

  console.log(`${updated} descriptions mises à jour avec succès !`);
}

main()
  .catch((error) => {
    console.error('Erreur :', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
