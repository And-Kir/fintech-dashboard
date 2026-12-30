import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MarketStore } from '../../core/producer/market-store';
import { SETTINGS_LIMITS } from '../../core/producer/producer.constants';
import { ProducerSettings } from '../../core/producer/producer.model';
import { integerValidator } from '../../core/validators/integer-validator';
import { SETTINGS_FIELDS } from './settings.constants';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-settings',
  styleUrl: './settings.scss',
  templateUrl: './settings.html',
})
export class Settings {
  protected readonly store = inject(MarketStore);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly fields = SETTINGS_FIELDS;
  protected readonly limits = SETTINGS_LIMITS;
  protected readonly applied = signal(false);
  protected readonly form = new FormGroup({
    instrumentCount: this.createControl('instrumentCount'),
    updatesPerBatch: this.createControl('updatesPerBatch'),
    batchIntervalMs: this.createControl('batchIntervalMs'),
  });

  protected apply(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.element.querySelector<HTMLInputElement>('input.ng-invalid')?.focus();
      return;
    }

    this.store.start(this.form.getRawValue());
    this.applied.set(true);
  }

  private createControl(name: keyof ProducerSettings): FormControl<number> {
    const { min, max } = SETTINGS_LIMITS[name];

    return new FormControl(this.store.settings()[name], {
      nonNullable: true,
      validators: [integerValidator, Validators.min(min), Validators.max(max)],
    });
  }
}
