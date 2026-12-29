import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { MarketStore } from './core/producer/market-store';
import { InstrumentMetrics } from './core/producer/producer.model';

describe('App', () => {
  const createStore = () => ({
    metrics: signal<InstrumentMetrics[]>([]),
    error: signal<string | null>(null),
    start: vi.fn(),
  });

  async function render(store: ReturnType<typeof createStore>): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [{ provide: MarketStore, useValue: store }] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('starts the producer once and shows the metrics it sends', async () => {
    const store = createStore();
    store.metrics.set([
      { lastPriceCents: 10200, spreadCents: 4, volume: 40, vwapCents: 10150, imbalance: 0.2 },
    ]);

    const page = await render(store);

    expect(store.start).toHaveBeenCalledOnce();
    expect(page.querySelector('li')?.textContent).toContain(
      'Instrument 0: price 10200, spread 4, volume 40, VWAP 10150, imbalance 0.2',
    );
  });

  it('shows the error instead of the metrics', async () => {
    const store = createStore();
    store.error.set('The market data generator could not be loaded.');

    const page = await render(store);

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');
    expect(page.querySelector('li')).toBeNull();
  });
});
