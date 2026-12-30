import { readFileSync } from 'node:fs';
import { addUpdates, calculateMetrics, createStates } from './metrics';
import { Producer } from './producer';
import { generateBatch } from './producer-wasm';
import { InstrumentMetrics, ProducerWasm } from '../producer.model';

describe('Producer', () => {
  const wasmModule = new WebAssembly.Module(readFileSync('public/producer.wasm'));
  const settings = { instrumentCount: 5, updatesPerBatch: 100, batchIntervalMs: 500 };
  const seed = 42;

  const loadWasm = () => new WebAssembly.Instance(wasmModule).exports as unknown as ProducerWasm;

  function createProducer() {
    const onMetrics = vi.fn<(metrics: InstrumentMetrics[]) => void>();
    return { producer: new Producer(settings, onMetrics), onMetrics };
  }

  /** Metrics after the given number of trades, calculated without the producer. */
  function metricsAfter(trades: number): InstrumentMetrics[] {
    const wasm = loadWasm();
    wasm.init(seed, settings.instrumentCount, trades);
    const states = createStates(settings.instrumentCount);
    return addUpdates(states, generateBatch(wasm, trades)).map(calculateMetrics);
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('generates one batch per interval', () => {
    const { producer, onMetrics } = createProducer();
    producer.start(loadWasm(), seed);

    vi.advanceTimersByTime(499);
    expect(onMetrics).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onMetrics).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    expect(onMetrics).toHaveBeenCalledTimes(3);
  });

  it('adds every batch to the totals', () => {
    const { producer, onMetrics } = createProducer();
    producer.start(loadWasm(), seed);

    vi.advanceTimersByTime(1500);

    expect(onMetrics.mock.calls).toEqual([
      [metricsAfter(100)],
      [metricsAfter(200)],
      [metricsAfter(300)],
    ]);
  });

  it('generates nothing while paused', () => {
    const { producer, onMetrics } = createProducer();
    producer.start(loadWasm(), seed);
    vi.advanceTimersByTime(500);

    producer.pause();
    vi.advanceTimersByTime(60_000);

    expect(onMetrics).toHaveBeenCalledTimes(1);
  });

  it('keeps the totals after a pause and does not catch up', () => {
    const { producer, onMetrics } = createProducer();
    producer.start(loadWasm(), seed);
    vi.advanceTimersByTime(500);
    producer.pause();
    vi.advanceTimersByTime(60_000);

    producer.resume();
    vi.advanceTimersByTime(499);
    expect(onMetrics).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    expect(onMetrics).toHaveBeenCalledTimes(2);
    expect(onMetrics).toHaveBeenLastCalledWith(metricsAfter(200));
  });

  it('remembers a pause requested before Wasm is loaded', () => {
    const { producer, onMetrics } = createProducer();
    producer.pause();
    producer.start(loadWasm(), seed);

    vi.advanceTimersByTime(60_000);
    expect(onMetrics).not.toHaveBeenCalled();

    producer.resume();
    vi.advanceTimersByTime(500);
    expect(onMetrics).toHaveBeenCalledTimes(1);
  });

  it('does not generate faster after a repeated resume', () => {
    const { producer, onMetrics } = createProducer();
    producer.start(loadWasm(), seed);
    producer.resume();
    producer.resume();

    vi.advanceTimersByTime(500);

    expect(onMetrics).toHaveBeenCalledTimes(1);
  });
});
