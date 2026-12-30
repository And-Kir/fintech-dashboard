import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { MarketStore } from './core/producer/market-store';
import { DEFAULT_SETTINGS } from './core/producer/producer.constants';

describe('App', () => {
  const createStore = () => ({
    settings: signal(DEFAULT_SETTINGS),
    metrics: signal([]),
    status: signal('starting'),
    error: signal<string | null>(null),
    start: vi.fn(),
  });

  let store: ReturnType<typeof createStore>;

  beforeEach(() => {
    store = createStore();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: MarketStore, useValue: store }],
    });
  });

  it.each([
    ['/', 'Dashboard'],
    ['/settings', 'Settings'],
    ['/unknown', 'Dashboard'],
  ])('opens %s as the %s page', async (url, title) => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();

    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('h1')?.textContent).toBe(title);
    expect(page.querySelector('[aria-current="page"]')?.textContent).toBe(title);
  });

  it('moves focus to the heading of the new page, but not when the app opens', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await fixture.whenStable();

    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(document.activeElement).toBe(document.body);

    await router.navigateByUrl('/settings');
    await fixture.whenStable();
    expect(document.activeElement?.textContent).toBe('Settings');
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it.each(['/', '/settings'])('shows a producer error at %s', async (url) => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    store.error.set('The market data generator could not be loaded.');
    await fixture.whenStable();

    const alert = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('The market data generator could not be loaded.');
  });

  it('starts the producer once and not again on navigation', async () => {
    TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/settings');
    await router.navigateByUrl('/');

    expect(store.start).toHaveBeenCalledOnce();
  });
});
