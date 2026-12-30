import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MarketStore } from '../../core/producer/market-store';
import { InstrumentMetrics, ProducerStatus } from '../../core/producer/producer.model';
import { Dashboard } from './dashboard';
import { SYMBOLS } from './dashboard.constants';

describe('Dashboard', () => {
  const row: InstrumentMetrics = {
    lastPriceCents: 10200,
    spreadCents: 4,
    volume: 1040,
    vwapCents: 10150,
    imbalance: 0.2,
  };
  const emptyRow: InstrumentMetrics = {
    lastPriceCents: null,
    spreadCents: null,
    volume: 0,
    vwapCents: null,
    imbalance: null,
  };

  const createStore = () => ({
    metrics: signal([row, emptyRow]),
    status: signal<ProducerStatus>('running'),
    error: signal<string | null>(null),
    pause: vi.fn(),
    resume: vi.fn(),
  });

  let store: ReturnType<typeof createStore>;

  beforeEach(() => (store = createStore()));

  async function render(): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [{ provide: MarketStore, useValue: store }] });
    const fixture = TestBed.createComponent(Dashboard);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  const readRows = (page: HTMLElement) =>
    [...page.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.children].map((cell) => cell.textContent),
    );

  it('shows a formatted row for every instrument, with dashes for unavailable values', async () => {
    const page = await render();

    expect(readRows(page)).toEqual([
      ['ALFA', '$102.00', '$0.04', '1,040', '$101.50', '+0.20'],
      ['BETA', '—', '—', '0', '—', '—'],
    ]);
  });

  it('pauses a running producer', async () => {
    const page = await render();
    const button = page.querySelector('button')!;

    expect(page.querySelector('[role="status"]')?.textContent?.trim()).toBe('Running');
    expect(button.textContent?.trim()).toBe('Pause');

    button.click();
    expect(store.pause).toHaveBeenCalledOnce();
    expect(store.resume).not.toHaveBeenCalled();
  });

  it('resumes a paused producer', async () => {
    store.status.set('paused');
    const page = await render();
    const button = page.querySelector('button')!;

    expect(page.querySelector('[role="status"]')?.textContent?.trim()).toBe('Paused');
    expect(button.textContent?.trim()).toBe('Resume');

    button.click();
    expect(store.resume).toHaveBeenCalledOnce();
    expect(store.pause).not.toHaveBeenCalled();
  });

  it('shows the error instead of the table', async () => {
    store.status.set('error');
    store.error.set('The market data generator could not be loaded.');
    const page = await render();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');
    expect(page.querySelector('table')).toBeNull();
    expect(page.querySelector('button')?.disabled).toBe(true);
  });

  it('has a unique symbol for each of the 50 possible instruments', () => {
    expect(new Set(SYMBOLS).size).toBe(50);
  });
});
