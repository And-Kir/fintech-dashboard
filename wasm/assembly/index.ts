// Simulated market data generator.
// `npm run build:wasm` compiles this file to public/producer.wasm.

const MAX_INSTRUMENTS = 50;
const MAX_UPDATES = 1000;

// Instrument, price in cents, quantity. The worker reads this number from Wasm.
export const FIELDS_PER_UPDATE: i32 = 3;

const START_PRICE = 10000;
const MIN_PRICE = 100;
const MAX_PRICE_STEP = 5;
const MAX_QUANTITY = 100;

// Last price of every instrument. Wasm memory keeps it between calls.
const prices = new StaticArray<i32>(MAX_INSTRUMENTS);

// Current batch. Every generate() call overwrites the previous one.
const output = new StaticArray<i32>(MAX_UPDATES * FIELDS_PER_UPDATE);

let instruments: i32 = 0;
let random: u32 = 1;

/** Starts a new run: all instruments go back to the start price. */
export function init(seed: u32, instrumentCount: i32): void {
  random = seed == 0 ? 1 : seed; // xorshift never leaves zero
  instruments = instrumentCount;

  for (let i = 0; i < instruments; i++) {
    prices[i] = START_PRICE;
  }
}

/** Writes `count` trades to Wasm memory and returns the address of the first one. */
export function generate(count: i32): usize {
  for (let i = 0; i < count; i++) {
    const instrument = nextRandom(instruments);
    const step = nextRandom(2 * MAX_PRICE_STEP + 1) - MAX_PRICE_STEP;
    prices[instrument] = max(MIN_PRICE, prices[instrument] + step);

    const offset = i * FIELDS_PER_UPDATE;
    output[offset] = instrument;
    output[offset + 1] = prices[instrument];
    output[offset + 2] = 1 + nextRandom(MAX_QUANTITY);
  }

  return changetype<usize>(output);
}

/** Pseudo-random integer from 0 to limit - 1 (xorshift32). */
function nextRandom(limit: u32): i32 {
  random ^= random << 13;
  random ^= random >> 17;
  random ^= random << 5;
  return <i32>(random % limit);
}
