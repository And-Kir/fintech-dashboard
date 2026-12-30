import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { MarketStore } from './core/producer/market-store';

describe('App', () => {
  const createStore = () => ({
    metrics: signal([]),
    status: signal('starting'),
    error: signal(null),
    start: vi.fn(),
  });

  let store: ReturnType<typeof createStore>;

  beforeEach(() => {
    store = createStore();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: MarketStore, useValue: store }],
    });
  });

  it('starts the producer once', () => {
    TestBed.createComponent(App);

    expect(store.start).toHaveBeenCalledOnce();
  });

  it.each(['/', '/unknown'])('opens the dashboard at %s', async (url) => {
    const harness = await RouterTestingHarness.create(url);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Dashboard');
  });
});
