import { Pipe, PipeTransform } from '@angular/core';
import { PRICE_FORMAT, UNAVAILABLE } from '../dashboard.constants';

@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform(cents: number | null): string {
    return cents === null ? UNAVAILABLE : PRICE_FORMAT.format(cents / 100);
  }
}
