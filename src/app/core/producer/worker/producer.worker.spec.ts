import { readFileSync } from 'node:fs';
import { PageMessage, WorkerMessage } from '../producer.model';
import './producer.worker';

describe('Producer worker', () => {
  const runId = 7;
  const wasmUrl = 'http://localhost/producer.wasm';
  const settings = { instrumentCount: 2, updatesPerBatch: 10, batchIntervalMs: 50 };
  const postMessage = vi.fn<(message: WorkerMessage) => void>();

  const createWasmResponse = () =>
    new Response(readFileSync('public/producer.wasm'), {
      headers: { 'content-type': 'application/wasm' },
    });

  /** Sends a message to the worker, as the page does. */
  function send(data: PageMessage): void {
    dispatchEvent(new MessageEvent('message', { data }));
  }

  /** Starts a run and waits for the first answer of the worker. */
  function start(response: Response): Promise<void> {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    return new Promise((resolve) => {
      postMessage.mockImplementationOnce(() => resolve());
      send({ type: 'start', runId, wasmUrl, seed: 42, settings });
    });
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('postMessage', postMessage.mockReset());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('loads Wasm and sends ready, then a snapshot after every batch', async () => {
    await start(createWasmResponse());
    vi.advanceTimersByTime(100);

    const metrics = [expect.anything(), expect.anything()];
    expect(fetch).toHaveBeenCalledExactlyOnceWith(wasmUrl);
    expect(postMessage.mock.calls).toEqual([
      [{ type: 'ready', runId }],
      [{ type: 'snapshot', runId, metrics }],
      [{ type: 'snapshot', runId, metrics }],
    ]);
  });

  it('stops on pause and continues on resume', async () => {
    await start(createWasmResponse());
    postMessage.mockClear();

    send({ type: 'pause' });
    vi.advanceTimersByTime(1000);
    expect(postMessage).not.toHaveBeenCalled();

    send({ type: 'resume' });
    vi.advanceTimersByTime(50);
    expect(postMessage).toHaveBeenCalledOnce();
  });

  it('remembers a pause that comes while Wasm is loading', async () => {
    const ready = start(createWasmResponse());
    send({ type: 'pause' });
    await ready;

    vi.advanceTimersByTime(1000);
    expect(postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'ready', runId });
  });

  it('sends an error when the server returns a page instead of Wasm', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await start(new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }));

    expect(postMessage).toHaveBeenCalledExactlyOnceWith({
      type: 'error',
      runId,
      message: 'The market data generator could not be loaded.',
    });
  });
});
