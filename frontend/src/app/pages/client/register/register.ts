
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

interface RegisterResponse {
  success: boolean;
  message: string;
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register {
  private http = inject(HttpClient);
  private router = inject(Router);

  name = '';
  email = '';
  password = '';
  confirmPassword = '';

  loading = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  register(): void {
    if (this.loading()) return;

    this.errorMessage.set('');

    if (
      !this.name.trim() ||
      !this.email.trim() ||
      !this.password ||
      !this.confirmPassword
    ) {
      this.errorMessage.set('Veuillez remplir tous les champs.');
      return;
    }

    if (this.password.length < 8) {
      this.errorMessage.set(
        'Le mot de passe doit contenir au moins 8 caractères.'
      );
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage.set(
        'Les mots de passe ne correspondent pas.'
      );
      return;
    }

    this.loading.set(true);

    this.http.post<RegisterResponse>(
      'http://localhost:5000/api/auth/register',
      {
        name: this.name.trim(),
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
          this.confirmPassword = '';

          this.router.navigate(['/client/dashboard']);
        } else {
          this.errorMessage.set(
            'Impossible de créer le compte.'
          );
        }
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);

        this.errorMessage.set(
          error.error?.message ||
          "Une erreur s'est produite lors de l'inscription."
        );
      }
    });
  }

  togglePassword(): void {
    this.showPassword.update(value => !value);
  }
}
