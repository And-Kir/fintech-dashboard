export const UNAVAILABLE = '—';

export const PRICE_FORMAT = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Always shows the sign, except for zero: +0.20, -0.35, 0.00. */
export const IMBALANCE_FORMAT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});
