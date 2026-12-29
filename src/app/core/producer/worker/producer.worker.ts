/// <reference lib="webworker" />

import { Producer } from './producer';
import { loadProducerWasm } from './producer-wasm';
import { StartMessage, WorkerMessage } from '../producer.model';

addEventListener('message', async ({ data }: MessageEvent<StartMessage>) => {
  const producer = new Producer(data.settings, (metrics) => send({ type: 'snapshot', metrics }));

  try {
    producer.start(await loadProducerWasm(data.wasmUrl), data.seed);
  } catch (error) {
    console.error(error);
    send({ type: 'error', message: 'The market data generator could not be loaded.' });
  }
});

function send(message: WorkerMessage): void {
  postMessage(message);
}
