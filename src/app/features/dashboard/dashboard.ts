import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ImbalancePipe } from '../../core/pipes/imbalance-pipe';
import { PricePipe } from '../../core/pipes/price-pipe';
import { MarketStore } from '../../core/producer/market-store';
import { SYMBOLS } from './dashboard.constants';

@Component({
  imports: [DecimalPipe, ImbalancePipe, PricePipe, TitleCasePipe],
  selector: 'app-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  protected readonly store = inject(MarketStore);
  protected readonly rows = computed(() =>
    this.store.metrics().map((metrics, index) => ({ symbol: SYMBOLS[index], ...metrics })),
  );

  protected togglePause(): void {
    if (this.store.status() === 'paused') {
      this.store.resume();
    } else {
      this.store.pause();
    }
  }
}
