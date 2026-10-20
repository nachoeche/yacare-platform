export type ResourceView = {
  id: string;
  name: string;
  description: string | null;
  type: string | null;
  unit: string | null;

  cost: string | null;
  price: string | null;

  capacity: string | null;
  capacityUnit: string | null;

  totalQuantity: string;
  releasePolicy: "AUTO" | "MANUAL";

  isActive: boolean;

  createdAt: string;
  updatedAt: string;
  canDelete: boolean;
  deleteBlockedReason: string | null;
};