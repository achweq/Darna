
import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

interface ClientUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface ProfileResponse {
  success: boolean;
  user: ClientUser;
}

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);

  user = signal<ClientUser | null>(null);
  loading = signal(true);
  errorMessage = signal('');

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    const token = sessionStorage.getItem('darnamarket_client_token');

    if (!token) {
      this.router.navigate(['/client/login']);
      return;
    }

    this.http.get<ProfileResponse>(
      'http://localhost:5000/api/auth/me',
      {
        headers: new HttpHeaders({
          Authorization: `Bearer ${token}`
        })
      }
    ).subscribe({
      next: response => {
        this.loading.set(false);

        if (response.success && response.user?.role === 'CUSTOMER') {
          this.user.set(response.user);
        } else {
          this.logout();
        }
      },
      error: () => {
        this.loading.set(false);
        sessionStorage.removeItem('darnamarket_client_token');
        this.router.navigate(['/client/login']);
      }
    });
  }

  logout(): void {
    sessionStorage.removeItem('darnamarket_client_token');
    this.router.navigate(['/client/login']);
  }
}
