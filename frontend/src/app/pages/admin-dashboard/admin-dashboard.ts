
import {
  Component,
  OnInit,
  HostListener,
  computed,
  inject,
  signal
} from '@angular/core';

import {
  HttpClient,
  HttpHeaders
} from '@angular/common/http';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  DecimalPipe,
  DatePipe
} from '@angular/common';

import { ErpStock } from '../admin-erp/stock/stock';
import { ErpInvoices } from '../admin-erp/invoices/invoices';
import { ErpCustomers } from '../admin-erp/customers/customers';
import { ErpAnalytics } from '../admin-erp/analytics/analytics';


// =====================================
// Interfaces
// =====================================

interface OrderItem {
  id: number;
  quantity: number;
  price: number;

  product: {
    id: number;
    name: string;
    image: string | null;
  };
}

interface AdminOrder {
  id: number;

  firstName: string;
  lastName: string;
  email: string;
  phone: string;

  address: string;
  city: string;
  governorate: string;
  postalCode: string | null;

  paymentMethod: string;

  total: number;
  status: string;
  createdAt: string;

  items: OrderItem[];
}

interface OrdersResponse {
  success: boolean;
  count: number;
  orders: AdminOrder[];
}

interface UpdateStatusResponse {
  success: boolean;
  message: string;
  order: AdminOrder;
}

// =====================================
// Component
// =====================================

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    DecimalPipe,
    DatePipe,
    ErpStock,
    ErpInvoices,
    ErpCustomers,
    ErpAnalytics
  ],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css'
})
export class AdminDashboard implements OnInit {

  private http = inject(HttpClient);
  private router = inject(Router);

  private apiUrl = 'http://localhost:5000/api/admin';

  // =====================================
  // State
  // =====================================

  orders = signal<AdminOrder[]>([]);

  loading = signal(true);
  errorMessage = signal('');

  totalOrders = signal(0);
  pendingOrders = signal(0);
  totalRevenue = signal(0);

  updatingOrderId = signal<number | null>(null);

  selectedOrder = signal<AdminOrder | null>(null);

  // =====================================
  // Navigation ERP
  // =====================================

  activeTab = signal<
    'dashboard' | 'stock' | 'invoices' | 'customers' | 'analytics'
  >('dashboard');

  setTab(
    tab: 'dashboard' | 'stock' | 'invoices' | 'customers' | 'analytics'
  ): void {
    this.activeTab.set(tab);
  }

  // =====================================
  // Statistiques avancées
  // =====================================

  deliveredOrders = computed(() =>
    this.orders().filter(
      order => order.status === 'DELIVERED'
    ).length
  );

  cancelledOrders = computed(() =>
    this.orders().filter(
      order => order.status === 'CANCELLED'
    ).length
  );

  averageOrderValue = computed(() => {

    const validOrders = this.orders().filter(
      order => order.status !== 'CANCELLED'
    );

    if (validOrders.length === 0) {
      return 0;
    }

    const total = validOrders.reduce(
      (sum, order) => sum + order.total,
      0
    );

    return total / validOrders.length;
  });

  // =====================================
  // Graphique des ventes - 30 jours
  // =====================================

