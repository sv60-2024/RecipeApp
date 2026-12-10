export type InventoryUnit = 'G' | 'KG' | 'ML' | 'L' | 'PIECE';

export interface InventoryIngredient {
  id: number;
  name: string;
  category: string | null;
  unit: InventoryUnit | null;
  type: 'GENERIC' | 'BRANDED';
}

export interface InventoryEntryRequest {
  ingredientId: number;
  brand: string | null;
  quantity: number | null;
  unit: InventoryUnit | null;
  expiresOn: string | null;
}

export interface InventoryEntry extends Omit<InventoryEntryRequest, 'ingredientId'> {
  id: number;
  ingredient: InventoryIngredient;
}
