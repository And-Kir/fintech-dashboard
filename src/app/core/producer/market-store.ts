import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { DEFAULT_SETTINGS, EMPTY_METRICS } from './producer.constants';
import {
  InstrumentMetrics,
  PageMessage,
  ProducerSettings,
  ProducerStatus,
  WorkerMessage,
} from './producer.model';

@Service()
export class MarketStore {
  private readonly currentSettings = signal(DEFAULT_SETTINGS);
  private readonly latestMetrics = signal<InstrumentMetrics[]>([]);
  private readonly latestError = signal<string | null>(null);
  private readonly ready = signal(false);
  private readonly paused = signal(false);

  readonly settings = this.currentSettings.asReadonly();
  readonly metrics = this.latestMetrics.asReadonly();
  readonly error = this.latestError.asReadonly();
  readonly status = computed<ProducerStatus>(() => {
    if (this.latestError()) return 'error';
    if (this.paused()) return 'paused';
    return this.ready() ? 'running' : 'starting';
  });

  private worker: Worker | undefined;
  private runId = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.worker?.terminate());
  }

  /** Starts a new run and drops everything from the previous one. */
  start(settings = DEFAULT_SETTINGS): void {
    this.worker?.terminate();
    const runId = ++this.runId;

    this.currentSettings.set(settings);
    this.latestMetrics.set(Array<InstrumentMetrics>(settings.instrumentCount).fill(EMPTY_METRICS));
    this.latestError.set(null);
    this.ready.set(false);
    this.paused.set(false);

    this.worker = new Worker(new URL('./worker/producer.worker', import.meta.url), {
      type: 'module',
    });
    this.worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => this.receive(data);
    this.worker.onerror = () =>
      this.receive({ type: 'error', runId, message: 'The market data worker has failed.' });

    this.send({
      type: 'start',
      runId,
      // Full address: inside the worker a relative one would start from the worker file.
      wasmUrl: new URL('producer.wasm', document.baseURI).href,
      seed: Date.now(),
      settings,
    });
  }

  pause(): void {
    this.paused.set(true);
    this.send({ type: 'pause' });
  }

  resume(): void {
    this.paused.set(false);
    this.send({ type: 'resume' });
  }

  private send(message: PageMessage): void {
    this.worker?.postMessage(message);
  }

  private receive(message: WorkerMessage): void {
    if (message.runId !== this.runId) return;

    switch (message.type) {
      case 'ready':
        this.ready.set(true);
        break;
      case 'snapshot':
        this.latestMetrics.set(message.metrics);
        break;
      case 'error':
        this.latestError.set(message.message);
        this.worker?.terminate();
        break;
    }
  }
}
