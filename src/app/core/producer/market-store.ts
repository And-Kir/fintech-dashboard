import { Service, signal } from '@angular/core';
import { MarketUpdate, StartMessage, WorkerMessage } from './producer.model';

@Service()
export class MarketStore {
  private readonly latestUpdates = signal<MarketUpdate[]>([]);
  private readonly latestError = signal<string | null>(null);

  readonly updates = this.latestUpdates.asReadonly();
  readonly error = this.latestError.asReadonly();

  start(): void {
    const worker = new Worker(new URL('./producer.worker', import.meta.url), { type: 'module' });

    worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => this.receive(data);
    worker.onerror = () => this.latestError.set('The market data worker has failed.');

    const message: StartMessage = {
      type: 'start',
      // Full address: inside the worker a relative one would start from the worker file.
      wasmUrl: new URL('producer.wasm', document.baseURI).href,
      seed: Date.now(),
      instrumentCount: 5,
      updatesPerBatch: 100,
    };
    worker.postMessage(message);
  }

  private receive(message: WorkerMessage): void {
    if (message.type === 'batch') {
      this.latestUpdates.set(message.updates);
    } else {
      this.latestError.set(message.message);
    }
  }
}
