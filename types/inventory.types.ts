export const INVENTORY_UNITS = [
  "KG",
  "GRAM",
  "LITER",
  "ML",
  "PCS",
  "PACKET",
] as const;

export type InventoryUnit = (typeof INVENTORY_UNITS)[number];
export type StockMovementType = "IN" | "OUT" | "ADJUST" | "WASTE";
export type StockAdjustmentMode = "DEDUCT" | "SET_ACTUAL";
export type StockAdjustmentReason = "USED" | "WASTE" | "CORRECTION";

export interface InventoryItem {
  id: string;
  name: string;
  category: string | null;
  unit: InventoryUnit;
  currentStock: number;
  lowStockAlert: number;
  lastPurchasePrice: number;
}

export interface InventorySummary {
  totalItems: number;
  lowStockCount: number;
  estimatedStockValue: number;
}

export interface StockInValues {
  quantity: number;
  totalCost: number;
  addToExpense: boolean;
}

export interface InventoryUsageItem {
  itemId: string;
  itemName: string;
  unit: InventoryUnit;
  totalIn: number;
  totalUsed: number;
  totalWaste: number;
  estimatedUsedCost: number;
  estimatedWasteCost: number;
}

export interface InventoryUsageReport {
  startDate: string;
  endDate: string;
  items: InventoryUsageItem[];
  summary: {
    totalPurchaseSpend: number;
    totalWasteCost: number;
  };
}

export interface StockMovement {
  id: string;
  inventoryItemId: string;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  totalCost: number | null;
  note: string | null;
  createdAt: string;
  inventoryItem?: Pick<InventoryItem, "id" | "name" | "unit">;
}

export interface StockAdjustmentPayload {
  mode: StockAdjustmentMode;
  quantity: number;
  reason: StockAdjustmentReason;
  note?: string;
}
