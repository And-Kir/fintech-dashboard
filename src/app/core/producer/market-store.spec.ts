import { TestBed } from '@angular/core/testing';
import { MarketStore } from './market-store';
import { InstrumentMetrics, PageMessage, WorkerMessage } from './producer.model';

describe('MarketStore', () => {
  class FakeWorker {
    onmessage?: (event: { data: WorkerMessage }) => void;
    onerror?: () => void;
    readonly postMessage = vi.fn<(message: PageMessage) => void>();
    readonly terminate = vi.fn();

    constructor() {
      workers.push(this);
    }

    reply(message: WorkerMessage): void {
      this.onmessage?.({ data: message });
    }
  }

  let workers: FakeWorker[];
  let store: MarketStore;

  const defaults = { instrumentCount: 5, updatesPerBatch: 100, batchIntervalMs: 500 };
  const newSettings = { instrumentCount: 2, updatesPerBatch: 10, batchIntervalMs: 50 };
  const noData = {
    lastPriceCents: null,
    spreadCents: null,
    volume: 0,
    vwapCents: null,
    imbalance: null,
  };
  const metrics: InstrumentMetrics[] = [
    { lastPriceCents: 10200, spreadCents: 4, volume: 40, vwapCents: 10150, imbalance: 0.2 },
  ];

  beforeEach(() => {
    workers = [];
    vi.stubGlobal('Worker', FakeWorker);
    store = TestBed.inject(MarketStore);
    store.start();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('starts one worker with the default settings and shows no data yet', () => {
    expect(workers).toHaveLength(1);
    expect(workers[0].postMessage).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: 'start', runId: 1, settings: defaults }),
    );
    expect(store.settings()).toEqual(defaults);
    expect(store.status()).toBe('starting');
    expect(store.metrics()).toEqual([noData, noData, noData, noData, noData]);
  });

  it('is running when Wasm is loaded and shows the metrics it receives', () => {
    workers[0].reply({ type: 'ready', runId: 1 });
    workers[0].reply({ type: 'snapshot', runId: 1, metrics });

    expect(store.status()).toBe('running');
    expect(store.metrics()).toEqual(metrics);
  });

  it('pauses and resumes the same worker and keeps the values', () => {
    workers[0].reply({ type: 'ready', runId: 1 });
    workers[0].reply({ type: 'snapshot', runId: 1, metrics });

    store.pause();
    expect(workers[0].postMessage).toHaveBeenLastCalledWith({ type: 'pause' });
    expect(store.status()).toBe('paused');
    expect(store.metrics()).toEqual(metrics);

    store.resume();
    expect(workers[0].postMessage).toHaveBeenLastCalledWith({ type: 'resume' });
    expect(store.status()).toBe('running');
    expect(store.metrics()).toEqual(metrics);
    expect(workers).toHaveLength(1);
  });

  it('stays paused when messages sent before the pause arrive after it', () => {
    store.pause();
    workers[0].reply({ type: 'ready', runId: 1 });
    workers[0].reply({ type: 'snapshot', runId: 1, metrics });

    expect(store.status()).toBe('paused');
    expect(store.metrics()).toEqual(metrics);
  });

  it('starts a new run with new settings and no old values, even after a pause', () => {
    workers[0].reply({ type: 'ready', runId: 1 });
    workers[0].reply({ type: 'snapshot', runId: 1, metrics });
    store.pause();

    store.start(newSettings);

    expect(workers).toHaveLength(2);
    expect(workers[0].terminate).toHaveBeenCalledOnce();
    expect(workers[1].postMessage).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: 'start', runId: 2, settings: newSettings }),
    );
    expect(store.settings()).toEqual(newSettings);
    expect(store.status()).toBe('starting');
    expect(store.metrics()).toEqual([noData, noData]);
  });

  it('ignores everything from the previous run', () => {
    store.start(newSettings);

    workers[0].reply({ type: 'ready', runId: 1 });
    workers[0].reply({ type: 'snapshot', runId: 1, metrics });
    workers[0].reply({ type: 'error', runId: 1, message: 'Old error' });
    workers[0].onerror?.();

    expect(store.status()).toBe('starting');
    expect(store.metrics()).toEqual([noData, noData]);
    expect(store.error()).toBeNull();
    expect(workers[1].terminate).not.toHaveBeenCalled();
  });

  it('shows the error from the worker and stops it', () => {
    workers[0].reply({ type: 'error', runId: 1, message: 'Wasm is not loaded' });

    expect(store.status()).toBe('error');
    expect(store.error()).toBe('Wasm is not loaded');
    expect(workers[0].terminate).toHaveBeenCalledOnce();
  });

  it('recovers from a failed worker with a new run', () => {
    workers[0].onerror?.();
    expect(store.status()).toBe('error');
    expect(store.error()).toBe('The market data worker has failed.');

    store.start();
    workers[1].reply({ type: 'ready', runId: 2 });

    expect(store.status()).toBe('running');
    expect(store.error()).toBeNull();
  });

  it('stops the worker together with the app', () => {
    TestBed.resetTestingModule();

    expect(workers[0].terminate).toHaveBeenCalledOnce();
  });
});
