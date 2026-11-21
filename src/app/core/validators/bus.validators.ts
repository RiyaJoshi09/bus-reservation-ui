import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Indian registration plates: KA01AB1234 and the BH series 22BH1234AA.
const VEHICLE_RE = /^([A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}|\d{2}BH\d{4}[A-Z]{1,2})$/;

export const normalizeVehicleNumber = (v: string): string => v.replace(/[\s-]/g, '').toUpperCase();

export const vehicleNumberValidator: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  !c.value || VEHICLE_RE.test(normalizeVehicleNumber(c.value)) ? null : { vehicleNumber: true };

export const integerValidator: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  c.value === null || c.value === '' || Number.isInteger(c.value) ? null : { integer: true };

/** GROUP-level validator: passes if at least one of the named controls is true. */
export function atLeastOneChecked(...names: string[]): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null =>
    names.some((n) => group.get(n)?.value === true) ? null : { atLeastOne: true };
}
