
import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { CartService } from '../../services/cart';
import { OrderService, CreateOrderRequest } from '../../services/order';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class Checkout {
  readonly cartService = inject(CartService);
  private orderService = inject(OrderService);
  private router = inject(Router);

  submitting = signal(false);
  errorMessage = signal('');

  customer = {
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    governorate: '',
    postalCode: '',
    paymentMethod: 'cash'
  };

  submitOrder(form: NgForm): void {
    if (this.submitting()) {
      return;
    }

    if (form.invalid || this.cartService.items().length === 0) {
      form.control.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.submitting.set(true);

    const orderData: CreateOrderRequest = {
      ...this.customer,
      items: this.cartService.items().map(item => ({
        productId: item.product.id,
        quantity: item.quantity
      }))
    };

    this.orderService.createOrder(orderData).subscribe({
      next: response => {
        this.submitting.set(false);

        if (response.success) {
          const orderId = response.order.id;
          const orderTotal = response.order.total;

          this.cartService.clearCart();

this.router.navigate(['/order-confirmation'], {
  state: {
    orderSuccess: true,
    orderId,
    orderTotal
  }
});

        } else {
          this.errorMessage.set(
            response.message || 'Impossible de confirmer la commande.'
          );
        }
      },

      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);

        this.errorMessage.set(
          error.error?.message ||
          'Erreur de connexion au serveur. Veuillez réessayer.'
        );

        console.error('Erreur commande :', error);
      }
    });
  }
}
