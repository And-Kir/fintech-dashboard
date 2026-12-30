// Simulated market data generator.
// `npm run build:wasm` compiles this file to public/producer.wasm.

// Instrument, trade price and quantity, bid, ask, bid and ask quantities.
export const FIELDS_PER_UPDATE: i32 = 7;

const START_PRICE = 10000;
const MIN_PRICE = 100;
const MAX_PRICE_STEP = 5;
const MAX_SPREAD = 5;
const MAX_TRADE_QUANTITY = 100;
const MAX_BOOK_QUANTITY = 1000;

// Last bid price of every instrument. Wasm memory keeps it between calls.
let bidPrices = new StaticArray<i32>(0);

// Current batch. Every generate() call overwrites the previous one.
let output = new StaticArray<i32>(0);

let instruments: i32 = 0;
let random: u32 = 1;

/** Starts a new run: reserves memory for its settings and sets the start prices. */
export function init(seed: u32, instrumentCount: i32, updatesPerBatch: i32): void {
  random = seed == 0 ? 1 : seed; // xorshift never leaves zero
  instruments = instrumentCount;
  bidPrices = new StaticArray<i32>(instrumentCount);
  output = new StaticArray<i32>(updatesPerBatch * FIELDS_PER_UPDATE);

  for (let i = 0; i < instruments; i++) {
    bidPrices[i] = START_PRICE;
  }
}

/** Writes `count` trades to Wasm memory and returns the address of the first one. */
export function generate(count: i32): usize {
  for (let i = 0; i < count; i++) {
    const instrument = nextRandom(instruments);
    const step = nextRandom(2 * MAX_PRICE_STEP + 1) - MAX_PRICE_STEP;
    const bid = max(MIN_PRICE, bidPrices[instrument] + step);
    const ask = bid + 1 + nextRandom(MAX_SPREAD);
    bidPrices[instrument] = bid;

    const offset = i * FIELDS_PER_UPDATE;
    output[offset] = instrument;
    output[offset + 1] = nextRandom(2) == 0 ? bid : ask;
    output[offset + 2] = 1 + nextRandom(MAX_TRADE_QUANTITY);
    output[offset + 3] = bid;
    output[offset + 4] = ask;
    output[offset + 5] = nextRandom(MAX_BOOK_QUANTITY + 1);
    output[offset + 6] = nextRandom(MAX_BOOK_QUANTITY + 1);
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