  salesLast30Days = computed(() => {

    const today = new Date();

    const days: {
      date: string;
      label: string;
      total: number;
      orders: number;
    }[] = [];

    // Générer les 30 derniers jours
    for (let i = 29; i >= 0; i--) {

      const day = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - i
      );

      const dateKey = [
        day.getFullYear(),
        String(day.getMonth() + 1).padStart(2, '0'),
        String(day.getDate()).padStart(2, '0')
      ].join('-');

      days.push({
        date: dateKey,
        label: day.toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: '2-digit'
        }),
        total: 0,
        orders: 0
      });
    }

    // Calculer les ventes par jour
    this.orders().forEach(order => {

      // Exclure les commandes annulées
      if (order.status === 'CANCELLED') {
        return;
      }

      const orderDate = new Date(order.createdAt);

      if (Number.isNaN(orderDate.getTime())) {
        return;
      }

      const orderDateKey = [
        orderDate.getFullYear(),
        String(orderDate.getMonth() + 1).padStart(2, '0'),
        String(orderDate.getDate()).padStart(2, '0')
      ].join('-');

      const day = days.find(
        item => item.date === orderDateKey
      );

      if (day) {
        day.total += order.total;
        day.orders += 1;
      }
    });

    return days;
  });

  // Total des ventes sur 30 jours
  sales30DaysTotal = computed(() =>
    this.salesLast30Days().reduce(
      (sum, day) => sum + day.total,
      0
    )
  );

  // Nombre de commandes sur 30 jours
  orders30DaysTotal = computed(() =>
    this.salesLast30Days().reduce(
      (sum, day) => sum + day.orders,
      0
    )
  );

  // Valeur maximale pour le graphique
  maxDailySales = computed(() =>
    Math.max(
      1,
      ...this.salesLast30Days().map(day => day.total)
    )
  );

  // =====================================
  // Recherche et filtre par statut
  // =====================================

  searchTerm = signal('');
  statusFilter = signal('ALL');

  filteredOrders = computed(() => {

    const search = this.searchTerm().trim().toLowerCase();
    const searchPhone = search.replace(/\D/g, '');
    const status = this.statusFilter();

    return this.orders().filter(order => {

      const fullName =
        `${order.firstName} ${order.lastName}`.toLowerCase();

      const phone = (order.phone || '').replace(/\D/g, '');

      const matchesSearch =
        !search ||
        order.id.toString().includes(search) ||
        fullName.includes(search) ||
        order.email.toLowerCase().includes(search) ||
        (searchPhone.length > 0 && phone.includes(searchPhone));

      const matchesStatus =
        status === 'ALL' || order.status === status;

      return matchesSearch && matchesStatus;
    });
  });

  onSearch(value: string): void {
    this.searchTerm.set(value);
  }

  onStatusFilterChange(value: string): void {
    this.statusFilter.set(value);
  }

  // =====================================
  // Initialisation
  // =====================================

  ngOnInit(): void {
    this.loadOrders();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.selectedOrder()) {
      this.closeOrderDetails();
    }
  }

  // =====================================
  // Authentification
  // =====================================

  private getAuthHeaders(): HttpHeaders | null {

    const token = sessionStorage.getItem(
      'darnamarket_admin_token'
    );

    if (!token) {
      this.router.navigate(['/admin/login']);
      return null;
    }

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  private handleAuthError(status: number): boolean {

    if (status === 401 || status === 403) {

      sessionStorage.removeItem(
        'darnamarket_admin_token'
      );

      this.selectedOrder.set(null);

      this.router.navigate(['/admin/login']);

      return true;
    }

    return false;
  }

  // =====================================
  // Charger les commandes
  // =====================================

  loadOrders(): void {

    const headers = this.getAuthHeaders();

    if (!headers) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.http.get<OrdersResponse>(
      `${this.apiUrl}/orders`,
      { headers }
    ).subscribe({

      next: (response) => {

        const orders = response.orders;

        this.orders.set(orders);

        // Total des commandes
        this.totalOrders.set(orders.length);

        // Commandes en attente
        this.pendingOrders.set(
          orders.filter(
            order => order.status === 'PENDING'
          ).length
        );

        // Montant des commandes non annulées
        this.totalRevenue.set(
          orders
            .filter(
              order => order.status !== 'CANCELLED'
            )
            .reduce(
              (sum, order) => sum + order.total,
              0
            )
        );

        // Actualiser la commande sélectionnée
        const selected = this.selectedOrder();

        if (selected) {

          const updatedSelected = orders.find(
            order => order.id === selected.id
          );

          this.selectedOrder.set(
            updatedSelected ?? null
          );
        }

        this.loading.set(false);
      },

      error: (error) => {

        this.loading.set(false);

        if (this.handleAuthError(error.status)) {
          return;
        }

        this.errorMessage.set(
          'Impossible de charger les commandes.'
        );
      }

    });
  }

  // =====================================
  // Modifier le statut
  // =====================================

  updateOrderStatus(
    orderId: number,
    newStatus: string
  ): void {

    const headers = this.getAuthHeaders();

    if (!headers) {
      return;
    }

    if (this.updatingOrderId() !== null) {
      return;
    }

    const existingOrder = this.orders().find(
      order => order.id === orderId
    );

    if (!existingOrder) {
      return;
    }

    if (existingOrder.status === newStatus) {
      return;
    }

    this.updatingOrderId.set(orderId);
    this.errorMessage.set('');

    this.http.patch<UpdateStatusResponse>(
      `${this.apiUrl}/orders/${orderId}/status`,
      { status: newStatus },
      { headers }
    ).subscribe({

      next: () => {

        this.updatingOrderId.set(null);

        // Recharger les commandes
        this.loadOrders();
      },

      error: (error) => {

        this.updatingOrderId.set(null);

        if (this.handleAuthError(error.status)) {
          return;
        }

        // Restaurer les données réelles
        this.loadOrders();

        this.errorMessage.set(
          'Impossible de modifier le statut de la commande.'
        );
      }

    });
  }

  // =====================================
  // Afficher les détails
  // =====================================

  showOrderDetails(order: AdminOrder): void {
    this.selectedOrder.set(order);
  }

  // =====================================
  // Fermer les détails
  // =====================================

  closeOrderDetails(): void {
    this.selectedOrder.set(null);
  }

  // =====================================
  // Déconnexion
  // =====================================

  logout(): void {

    sessionStorage.removeItem(
      'darnamarket_admin_token'
    );

    this.selectedOrder.set(null);

    this.router.navigate(['/admin/login']);
  }
}
