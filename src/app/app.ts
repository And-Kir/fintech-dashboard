import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MarketStore } from './core/producer/market-store';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(MarketStore);

  constructor() {
    this.store.start();
  }
}
