
import { Component, OnInit, inject, signal } from '@angular/core';

import { DecimalPipe, DatePipe } from '@angular/common';

import { FormsModule } from '@angular/forms';

import { HttpErrorResponse } from '@angular/common/http';

import {
  ErpService,
  Invoice,
  InvoiceItem
} from '../../../services/erp.service';

interface InvoiceForm {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  taxRate: number;
  dueAt: string;
  notes: string;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';
}

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

interface PaymentForm {
  amount: number;
  method: 'CASH' | 'CARD' | 'TRANSFER' | 'CHEQUE';
  reference: string;
  note: string;
}

@Component({
  selector: 'app-erp-invoices',
  standalone: true,
  imports: [FormsModule, DecimalPipe, DatePipe],
  templateUrl: './invoices.html',
  styleUrl: './invoices.css'
})
export class ErpInvoices implements OnInit {

  private erp = inject(ErpService);

  // =====================================
  // État
  // =====================================

  invoices = signal<Invoice[]>([]);
  loading = signal(true);
  errorMessage = signal('');

  search = signal('');
  statusFilter = signal<'ALL' | 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED'>('ALL');

  saving = signal(false);

  // =====================================
  // Formulaire de création
  // =====================================

  showForm = signal(false);

  form: InvoiceForm = this.emptyForm();
  lines: LineItem[] = [this.emptyLine()];

  // =====================================
  // Détail + paiement
  // =====================================

  detail = signal<Invoice | null>(null);
  detailLoading = signal(false);

  paymentForm: PaymentForm = {
    amount: 0,
    method: 'CASH',
    reference: '',
    note: ''
  };

  // =====================================
  // Initialisation
  // =====================================

  ngOnInit(): void {
    this.load();
  }

  private emptyForm(): InvoiceForm {
    return {
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      taxRate: 19,
      dueAt: '',
      notes: '',
      status: 'DRAFT'
    };
  }

  private emptyLine(): LineItem {
    return { description: '', quantity: 1, unitPrice: 0 };
  }

