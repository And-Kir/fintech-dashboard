import { addUpdates, calculateMetrics, createStates } from './metrics';
import {
  InstrumentMetrics,
  InstrumentState,
  ProducerSettings,
  ProducerWasm,
} from '../producer.model';
import { generateBatch } from './producer-wasm';

/** Generates batches on a timer and reports the metrics after each one. */
export class Producer {
  private wasm: ProducerWasm | null = null;
  private states: InstrumentState[] = [];
  private paused = false;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(
    private readonly settings: ProducerSettings,
    private readonly onMetrics: (metrics: InstrumentMetrics[]) => void,
  ) {}

  start(wasm: ProducerWasm, seed: number): void {
    const { instrumentCount, updatesPerBatch } = this.settings;

    wasm.init(seed, instrumentCount, updatesPerBatch);
    this.states = createStates(instrumentCount);
    this.wasm = wasm;
    this.updateTimer();
  }

  /** Also works before start(): the producer then waits for resume(). */
  pause(): void {
    this.paused = true;
    this.updateTimer();
  }

  resume(): void {
    this.paused = false;
    this.updateTimer();
  }

  private updateTimer(): void {
    clearInterval(this.timer);

    const wasm = this.wasm;
    if (wasm && !this.paused) {
      this.timer = setInterval(() => this.generate(wasm), this.settings.batchIntervalMs);
    }
  }

  private generate(wasm: ProducerWasm): void {
    this.states = addUpdates(this.states, generateBatch(wasm, this.settings.updatesPerBatch));
    this.onMetrics(this.states.map(calculateMetrics));
  }
}
