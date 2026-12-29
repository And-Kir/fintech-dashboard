/// <reference lib="webworker" />

import { generateBatch, loadProducerWasm } from './producer-wasm';
import { StartMessage, WorkerMessage } from './producer.model';

addEventListener('message', async ({ data }: MessageEvent<StartMessage>) => {
  try {
    const wasm = await loadProducerWasm(data.wasmUrl);
    wasm.init(data.seed, data.instrumentCount);
    send({ type: 'batch', updates: generateBatch(wasm, data.updatesPerBatch) });
  } catch (error) {
    console.error(error);
    send({ type: 'error', message: 'The market data generator could not be loaded.' });
  }
});

function send(message: WorkerMessage): void {
  postMessage(message);
}
