import { MarketUpdate, ProducerWasm } from '../producer.model';

export async function loadProducerWasm(url: string): Promise<ProducerWasm> {
  const { instance } = await WebAssembly.instantiateStreaming(fetch(url));
  return instance.exports as unknown as ProducerWasm;
}

/** Generates a batch and copies it from Wasm memory into regular objects. */
export function generateBatch(wasm: ProducerWasm, count: number): MarketUpdate[] {
  const fieldsPerUpdate = wasm.FIELDS_PER_UPDATE.value;
  const address = wasm.generate(count);
  const numbers = new Int32Array(wasm.memory.buffer, address, count * fieldsPerUpdate);
  const updates: MarketUpdate[] = [];

  for (let i = 0; i < numbers.length; i += fieldsPerUpdate) {
    updates.push({
      instrument: numbers[i],
      priceCents: numbers[i + 1],
      tradeQuantity: numbers[i + 2],
      bidCents: numbers[i + 3],
      askCents: numbers[i + 4],
      bidQuantity: numbers[i + 5],
      askQuantity: numbers[i + 6],
    });
  }

  return updates;
}
