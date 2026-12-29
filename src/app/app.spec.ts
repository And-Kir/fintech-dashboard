import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { MarketStore } from './core/producer/market-store';
import { MarketUpdate } from './core/producer/producer.model';

describe('App', () => {
  const createStore = () => ({
    updates: signal<MarketUpdate[]>([]),
    error: signal<string | null>(null),
    start: vi.fn(),
  });

  async function render(store: ReturnType<typeof createStore>): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [{ provide: MarketStore, useValue: store }] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('starts the producer once and shows the trades it sends', async () => {
    const store = createStore();
    store.updates.set([
      {
        instrument: 2,
        priceCents: 10004,
        tradeQuantity: 60,
        bidCents: 10001,
        askCents: 10004,
        bidQuantity: 600,
        askQuantity: 400,
      },
    ]);

    const page = await render(store);

    expect(store.start).toHaveBeenCalledOnce();
    expect(page.textContent).toContain('Trades received: 1');
    expect(page.querySelector('li')?.textContent).toContain(
      'Instrument 2, price 10004 cents, quantity 60',
    );
  });

  it('shows the error instead of the trades', async () => {
    const store = createStore();
    store.error.set('The market data generator could not be loaded.');

    const page = await render(store);

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');
    expect(page.textContent).not.toContain('Trades received');
  });
});
