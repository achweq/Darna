
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-order-confirmation',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './order-confirmation.html',
  styleUrl: './order-confirmation.css'
})
export class OrderConfirmation {
  private router = inject(Router);

  orderId: number | null = null;
  orderTotal: number | null = null;

  constructor() {
    const state = this.router.getCurrentNavigation()?.extras.state
      ?? history.state;

    if (state?.['orderSuccess'] === true) {
      this.orderId = state['orderId'];
      this.orderTotal = state['orderTotal'];
    }
  }
}
