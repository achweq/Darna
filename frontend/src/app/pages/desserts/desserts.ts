
import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed
} from '@angular/core';

import {
  ActivatedRoute,
  RouterLink
} from '@angular/router';

import { Subscription } from 'rxjs';

import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-desserts',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './desserts.html',
  styleUrl: './desserts.css'
})
export class Desserts implements OnInit, OnDestroy {

  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);

  readonly cartService = inject(CartService);

  products = signal<Product[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  notification = signal('');

  searchTerm = signal('');
  selectedCategory = signal('Toutes');

  private routeSubscription?: Subscription;
  private notificationTimer?: ReturnType<typeof setTimeout>;

  // CATÉGORIES DISPONIBLES
  categories = computed(() => {
    const names = this.products().map(
      product => product.category.name
    );

    return ['Toutes', ...new Set(names)];
  });

  // RECHERCHE + FILTRAGE
  filteredProducts = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    const category = this.selectedCategory();

    return this.products().filter(product => {
      const matchesSearch =
        product.name.toLowerCase().includes(search) ||
        (product.description || '')
          .toLowerCase()
          .includes(search);

      const matchesCategory =
        category === 'Toutes' ||
        product.category.name === category;

      return matchesSearch && matchesCategory;
    });
  });

  // INITIALISATION
  ngOnInit(): void {

    // RÉCUPÉRER LA CATÉGORIE DEPUIS L'ACCUEIL
    this.routeSubscription = this.route.queryParamMap.subscribe(
      params => {
        const category = params.get('category');

        this.selectedCategory.set(
          category || 'Toutes'
        );
      }
    );

    this.loadProducts();
  }

  // CHARGEMENT DES PRODUITS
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
          'Impossible de charger les desserts.'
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
  }

  // RÉINITIALISATION DES FILTRES
  resetFilters(): void {
    this.searchTerm.set('');
    this.selectedCategory.set('Toutes');
  }

  // AJOUT AU PANIER
  addToCart(product: Product): void {
    if (!product.available) return;

    this.cartService.addProduct(product);

    this.notification.set(
      `${product.name} ajouté au panier !`
    );

    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
    }

    this.notificationTimer = setTimeout(() => {
      this.notification.set('');
    }, 3000);
  }

  // NETTOYAGE
  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();

    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
    }
  }
}
