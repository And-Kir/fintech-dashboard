/// <reference lib="webworker" />

import { Producer } from './producer';
import { loadProducerWasm } from './producer-wasm';
import { PageMessage, StartMessage, WorkerMessage } from '../producer.model';

let producer: Producer | undefined;

addEventListener('message', ({ data }: MessageEvent<PageMessage>) => {
  switch (data.type) {
    case 'start':
      start(data);
      break;
    case 'pause':
      producer?.pause();
      break;
    case 'resume':
      producer?.resume();
      break;
  }
});

async function start({ runId, wasmUrl, seed, settings }: StartMessage): Promise<void> {
  producer = new Producer(settings, (metrics) => send({ type: 'snapshot', runId, metrics }));

  try {
    producer.start(await loadProducerWasm(wasmUrl), seed);
    send({ type: 'ready', runId });
  } catch (error) {
    console.error(error);
    send({ type: 'error', runId, message: 'The market data generator could not be loaded.' });
  }
}

function send(message: WorkerMessage): void {
  postMessage(message);
}