  // =====================================
  // Chargement
  // =====================================

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.erp.getInvoices({
      search: this.search(),
      status: this.statusFilter()
    }).subscribe({
      next: (response) => {
        this.invoices.set(response.invoices);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set('Impossible de charger les factures.');
      }
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.load();
  }

  onStatusChange(value: string): void {
    this.statusFilter.set(
      value as 'ALL' | 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED'
    );
    this.load();
  }

  // =====================================
  // Création
  // =====================================

  openCreate(): void {
    this.form = this.emptyForm();
    this.lines = [this.emptyLine()];
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
  }

  addLine(): void {
    this.lines = [...this.lines, this.emptyLine()];
  }

  removeLine(index: number): void {
    if (this.lines.length <= 1) return;
    this.lines = this.lines.filter((_, i) => i !== index);
  }

  lineTotal(line: LineItem): number {
    return Number((line.quantity * line.unitPrice).toFixed(2));
  }

  formSubtotal(): number {
    return Number(
      this.lines.reduce((s, l) => s + this.lineTotal(l), 0).toFixed(2)
    );
  }

  formTax(): number {
    return Number(
      (this.formSubtotal() * (Number(this.form.taxRate) || 0) / 100).toFixed(2)
    );
  }

  formTotal(): number {
    return Number((this.formSubtotal() + this.formTax()).toFixed(2));
  }

  saveInvoice(): void {

    if (!this.form.customerName.trim() || this.saving()) {
      return;
    }

    const items: InvoiceItem[] = this.lines
      .filter(l => l.description.trim() && l.quantity > 0)
      .map(l => ({
        description: l.description.trim(),
        quantity: Number(l.quantity),
        unitPrice: Number(l.unitPrice)
      }));

    if (items.length === 0) {
      this.errorMessage.set('Ajoutez au moins une ligne valide.');
      return;
    }

    this.saving.set(true);

    const body = {
      customerName: this.form.customerName.trim(),
      customerEmail: this.form.customerEmail.trim() || undefined,
      customerPhone: this.form.customerPhone.trim() || undefined,
      taxRate: Number(this.form.taxRate) || 0,
      dueAt: this.form.dueAt || undefined,
      notes: this.form.notes.trim() || undefined,
      status: this.form.status,
      items
    };

    this.erp.createInvoice(body).subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set(
          error.error?.message || 'Création de la facture impossible.'
        );
      }
    });
  }

  // =====================================
  // Détail & paiement
  // =====================================

  openDetail(invoice: Invoice): void {
    this.detail.set(invoice);
    this.detailLoading.set(true);
    this.paymentForm = {
      amount: Number((invoice.balance ?? 0).toFixed(2)) > 0
        ? Number((invoice.balance ?? 0).toFixed(2))
        : 0,
      method: 'CASH',
      reference: '',
      note: ''
    };

    this.erp.getInvoice(invoice.id).subscribe({
      next: (response) => {
        this.detail.set(response.invoice);
        this.detailLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.detailLoading.set(false);
        if (this.erp.handleAuthError(error.status)) return;
      }
    });
  }

  closeDetail(): void {
    this.detail.set(null);
  }

  submitPayment(): void {

    const invoice = this.detail();

    if (!invoice || this.saving()) return;

    if (!this.paymentForm.amount || this.paymentForm.amount <= 0) {
      this.errorMessage.set('Montant de paiement invalide.');
      return;
    }

    this.saving.set(true);

    this.erp.addPayment(invoice.id, {
      amount: Number(this.paymentForm.amount),
      method: this.paymentForm.method,
      reference: this.paymentForm.reference.trim() || undefined,
      note: this.paymentForm.note.trim() || undefined
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.load();
        this.openDetail(invoice);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set(
          error.error?.message || 'Enregistrement du paiement impossible.'
        );
      }
    });
  }

  // =====================================
  // Statuts
  // =====================================

  changeStatus(invoice: Invoice, status: string): void {
    this.erp.updateInvoiceStatus(invoice.id, status).subscribe({
      next: () => this.load(),
      error: (error: HttpErrorResponse) => {
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set('Mise à jour du statut impossible.');
      }
    });
  }

  deleteInvoice(invoice: Invoice): void {

    if (!confirm(`Supprimer la facture ${invoice.number} ?`)) {
      return;
    }

    this.erp.deleteInvoice(invoice.id).subscribe({
      next: () => {
        if (this.detail()?.id === invoice.id) this.detail.set(null);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set('Suppression impossible.');
      }
    });
  }

  // =====================================
  // Helpers d'affichage
  // =====================================

  statusLabel(status: string): string {
    switch (status) {
      case 'DRAFT': return 'Brouillon';
      case 'SENT': return 'Envoyée';
      case 'PAID': return 'Payée';
      case 'OVERDUE': return 'En retard';
      case 'CANCELLED': return 'Annulée';
      default: return status;
    }
  }

  statusClass(status: string): string {
    switch (status) {
      case 'PAID': return 'success';
      case 'SENT': return 'info';
      case 'OVERDUE': return 'danger';
      case 'CANCELLED': return 'muted';
      default: return 'warning';
    }
  }

  methodLabel(method: string): string {
    switch (method) {
      case 'CASH': return 'Espèces';
      case 'CARD': return 'Carte';
      case 'TRANSFER': return 'Virement';
      case 'CHEQUE': return 'Chèque';
      default: return method;
    }
  }

  totalInvoiced(): number {
    return Number(
      this.invoices()
        .filter(i => i.status !== 'CANCELLED')
        .reduce((s, i) => s + i.total, 0)
        .toFixed(2)
    );
  }

  unpaidTotal(): number {
    return Number(
      this.invoices()
        .filter(i => i.status !== 'CANCELLED')
        .reduce((s, i) => s + Math.max(i.balance ?? 0, 0), 0)
        .toFixed(2)
    );
  }

  isUnpaid(invoice: Invoice): boolean {
    return (invoice.balance ?? 0) > 0 && invoice.status !== 'CANCELLED';
  }
}
