
import { Injectable, inject } from '@angular/core';

import { HttpClient, HttpHeaders } from '@angular/common/http';

import { Observable } from 'rxjs';

import { Router } from '@angular/router';

// =====================================
// Types ERP
// =====================================

export interface StockItem {
  id: number;
  name: string;
  sku: string | null;
  type: 'RAW_MATERIAL' | 'FINISHED';
  unit: string;
  quantity: number;
  minQuantity: number;
  unitCost: number;
  productId: number | null;
  product?: { id: number; name: string } | null;
  updatedAt: string;
}

export interface StockMovement {
  id: number;
  stockItemId: number;
  type: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  reason: string | null;
  createdAt: string;
}

export interface InvoiceItem {
  id?: number;
  description: string;
  quantity: number;
  unitPrice: number;
  total?: number;
}

export interface Payment {
  id: number;
  amount: number;
  method: 'CASH' | 'CARD' | 'TRANSFER' | 'CHEQUE';
  reference: string | null;
  note: string | null;
  paidAt: string;
}

export interface Invoice {
  id: number;
  number: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  issuedAt: string;
  dueAt: string | null;
  notes: string | null;
  items: InvoiceItem[];
  payments: Payment[];
  paid?: number;
  balance?: number;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
}

export interface ReportSummary {
  revenue: number;
  ordersCount: number;
  averageOrderValue: number;
  paidRevenue: number;
  unpaidAmount: number;
  invoicesCount: number;
  lowStockCount: number;
  stockValue: number;
  customerCount: number;
}

// =====================================
// Service ERP
// =====================================

@Injectable({ providedIn: 'root' })
export class ErpService {

  private http = inject(HttpClient);
  private router = inject(Router);

  private baseUrl = 'http://localhost:5000/api/admin/erp';

  // =====================================
  // Authentification
  // =====================================

