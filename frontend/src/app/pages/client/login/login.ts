
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: 'CUSTOMER' | 'ADMIN';
  };
}

@Component({
  selector: 'app-client-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private http = inject(HttpClient);
  private router = inject(Router);

  email = '';
  password = '';

  loading = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  login(): void {
    if (this.loading()) return;

    if (!this.email.trim() || !this.password) {
      this.errorMessage.set('Veuillez remplir tous les champs.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.http.post<LoginResponse>(
      'http://localhost:5000/api/auth/login',
      {
        email: this.email.trim().toLowerCase(),
        password: this.password
      }
    ).subscribe({
      next: response => {
        this.loading.set(false);

        if (
          response.success &&
          response.token &&
          response.user?.role === 'CUSTOMER'
        ) {
          sessionStorage.setItem(
            'darnamarket_client_token',
            response.token
          );

          this.password = '';
          this.router.navigate(['/client/dashboard']);
        } else {
          this.errorMessage.set(
            'Cette page est réservée aux clients.'
          );
        }
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(
          error.error?.message || 'Erreur de connexion au serveur.'
        );
      }
    });
  }

  togglePassword(): void {
    this.showPassword.update(value => !value);
  }
}
