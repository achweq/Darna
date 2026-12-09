
import { Component, inject, signal } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterOutlet,
  NavigationEnd
} from '@angular/router';
import { filter } from 'rxjs';

import { CartService } from './services/cart';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  readonly cartService = inject(CartService);
  private router = inject(Router);

  isAdminLoggedIn = signal(false);

  constructor() {
    this.checkAdminLogin();

    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd)
      )
      .subscribe(() => {
        this.checkAdminLogin();
      });
  }

  checkAdminLogin(): void {
    const token = sessionStorage.getItem(
      'darnamarket_admin_token'
    );

    this.isAdminLoggedIn.set(!!token);
  }

  logoutAdmin(): void {
    sessionStorage.removeItem('darnamarket_admin_token');

    this.isAdminLoggedIn.set(false);

    this.router.navigate(['/']);
  }
}
