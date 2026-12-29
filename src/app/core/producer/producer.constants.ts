import { InstrumentMetrics, ProducerSettings } from './producer.model';

export const DEFAULT_SETTINGS: ProducerSettings = {
  instrumentCount: 5,
  updatesPerBatch: 100,
  batchIntervalMs: 500,
};

/** Shown for every instrument until its first trade. */
export const EMPTY_METRICS: InstrumentMetrics = {
  lastPriceCents: null,
  spreadCents: null,
  volume: 0,
  vwapCents: null,
  imbalance: null,
};
