import { ProducerSettings } from '../../core/producer/producer.model';

export const SETTINGS_FIELDS: { name: keyof ProducerSettings; label: string; hint: string }[] = [
  {
    name: 'instrumentCount',
    label: 'Instrument count',
    hint: 'Number of fictional instruments to generate data for.',
  },
  {
    name: 'updatesPerBatch',
    label: 'Updates per batch',
    hint: 'Total number of market updates in each generated batch.',
  },
  {
    name: 'batchIntervalMs',
    label: 'Batch interval',
    hint: 'Requested time between batches, in milliseconds.',
  },
];
