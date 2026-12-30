import { readFileSync } from 'node:fs';
import { generateBatch } from './producer-wasm';
import { ProducerWasm } from '../producer.model';

describe('Wasm generator', () => {
  const wasmModule = new WebAssembly.Module(readFileSync('public/producer.wasm'));

  function createProducer(
    seed: number,
    instrumentCount: number,
    updatesPerBatch = 1000,
  ): ProducerWasm {
    const instance = new WebAssembly.Instance(wasmModule);
    const producer = instance.exports as unknown as ProducerWasm;
    producer.init(seed, instrumentCount, updatesPerBatch);
    return producer;
  }

  it.each([1, 100, 1000])('fills a batch of %i updates', (count) => {
    const updates = generateBatch(createProducer(42, 5), count);

    expect(updates).toHaveLength(count);
    expect(updates.every((update) => update.tradeQuantity > 0)).toBe(true);
  });

  it('fails when the batch does not fit into memory', () => {
    const producer = createProducer(42, 5);

    expect(() => generateBatch(producer, 1001)).toThrow();
  });

  it('has no limits of its own: the memory depends on the settings', () => {
    const updates = generateBatch(createProducer(42, 60, 5000), 5000);

    expect(updates).toHaveLength(5000);
    expect(new Set(updates.map((update) => update.instrument)).size).toBe(60);
  });

  it('generates valid values', () => {
    for (const update of generateBatch(createProducer(42, 50), 1000)) {
      expect(update.bidCents).toBeGreaterThan(0);
      expect(update.bidCents).toBeLessThan(update.askCents);
      expect([update.bidCents, update.askCents]).toContain(update.priceCents);
      expect(update.tradeQuantity).toBeGreaterThan(0);
      expect(update.bidQuantity).toBeGreaterThanOrEqual(0);
      expect(update.askQuantity).toBeGreaterThanOrEqual(0);
    }
  });

  it('generates updates for every instrument and no others', () => {
    const updates = generateBatch(createProducer(42, 3), 1000);
    const instruments = new Set(updates.map((update) => update.instrument));

    expect([...instruments].sort()).toEqual([0, 1, 2]);
  });

  it('changes the bid by at most 5 cents at a time', () => {
    const bids = generateBatch(createProducer(42, 1), 1000).map((update) => update.bidCents);
    const steps = bids.slice(1).map((bid, index) => Math.abs(bid - bids[index]));

    expect(Math.max(...steps)).toBe(5);
  });

  it('never lets the bid fall below $1.00', () => {
    // With this seed the bid reaches the minimum after about 900 batches.
    const producer = createProducer(206, 1);
    let lowestBid = Infinity;

    for (let batch = 0; batch < 1000; batch++) {
      for (const { bidCents } of generateBatch(producer, 1000)) {
        lowestBid = Math.min(lowestBid, bidCents);
      }
    }

    expect(lowestBid).toBe(100);
  });

  it('continues from the previous batch', () => {
    const inTwoBatches = createProducer(42, 5);
    const inOneBatch = createProducer(42, 5);

    expect([...generateBatch(inTwoBatches, 100), ...generateBatch(inTwoBatches, 100)]).toEqual(
      generateBatch(inOneBatch, 200),
    );
  });

  it('repeats the data for the same seed and changes it for another one', () => {
    const batch = generateBatch(createProducer(42, 5), 100);

    expect(generateBatch(createProducer(42, 5), 100)).toEqual(batch);
    expect(generateBatch(createProducer(43, 5), 100)).not.toEqual(batch);
  });
});
