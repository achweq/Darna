
import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit, OnDestroy {

  private productService = inject(ProductService);
  readonly cartService = inject(CartService);

  products = signal<Product[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  notification = signal('');

  searchTerm = signal('');
  selectedCategory = signal('Toutes');

  private notificationTimer?: ReturnType<typeof setTimeout>;

  // CATÉGORIES
  categories = computed(() => {
    const names = this.products().map(
      product => product.category.name
    );

    return ['Toutes', ...new Set(names)];
  });

  // IMAGE DE CHAQUE CATÉGORIE
  categoryImage(category: string): string {
    const product = this.products().find(
      item => item.category.name === category
    );

    return product?.image || '';
  }

  // RECHERCHE + FILTRAGE
  filteredProducts = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    const category = this.selectedCategory();

    return this.products().filter(product => {
      const matchesSearch =
        product.name.toLowerCase().includes(search) ||
        product.description.toLowerCase().includes(search);

      const matchesCategory =
        category === 'Toutes' ||
        product.category.name === category;

      return matchesSearch && matchesCategory;
    });
  });

  // CHARGEMENT INITIAL
  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.productService.getProducts().subscribe({
      next: response => {
        this.products.set(response.products);
        this.loading.set(false);
      },
      error: error => {
        console.error('Erreur API :', error);
        this.errorMessage.set(
          'Impossible de charger les douceurs.'
        );
        this.loading.set(false);
      }
    });
  }

  // RECHERCHE
  updateSearch(value: string): void {
    this.searchTerm.set(value);
  }

  // FILTRAGE PAR CATÉGORIE
  selectCategory(category: string): void {
    this.selectedCategory.set(category);

    document.getElementById('products')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  // RÉINITIALISATION
  resetFilters(): void {
    this.searchTerm.set('');
    this.selectedCategory.set('Toutes');
  }

  // AJOUT AU PANIER
  addToCart(product: Product): void {
    if (!product.available) return;

    this.cartService.addProduct(product);

    this.notification.set(
      `${product.name} ajouté au panier avec succès !`
    );

    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
    }

    this.notificationTimer = setTimeout(() => {
      this.notification.set('');
    }, 3000);
  }

  ngOnDestroy(): void {
    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
    }
  }

// LES 4 PRODUITS MIS EN AVANT
bestSellers = computed(() => {
  return this.products()
    .filter(product => product.available)
    .slice(0, 4);
});

}
