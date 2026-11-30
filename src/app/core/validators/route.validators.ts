import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';

interface PointValue {
  isNew: boolean;
  areaId: string | null;
  areaName: string;
  cityName: string;
  stateName: string;
  hours: number | null;
  minutes: number | null;
  fare: number | null;
}

const totalMinutes = (p: PointValue): number => (p.hours ?? 0) * 60 + (p.minutes ?? 0);

/** ONE stop (group-level): an existing area must be picked, or a new one fully described. */
export const areaChosen: ValidatorFn = (g: AbstractControl): ValidationErrors | null => {
  const v = g.value as PointValue;
  if (!v.isNew) return v.areaId ? null : { areaNotSelected: true };
  return v.areaName?.trim() && v.cityName?.trim() && v.stateName ? null : { areaIncomplete: true };
};

/** ALL stops (array-level) */
export const minPoints = (min: number): ValidatorFn => (c) =>
  (c.value as unknown[]).length >= min ? null : { minPoints: { min } };


export const uniqueAreas: ValidatorFn = (control) => {
  const keys = (control as FormArray).controls
    .map((g) => {
      const { state, city, area } = g.get('location')!.getRawValue();
      if (!state?.id || !city || !area) return null;
      const cityKey = city.id ?? `new:${state.id}:${city.name}`;
      return `${cityKey}|${area.name}`.toLowerCase();
    })
    .filter((k): k is string => !!k);
  return new Set(keys).size === keys.length ? null : { duplicateArea: true };
};

// /** Time must increase along the route and fare must not go down (values are from the start). */
// export const increasingFromStart: ValidatorFn = (c) => {
//   const rows = c.value as PointValue[];
//   for (let i = 1; i < rows.length; i++) {
//     const prevTime = i === 1 ? 0 : totalMinutes(rows[i - 1]); // the origin counts as 0
//     const prevFare = i === 1 ? 0 : rows[i - 1].fare ?? 0;
//     if (totalMinutes(rows[i]) <= prevTime) return { timeOrder: { stop: i + 1 } };
//     if ((rows[i].fare ?? 0) < prevFare) return { fareOrder: { stop: i + 1 } };
//   }
//   return null;
// }