import { Pipe, PipeTransform } from '@angular/core';
import { IMBALANCE_FORMAT, UNAVAILABLE } from '../dashboard.constants';

@Pipe({ name: 'imbalance' })
export class ImbalancePipe implements PipeTransform {
  transform(value: number | null): string {
    return value === null ? UNAVAILABLE : IMBALANCE_FORMAT.format(value);
  }
}
