export interface PreparationType {
  value: string;
  label: string;
  requiresDuration: boolean;
}

export interface RecipeStep {
  title: string;
  explanation: string;
  preparationType: string;
  durationMinutes: number | null;
  photos: File[];
}