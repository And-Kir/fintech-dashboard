import { addUpdates, calculateMetrics, createStates } from './metrics';
import { MarketUpdate } from '../producer.model';

describe('metrics', () => {
  function createUpdate(values: Partial<MarketUpdate>): MarketUpdate {
    return {
      instrument: 0,
      priceCents: 10000,
      tradeQuantity: 1,
      bidCents: 10000,
      askCents: 10001,
      bidQuantity: 100,
      askQuantity: 100,
      ...values,
    };
  }

  // The example from the task: 10 units at $100, then 30 units at $102.
  const firstTrade = createUpdate({ priceCents: 10000, tradeQuantity: 10 });
  const secondTrade = createUpdate({
    priceCents: 10200,
    tradeQuantity: 30,
    bidCents: 10196,
    askCents: 10200,
    bidQuantity: 600,
    askQuantity: 400,
  });
  const exampleMetrics = {
    lastPriceCents: 10200,
    spreadCents: 4,
    volume: 40,
    vwapCents: 10150,
    imbalance: 0.2,
  };

  it('calculates the example from the task', () => {
    const [state] = addUpdates(createStates(1), [firstTrade, secondTrade]);

    expect(calculateMetrics(state)).toEqual(exampleMetrics);
  });

  it('keeps the totals between batches', () => {
    const afterFirstBatch = addUpdates(createStates(1), [firstTrade]);
    const [state] = addUpdates(afterFirstBatch, [secondTrade]);

    expect(calculateMetrics(state)).toEqual(exampleMetrics);
  });

  it('has zero volume and no other values before the first trade', () => {
    const [state] = createStates(1);

    expect(calculateMetrics(state)).toEqual({
      lastPriceCents: null,
      spreadCents: null,
      volume: 0,
      vwapCents: null,
      imbalance: null,
    });
  });

  it.each([
    { bidQuantity: 0, askQuantity: 0, expected: null },
    { bidQuantity: 500, askQuantity: 500, expected: 0 },
    { bidQuantity: 500, askQuantity: 0, expected: 1 },
    { bidQuantity: 0, askQuantity: 500, expected: -1 },
  ])(
    'has imbalance $expected for bid quantity $bidQuantity and ask quantity $askQuantity',
    ({ bidQuantity, askQuantity, expected }) => {
      const [state] = addUpdates(createStates(1), [createUpdate({ bidQuantity, askQuantity })]);

      expect(calculateMetrics(state).imbalance).toBe(expected);
    },
  );

  it('does not round VWAP', () => {
    const [state] = addUpdates(createStates(1), [
      createUpdate({ priceCents: 100, tradeQuantity: 1 }),
      createUpdate({ priceCents: 101, tradeQuantity: 2 }),
    ]);

    expect(calculateMetrics(state).vwapCents).toBeCloseTo(100.6667, 4);
  });

  it('keeps instruments separate', () => {
    const states = addUpdates(createStates(3), [
      firstTrade,
      createUpdate({ instrument: 1, priceCents: 5000, tradeQuantity: 7 }),
      secondTrade,
    ]);
    const [alfa, beta, gamma] = states.map(calculateMetrics);

    expect(alfa).toEqual(exampleMetrics);
    expect(beta).toMatchObject({ lastPriceCents: 5000, volume: 7, vwapCents: 5000 });
    expect(gamma).toMatchObject({ lastPriceCents: null, volume: 0, vwapCents: null });
  });
});
