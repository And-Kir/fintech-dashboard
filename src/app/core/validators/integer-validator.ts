import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Rejects fractions and an empty field, where the value is null. */
export function integerValidator(control: AbstractControl): ValidationErrors | null {
  return Number.isInteger(control.value) ? null : { integer: true };
}
