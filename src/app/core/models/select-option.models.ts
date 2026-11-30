import { ValidatorFn } from "@angular/forms";

export interface SelectOption {
    id: string;
    name: string
}

export const optionRequired: ValidatorFn = (c) =>
    c.value && typeof c.value === 'object' ? null : { option: true };