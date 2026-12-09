
import {
  Component,
  OnInit,
  OnDestroy,
  ElementRef,
  inject,
  signal,
  viewChild
} from '@angular/core';

import { DecimalPipe } from '@angular/common';

import { HttpErrorResponse } from '@angular/common/http';

import { Chart, registerables } from 'chart.js';

import { ErpService, ReportSummary } from '../../../services/erp.service';

Chart.register(...registerables);

interface CategoryDatum {
  category: string;
  quantity: number;
  revenue: number;
}

interface ProductDatum {
  productId: number;
  name: string;
  image: string | null;
  quantity: number;
  revenue: number;
}

interface MonthDatum {
  label: string;
  revenue: number;
  orders: number;
}

@Component({
  selector: 'app-erp-analytics',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './analytics.html',
  styleUrl: './analytics.css'
})
export class ErpAnalytics implements OnInit, OnDestroy {

  private erp = inject(ErpService);

  // =====================================
  // Références canvas
  // =====================================

  private monthlyCanvas = viewChild<ElementRef<HTMLCanvasElement>>('monthlyCanvas');
  private categoryCanvas = viewChild<ElementRef<HTMLCanvasElement>>('categoryCanvas');

  private monthlyChart?: Chart;
  private categoryChart?: Chart;

  // =====================================
  // État
  // =====================================

  loading = signal(true);
  errorMessage = signal('');

  summary = signal<ReportSummary | null>(null);
  monthly = signal<MonthDatum[]>([]);
  byCategory = signal<CategoryDatum[]>([]);
  topProducts = signal<ProductDatum[]>([]);

  // =====================================
  // Initialisation
  // =====================================

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.monthlyChart?.destroy();
    this.categoryChart?.destroy();
  }

  // =====================================
  // Chargement
  // =====================================

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    let pending = 4;

    const done = () => {
      pending -= 1;
      if (pending === 0) {
        this.loading.set(false);
        setTimeout(() => this.renderCharts(), 0);
      }
    };

    const fail = (error: HttpErrorResponse) => {
      if (this.erp.handleAuthError(error.status)) return;
      this.errorMessage.set('Impossible de charger les rapports.');
      pending = 0;
      this.loading.set(false);
    };

    this.erp.getSummary().subscribe({
      next: (r) => { this.summary.set(r.summary); done(); },
      error: fail
    });

    this.erp.getMonthlySales().subscribe({
      next: (r) => { this.monthly.set(r.data); done(); },
      error: fail
    });

    this.erp.getSalesByCategory().subscribe({
      next: (r) => { this.byCategory.set(r.data); done(); },
      error: fail
    });

    this.erp.getTopProducts().subscribe({
      next: (r) => { this.topProducts.set(r.data); done(); },
      error: fail
    });
  }

  // =====================================
  // Graphiques
  // =====================================

  private renderCharts(): void {

    const months = this.monthly();
    const categories = this.byCategory();

    // Ventes mensuelles
    const monthlyEl = this.monthlyCanvas()?.nativeElement;

    if (monthlyEl) {
      this.monthlyChart?.destroy();

      this.monthlyChart = new Chart(monthlyEl, {
        type: 'bar',
        data: {
          labels: months.map(m => m.label),
          datasets: [
            {
              label: 'Chiffre d\'affaires (TND)',
              data: months.map(m => m.revenue),
              backgroundColor: 'rgba(192, 103, 63, 0.75)',
              borderColor: '#C0673F',
              borderWidth: 1,
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => `${Number(ctx.parsed.y ?? 0).toFixed(2)} TND`
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { callback: (v) => `${v} TND` },
              grid: { color: 'rgba(74, 44, 32, 0.06)' }
            },
            x: { grid: { display: false } }
          }
        }
      });
    }

    // Répartition par catégorie
    const categoryEl = this.categoryCanvas()?.nativeElement;

    if (categoryEl) {
      this.categoryChart?.destroy();

      const palette = [
        '#C0673F',
        '#C9A24B',
        '#4A2C20',
        '#D98B6A',
        '#8A6414',
        '#A04D2E'
      ];

      this.categoryChart = new Chart(categoryEl, {
        type: 'doughnut',
        data: {
          labels: categories.map(c => c.category),
          datasets: [
            {
              data: categories.map(c => c.revenue),
              backgroundColor: categories.map(
                (_, i) => palette[i % palette.length]
              ),
              borderColor: '#fff',
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom' },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.label} : ${Number(ctx.parsed).toFixed(2)} TND`
              }
            }
          }
        }
      });
    }
  }

  // =====================================
  // Helpers d'affichage
  // =====================================

  maxProductRevenue(): number {
    return this.topProducts().reduce(
      (max, p) => Math.max(max, p.revenue),
      0
    );
  }

  barWidth(revenue: number): number {
    const max = this.maxProductRevenue();
    return max > 0 ? Math.round((revenue / max) * 100) : 0;
  }
}
