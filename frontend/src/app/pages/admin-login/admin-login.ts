
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

interface AdminLoginResponse {
  success: boolean;
  message: string;
  token: string;
  admin?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './admin-login.html',
  styleUrl: './admin-login.css'
})
export class AdminLogin {
  private http = inject(HttpClient);
  private router = inject(Router);

  email = '';
  password = '';

  loading = signal(false);
  errorMessage = signal('');

  login(): void {
    if (
      !this.email.trim() ||
      !this.password ||
      this.loading()
    ) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.http.post<AdminLoginResponse>(
      'http://localhost:5000/api/auth/login',
      {
        email: this.email.trim().toLowerCase(),
        password: this.password
      }
    ).subscribe({
      next: response => {
        this.loading.set(false);

        const admin = response.admin ?? response.user;

        if (
          response.success &&
          response.token &&
          admin?.role === 'ADMIN'
        ) {
          sessionStorage.setItem(
            'darnamarket_admin_token',
            response.token
          );

          this.password = '';

          this.router.navigate(['/admin/dashboard']);
        } else {
          this.errorMessage.set(
            'Accès réservé aux administrateurs.'
          );
        }
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);

        this.errorMessage.set(
          error.error?.message ||
          'Erreur de connexion au serveur.'
        );
      }
    });
  }
}
