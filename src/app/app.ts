import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MarketStore } from './core/producer/market-store';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  protected readonly store = inject(MarketStore);

  constructor() {
    this.store.start();
  }

  /** Lets a screen reader announce the new page. Not needed when the app has just opened. */
  protected focusHeading(main: HTMLElement): void {
    if (this.router.navigated) {
      main.querySelector('h1')?.focus();
    }
  }
}
