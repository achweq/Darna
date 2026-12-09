
import { Injectable, computed, effect, signal } from '@angular/core';
import { Product } from '../models/product.model';

export interface CartItem {
  product: Product;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {

  // Charger le panier sauvegardé
  private cartItems = signal<CartItem[]>(this.loadCart());

  // Liste des produits du panier
  readonly items = this.cartItems.asReadonly();

  // Nombre total d'articles
  readonly totalItems = computed(() =>
    this.cartItems().reduce(
      (total, item) => total + item.quantity,
      0
    )
  );

  // Prix total du panier
  readonly totalPrice = computed(() =>
    this.cartItems().reduce(
      (total, item) =>
        total + item.product.price * item.quantity,
      0
    )
  );

  // Sauvegarde automatique à chaque modification
  constructor() {
    effect(() => {
      const items = this.cartItems();

      try {
        localStorage.setItem(
          'darnamarket_cart',
          JSON.stringify(items)
        );
      } catch (error) {
        console.error('Erreur sauvegarde panier :', error);
      }
    });
  }

  // Récupérer les produits sauvegardés
  private loadCart(): CartItem[] {
    try {
      const savedCart = localStorage.getItem('darnamarket_cart');

      if (!savedCart) {
        return [];
      }

      const parsed = JSON.parse(savedCart);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Erreur chargement panier :', error);
      return [];
    }
  }

  // Ajouter un produit
  addProduct(product: Product): void {
    if (!product.available) {
      return;
    }

    this.cartItems.update(items => {
      const existingItem = items.find(
        item => item.product.id === product.id
      );

      if (existingItem) {
        return items.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...items, { product, quantity: 1 }];
    });
  }

  // Supprimer un produit
  removeProduct(productId: number): void {
    this.cartItems.update(items =>
      items.filter(item => item.product.id !== productId)
    );
  }

  // Augmenter la quantité
  increaseQuantity(productId: number): void {
    this.cartItems.update(items =>
      items.map(item =>
        item.product.id === productId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  // Diminuer la quantité
  decreaseQuantity(productId: number): void {
    this.cartItems.update(items =>
      items
        .map(item =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  }

  // Vider le panier
  clearCart(): void {
    this.cartItems.set([]);
  }
}
