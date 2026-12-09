
import { Component, OnInit, inject, signal } from '@angular/core';

import { DecimalPipe, DatePipe } from '@angular/common';

import { FormsModule } from '@angular/forms';

import { HttpErrorResponse } from '@angular/common/http';

import {
  ErpService,
  StockItem,
  StockMovement
} from '../../../services/erp.service';

interface StockForm {
  name: string;
  sku: string;
  type: 'RAW_MATERIAL' | 'FINISHED';
  unit: string;
  quantity: number;
  minQuantity: number;
  unitCost: number;
}

interface MovementForm {
  type: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  reason: string;
}

@Component({
  selector: 'app-erp-stock',
  standalone: true,
  imports: [FormsModule, DecimalPipe, DatePipe],
  templateUrl: './stock.html',
  styleUrl: './stock.css'
})
export class ErpStock implements OnInit {

  private erp = inject(ErpService);

  // =====================================
  // État
  // =====================================

  items = signal<StockItem[]>([]);
  loading = signal(true);
  errorMessage = signal('');

  search = signal('');
  typeFilter = signal<'ALL' | 'RAW_MATERIAL' | 'FINISHED'>('ALL');
  lowOnly = signal(false);

  saving = signal(false);

  // =====================================
  // Formulaire article
  // =====================================

  showForm = signal(false);
  editingId = signal<number | null>(null);

  form: StockForm = this.emptyForm();

  // =====================================
  // Mouvements
  // =====================================

  movementItem = signal<StockItem | null>(null);
  movements = signal<StockMovement[]>([]);
  movementsLoading = signal(false);

  movementForm: MovementForm = {
    type: 'IN',
    quantity: 1,
    reason: ''
  };

  // =====================================
  // Initialisation
  // =====================================

  ngOnInit(): void {
    this.load();
  }

  private emptyForm(): StockForm {
    return {
      name: '',
      sku: '',
      type: 'RAW_MATERIAL',
      unit: 'kg',
      quantity: 0,
      minQuantity: 0,
      unitCost: 0
    };
  }

  // =====================================
  // Chargement
  // =====================================

  load(): void {

    this.loading.set(true);
    this.errorMessage.set('');

    this.erp.getStock({
      search: this.search(),
      type: this.typeFilter(),
      lowOnly: this.lowOnly()
    }).subscribe({
      next: (response) => {
        this.items.set(response.items);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set('Impossible de charger le stock.');
      }
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.load();
  }

  onTypeChange(value: string): void {
    this.typeFilter.set(value as 'ALL' | 'RAW_MATERIAL' | 'FINISHED');
    this.load();
  }

  toggleLowOnly(): void {
    this.lowOnly.set(!this.lowOnly());
    this.load();
  }

  // =====================================
  // Création / édition
  // =====================================

  openCreate(): void {
    this.editingId.set(null);
    this.form = this.emptyForm();
    this.showForm.set(true);
  }

  openEdit(item: StockItem): void {
    this.editingId.set(item.id);
    this.form = {
      name: item.name,
      sku: item.sku || '',
      type: item.type,
      unit: item.unit,
      quantity: item.quantity,
      minQuantity: item.minQuantity,
      unitCost: item.unitCost
    };
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
  }

  saveItem(): void {

    if (!this.form.name.trim() || this.saving()) {
      return;
    }

    this.saving.set(true);

    const id = this.editingId();

    const request = id === null
      ? this.erp.createStockItem(this.form)
      : this.erp.updateStockItem(id, this.form);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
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

  deleteItem(item: StockItem): void {

    if (!confirm(`Supprimer l'article « ${item.name} » ?`)) {
      return;
    }

    this.erp.deleteStockItem(item.id).subscribe({
      next: () => this.load(),
      error: (error: HttpErrorResponse) => {
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set('Suppression impossible.');
      }
    });
  }

  // =====================================
  // Mouvements de stock
  // =====================================

  openMovements(item: StockItem): void {
    this.movementItem.set(item);
    this.movementForm = { type: 'IN', quantity: 1, reason: '' };
    this.movements.set([]);

    this.movementsLoading.set(true);

    this.erp.getMovements(item.id).subscribe({
      next: (response) => {
        this.movements.set(response.movements);
        this.movementsLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.movementsLoading.set(false);
        if (this.erp.handleAuthError(error.status)) return;
      }
    });
  }

  closeMovements(): void {
    this.movementItem.set(null);
  }

  submitMovement(): void {

    const item = this.movementItem();

    if (!item || this.saving()) {
      return;
    }

    this.saving.set(true);

    this.erp.createMovement(item.id, this.movementForm).subscribe({
      next: (response) => {
        this.saving.set(false);
        this.movementForm = { type: 'IN', quantity: 1, reason: '' };
        this.movementItem.set(response.item);
        this.openMovements(response.item);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        if (this.erp.handleAuthError(error.status)) return;
        this.errorMessage.set(
          error.error?.message || 'Mouvement impossible.'
        );
      }
    });
  }

  // =====================================
  // Helpers d'affichage
  // =====================================

  isLow(item: StockItem): boolean {
    return item.quantity <= item.minQuantity;
  }

  typeLabel(type: string): string {
    return type === 'RAW_MATERIAL' ? 'Matière première' : 'Produit fini';
  }

  movementLabel(type: string): string {
    switch (type) {
      case 'IN': return 'Entrée';
      case 'OUT': return 'Sortie';
      default: return 'Ajustement';
    }
  }

  stockValue(): number {
    return this.items().reduce(
      (sum, item) => sum + item.quantity * item.unitCost,
      0
    );
  }

  lowCount(): number {
    return this.items().filter(item => this.isLow(item)).length;
  }
}
