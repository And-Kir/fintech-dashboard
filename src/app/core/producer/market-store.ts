import { Service, signal } from '@angular/core';
import { InstrumentMetrics, StartMessage, WorkerMessage } from './producer.model';

@Service()
export class MarketStore {
  private readonly latestMetrics = signal<InstrumentMetrics[]>([]);
  private readonly latestError = signal<string | null>(null);

  readonly metrics = this.latestMetrics.asReadonly();
  readonly error = this.latestError.asReadonly();

  start(): void {
    const worker = new Worker(new URL('./worker/producer.worker', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => this.receive(data);
    worker.onerror = () => this.latestError.set('The market data worker has failed.');

    const message: StartMessage = {
      type: 'start',
      // Full address: inside the worker a relative one would start from the worker file.
      wasmUrl: new URL('producer.wasm', document.baseURI).href,
      seed: Date.now(),
      settings: { instrumentCount: 5, updatesPerBatch: 100, batchIntervalMs: 500 },
    };
    worker.postMessage(message);
  }

  private receive(message: WorkerMessage): void {
    if (message.type === 'snapshot') {
      this.latestMetrics.set(message.metrics);
    } else {
      this.latestError.set(message.message);
    }
  }
}
