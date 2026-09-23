export type ResourceView = {
  id: string;
  name: string;
  description: string | null;
  type: string | null;
  unit: string | null;

  cost: string | null;

  capacity: string | null;
  capacityUnit: string | null;

  availableQuantity: string | null;

  isActive: boolean;

  createdAt: string;
  updatedAt: string;
};