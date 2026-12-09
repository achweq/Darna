
import { Component, OnInit, inject, signal } from '@angular/core';

import { DecimalPipe, DatePipe } from '@angular/common';

import { FormsModule } from '@angular/forms';

import { HttpErrorResponse } from '@angular/common/http';

import { ErpService, Customer } from '../../../services/erp.service';

interface CustomerDetail extends Customer {
  orders: {
    id: number;
    total: number;
    status: string;
    createdAt: string;
    items: {
      id: number;
      quantity: number;
      price: number;
      product: { id: number; name: string } | null;
    }[];
  }[];
  invoices: {
    id: number;
    number: string;
    total: number;
    status: string;
    issuedAt: string;
  }[];
}

interface CustomerForm {
  phone: string;
  notes: string;
  isActive: boolean;
}

@Component({
  selector: 'app-erp-customers',
  standalone: true,
  imports: [FormsModule, DecimalPipe, DatePipe],
  templateUrl: './customers.html',
  styleUrl: './customers.css'
})
export class ErpCustomers implements OnInit {

  private erp = inject(ErpService);

  // =====================================
  // État
  // =====================================

  customers = signal<Customer[]>([]);
  loading = signal(true);
  errorMessage = signal('');

  search = signal('');

  saving = signal(false);

  // =====================================
  // Édition
  // =====================================

  editing = signal<Customer | null>(null);
  form: CustomerForm = this.emptyForm();

  // =====================================
  // Détail
  // =====================================

  detail = signal<CustomerDetail | null>(null);
  detailLoading = signal(false);

  // =====================================
  // Initialisation
  // =====================================

  ngOnInit(): void {
    this.load();
  }

  private emptyForm(): CustomerForm {
    return { phone: '', notes: '', isActive: true };
  }

  // =====================================
  // Chargement
  // =====================================

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.erp.getCustomers({ search: this.search() }).subscribe({
      next: (response) => {
        this.customers.set(response.customers);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set('Impossible de charger les clients.');
      }
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.load();
  }

  // =====================================
  // Édition CRM
  // =====================================

  openEdit(customer: Customer): void {
    this.editing.set(customer);
    this.form = {
      phone: customer.phone || '',
      notes: customer.notes || '',
      isActive: customer.isActive
    };
  }

  closeEdit(): void {
    this.editing.set(null);
  }

  saveCustomer(): void {

    const customer = this.editing();

    if (!customer || this.saving()) return;

    this.saving.set(true);

    this.erp.updateCustomer(customer.id, {
      phone: this.form.phone.trim() || null,
      notes: this.form.notes.trim() || null,
      isActive: this.form.isActive
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(null);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set(
          error.error?.message || 'Enregistrement impossible.'
        );
      }
    });
  }

  // =====================================
  // Détail client
  // =====================================

  openDetail(customer: Customer): void {
    this.detailLoading.set(true);
    this.detail.set(null);

    this.erp.getCustomer(customer.id).subscribe({
      next: (response) => {
        this.detail.set(response.customer as CustomerDetail);
        this.detailLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.detailLoading.set(false);
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set('Impossible de charger la fiche client.');
      }
    });
  }

  closeDetail(): void {
    this.detail.set(null);
  }

  // =====================================
  // Helpers d'affichage
  // =====================================

  orderStatusLabel(status: string): string {
    switch (status) {
      case 'PENDING': return 'En attente';
      case 'CONFIRMED': return 'Confirmée';
      case 'SHIPPED': return 'Expédiée';
      case 'DELIVERED': return 'Livrée';
      case 'CANCELLED': return 'Annulée';
      default: return status;
    }
  }

  invoiceStatusLabel(status: string): string {
    switch (status) {
      case 'DRAFT': return 'Brouillon';
      case 'SENT': return 'Envoyée';
      case 'PAID': return 'Payée';
      case 'OVERDUE': return 'En retard';
      case 'CANCELLED': return 'Annulée';
      default: return status;
    }
  }

  activeCount(): number {
    return this.customers().filter(c => c.isActive).length;
  }

  revenueTotal(): number {
    return Number(
      this.customers().reduce((s, c) => s + c.totalSpent, 0).toFixed(2)
    );
  }
}
