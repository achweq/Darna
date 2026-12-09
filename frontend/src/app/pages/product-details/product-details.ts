
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './product-details.html',
  styleUrl: './product-details.css'
})
export class ProductDetails implements OnInit {

  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  private cartService = inject(CartService);

  product = signal<Product | null>(null);
  loading = signal(true);
  errorMessage = signal('');

  quantity = signal(1);
  notification = signal('');

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage.set('Produit invalide.');
      this.loading.set(false);
      return;
    }

    this.productService.getProducts().subscribe({
      next: (response) => {
        const selectedProduct = response.products.find(
          (item) => item.id === id
        );

        if (selectedProduct) {
          this.product.set(selectedProduct);
        } else {
          this.errorMessage.set('Produit introuvable.');
        }

        this.loading.set(false);
      },
      error: (error) => {
        console.error('Erreur API :', error);
        this.errorMessage.set('Impossible de charger ce produit.');
        this.loading.set(false);
      }
    });
  }

  increaseQuantity(): void {
    this.quantity.update(value => value + 1);
  }

  decreaseQuantity(): void {
    this.quantity.update(value => Math.max(1, value - 1));
  }

  addToCart(): void {
    const selectedProduct = this.product();

    if (!selectedProduct || !selectedProduct.available) {
      return;
    }

    for (let i = 0; i < this.quantity(); i++) {
      this.cartService.addProduct(selectedProduct);
    }

    this.notification.set(
      `${this.quantity()} × ${selectedProduct.name} ajouté(s) au panier !`
    );
  }
}
