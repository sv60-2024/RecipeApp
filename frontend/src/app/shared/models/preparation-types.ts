import { PreparationType } from './recipe-step.model';

export const PREPARATION_TYPES: PreparationType[] = [
  { value: 'COOKING', label: 'Cooking', requiresDuration: true },
  { value: 'BAKING', label: 'Baking', requiresDuration: true },
  { value: 'FRYING', label: 'Frying', requiresDuration: true },
  { value: 'SAUTEING', label: 'Sautéing', requiresDuration: true },
  { value: 'GRILLING', label: 'Grilling', requiresDuration: true },
  { value: 'BREADING', label: 'Breading', requiresDuration: true },
  { value: 'STEAMING', label: 'Steaming', requiresDuration: true },
  { value: 'NO_HEAT', label: 'No Heat Treatment', requiresDuration: false },
  { value: 'OTHER', label: 'Other', requiresDuration: false }
];