  private headers(): HttpHeaders {
    const token = sessionStorage.getItem('darnamarket_admin_token') || '';

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  handleAuthError(status: number): boolean {

    if (status === 401 || status === 403) {
      sessionStorage.removeItem('darnamarket_admin_token');
      this.router.navigate(['/admin/login']);
      return true;
    }

    return false;
  }

  // =====================================
  // Stock & inventaire
  // =====================================

  getStock(params: { search?: string; type?: string; lowOnly?: boolean } = {}): Observable<{ success: boolean; count: number; items: StockItem[] }> {
    const query = new URLSearchParams();

    if (params.search) query.set('search', params.search);
    if (params.type && params.type !== 'ALL') query.set('type', params.type);
    if (params.lowOnly) query.set('lowOnly', 'true');

    const qs = query.toString();

    return this.http.get<{ success: boolean; count: number; items: StockItem[] }>(
      `${this.baseUrl}/stock${qs ? '?' + qs : ''}`,
      { headers: this.headers() }
    );
  }

  createStockItem(body: unknown): Observable<{ success: boolean; item: StockItem }> {
    return this.http.post<{ success: boolean; item: StockItem }>(
      `${this.baseUrl}/stock`,
      body,
      { headers: this.headers() }
    );
  }

  updateStockItem(id: number, body: unknown): Observable<{ success: boolean; item: StockItem }> {
    return this.http.patch<{ success: boolean; item: StockItem }>(
      `${this.baseUrl}/stock/${id}`,
      body,
      { headers: this.headers() }
    );
  }

  deleteStockItem(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.baseUrl}/stock/${id}`,
      { headers: this.headers() }
    );
  }

  getMovements(id: number): Observable<{ success: boolean; count: number; movements: StockMovement[] }> {
    return this.http.get<{ success: boolean; count: number; movements: StockMovement[] }>(
      `${this.baseUrl}/stock/${id}/movements`,
      { headers: this.headers() }
    );
  }

  createMovement(id: number, body: unknown): Observable<{ success: boolean; movement: StockMovement; item: StockItem }> {
    return this.http.post<{ success: boolean; movement: StockMovement; item: StockItem }>(
      `${this.baseUrl}/stock/${id}/movements`,
      body,
      { headers: this.headers() }
    );
  }

  // =====================================
  // Facturation & paiements
  // =====================================

  getInvoices(params: { search?: string; status?: string } = {}): Observable<{ success: boolean; count: number; invoices: Invoice[] }> {
    const query = new URLSearchParams();

    if (params.search) query.set('search', params.search);
    if (params.status && params.status !== 'ALL') query.set('status', params.status);

    const qs = query.toString();

    return this.http.get<{ success: boolean; count: number; invoices: Invoice[] }>(
      `${this.baseUrl}/invoices${qs ? '?' + qs : ''}`,
      { headers: this.headers() }
    );
  }

  getInvoice(id: number): Observable<{ success: boolean; invoice: Invoice }> {
    return this.http.get<{ success: boolean; invoice: Invoice }>(
      `${this.baseUrl}/invoices/${id}`,
      { headers: this.headers() }
    );
  }

  createInvoice(body: unknown): Observable<{ success: boolean; invoice: Invoice }> {
    return this.http.post<{ success: boolean; invoice: Invoice }>(
      `${this.baseUrl}/invoices`,
      body,
      { headers: this.headers() }
    );
  }

  updateInvoiceStatus(id: number, status: string): Observable<{ success: boolean; invoice: Invoice }> {
    return this.http.patch<{ success: boolean; invoice: Invoice }>(
      `${this.baseUrl}/invoices/${id}/status`,
      { status },
      { headers: this.headers() }
    );
  }

  deleteInvoice(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.baseUrl}/invoices/${id}`,
      { headers: this.headers() }
    );
  }

  addPayment(id: number, body: unknown): Observable<{ success: boolean; paid: number; balance: number; status: string }> {
    return this.http.post<{ success: boolean; paid: number; balance: number; status: string }>(
      `${this.baseUrl}/invoices/${id}/payments`,
      body,
      { headers: this.headers() }
    );
  }

  // =====================================
  // Clients & CRM
  // =====================================

  getCustomers(params: { search?: string } = {}): Observable<{ success: boolean; count: number; customers: Customer[] }> {
    const query = new URLSearchParams();

    if (params.search) query.set('search', params.search);

    const qs = query.toString();

    return this.http.get<{ success: boolean; count: number; customers: Customer[] }>(
      `${this.baseUrl}/customers${qs ? '?' + qs : ''}`,
      { headers: this.headers() }
    );
  }

  getCustomer(id: number): Observable<{ success: boolean; customer: unknown }> {
    return this.http.get<{ success: boolean; customer: unknown }>(
      `${this.baseUrl}/customers/${id}`,
      { headers: this.headers() }
    );
  }

  updateCustomer(id: number, body: unknown): Observable<{ success: boolean; customer: Customer }> {
    return this.http.patch<{ success: boolean; customer: Customer }>(
      `${this.baseUrl}/customers/${id}`,
      body,
      { headers: this.headers() }
    );
  }

  // =====================================
  // Rapports & analytics
  // =====================================

  getSummary(): Observable<{ success: boolean; summary: ReportSummary }> {
    return this.http.get<{ success: boolean; summary: ReportSummary }>(
      `${this.baseUrl}/reports/summary`,
      { headers: this.headers() }
    );
  }

  getSalesByCategory(): Observable<{ success: boolean; data: { category: string; quantity: number; revenue: number }[] }> {
    return this.http.get<{ success: boolean; data: { category: string; quantity: number; revenue: number }[] }>(
      `${this.baseUrl}/reports/sales-by-category`,
      { headers: this.headers() }
    );
  }

  getTopProducts(): Observable<{ success: boolean; data: { productId: number; name: string; image: string | null; quantity: number; revenue: number }[] }> {
    return this.http.get<{ success: boolean; data: { productId: number; name: string; image: string | null; quantity: number; revenue: number }[] }>(
      `${this.baseUrl}/reports/top-products`,
      { headers: this.headers() }
    );
  }

  getMonthlySales(): Observable<{ success: boolean; data: { label: string; revenue: number; orders: number }[] }> {
    return this.http.get<{ success: boolean; data: { label: string; revenue: number; orders: number }[] }>(
      `${this.baseUrl}/reports/monthly-sales`,
      { headers: this.headers() }
    );
  }
}
