import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarketStore } from '../../core/producer/market-store';
import { ProducerSettings } from '../../core/producer/producer.model';
import { Settings } from './settings';

describe('Settings', () => {
  const current: ProducerSettings = {
    instrumentCount: 7,
    updatesPerBatch: 200,
    batchIntervalMs: 300,
  };

  const createStore = () => ({
    settings: signal(current),
    error: signal<string | null>(null),
    start: vi.fn(),
  });

  let store: ReturnType<typeof createStore>;
  let fixture: ComponentFixture<Settings>;
  let page: HTMLElement;

  beforeEach(async () => {
    store = createStore();
    TestBed.configureTestingModule({ providers: [{ provide: MarketStore, useValue: store }] });
    fixture = TestBed.createComponent(Settings);
    page = fixture.nativeElement;
    await fixture.whenStable();
  });

  const input = (name: string) => page.querySelector<HTMLInputElement>(`#${name}`)!;
  const error = (name: string) => page.querySelector(`#${name}-error`)?.textContent?.trim();
  const message = () => page.querySelector('[role="status"]')?.textContent?.trim();

  async function enter(name: string, value: string): Promise<void> {
    input(name).value = value;
    input(name).dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }

  async function apply(): Promise<void> {
    page.querySelector('button')!.click();
    await fixture.whenStable();
  }

  it('shows the settings of the current run', () => {
    expect(input('instrumentCount').value).toBe('7');
    expect(input('updatesPerBatch').value).toBe('200');
    expect(input('batchIntervalMs').value).toBe('300');
  });

  it('starts a new run only after Apply', async () => {
    await enter('instrumentCount', '10');
    expect(store.start).not.toHaveBeenCalled();

    await apply();
    expect(store.start).toHaveBeenCalledExactlyOnceWith({ ...current, instrumentCount: 10 });
  });

  it('shows a message after Apply and hides it after the next edit', async () => {
    expect(message()).toBe('');

    await apply();
    expect(message()).toContain('Settings applied');

    await enter('instrumentCount', '10');
    expect(message()).toBe('');
  });

  it('does not promise a new run when it has failed', async () => {
    await apply();
    store.error.set('The market data generator could not be loaded.');
    await fixture.whenStable();

    expect(message()).toBe('');
  });

  it.each([
    ['instrumentCount', 1],
    ['instrumentCount', 50],
    ['updatesPerBatch', 1],
    ['updatesPerBatch', 1000],
    ['batchIntervalMs', 50],
    ['batchIntervalMs', 2000],
  ])('accepts %s = %i', async (name, value) => {
    await enter(name, String(value));
    await apply();

    expect(store.start).toHaveBeenCalledExactlyOnceWith({ ...current, [name]: value });
    expect(error(name)).toBeUndefined();
  });

  it.each([
    ['instrumentCount', '0', 'Enter a whole number from 1 to 50.'],
    ['instrumentCount', '51', 'Enter a whole number from 1 to 50.'],
    ['instrumentCount', '2.5', 'Enter a whole number from 1 to 50.'],
    ['instrumentCount', '', 'Enter a whole number from 1 to 50.'],
    ['updatesPerBatch', '0', 'Enter a whole number from 1 to 1000.'],
    ['updatesPerBatch', '1001', 'Enter a whole number from 1 to 1000.'],
    ['batchIntervalMs', '49', 'Enter a whole number from 50 to 2000.'],
    ['batchIntervalMs', '2001', 'Enter a whole number from 50 to 2000.'],
  ])('rejects %s = "%s"', async (name, value, expectedError) => {
    await enter(name, value);
    await apply();

    expect(store.start).not.toHaveBeenCalled();
    expect(error(name)).toBe(expectedError);
    expect(input(name).getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(input(name));
    expect(message()).toBe('');
  });
});
