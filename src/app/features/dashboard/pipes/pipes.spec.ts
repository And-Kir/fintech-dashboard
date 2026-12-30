import { ImbalancePipe } from './imbalance-pipe';
import { PricePipe } from './price-pipe';

describe('PricePipe', () => {
  it.each([
    [10200, '$102.00'],
    [4, '$0.04'],
    [123456789, '$1,234,567.89'],
    [10066.6667, '$100.67'],
    [null, '—'],
  ])('shows %s cents as %s', (cents, expected) => {
    expect(new PricePipe().transform(cents)).toBe(expected);
  });
});

describe('ImbalancePipe', () => {
  it.each([
    [0.2, '+0.20'],
    [-0.354, '-0.35'],
    [1, '+1.00'],
    [-1, '-1.00'],
    [0, '0.00'],
    [-0.001, '0.00'],
    [null, '—'],
  ])('shows %s as %s', (value, expected) => {
    expect(new ImbalancePipe().transform(value)).toBe(expected);
  });
});
