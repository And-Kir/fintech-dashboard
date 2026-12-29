import { InstrumentMetrics, InstrumentState, MarketUpdate } from '../producer.model';

/** State of a new run: no trades yet. The array index is the instrument number. */
export function createStates(instrumentCount: number): InstrumentState[] {
  return Array.from({ length: instrumentCount }, () => ({
    latest: null,
    volume: 0,
    tradedCents: 0,
  }));
}

/** Counts every trade once and returns the new state of all instruments. */
export function addUpdates(states: InstrumentState[], updates: MarketUpdate[]): InstrumentState[] {
  const result = [...states];

  for (const update of updates) {
    const { volume, tradedCents } = result[update.instrument];

    result[update.instrument] = {
      latest: update,
      volume: volume + update.tradeQuantity,
      tradedCents: tradedCents + update.priceCents * update.tradeQuantity,
    };
  }

  return result;
}

export function calculateMetrics(state: InstrumentState): InstrumentMetrics {
  const { latest, volume, tradedCents } = state;

  return {
    lastPriceCents: latest ? latest.priceCents : null,
    spreadCents: latest ? latest.askCents - latest.bidCents : null,
    volume,
    vwapCents: divide(tradedCents, volume),
    imbalance: latest
      ? divide(latest.bidQuantity - latest.askQuantity, latest.bidQuantity + latest.askQuantity)
      : null,
  };
}

function divide(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}
