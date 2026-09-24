export type CreateResourceInput = {
  companyId: string;
  name: string;
  description?: string;
  type?: string;
  unit?: string;
  cost?: number;
  price?: number;
  capacity?: number;
  capacityUnit?: string;
  availableQuantity?: number;
};

export type UpdateResourceInput = {
  companyId: string;
  resourceId: string;
  name: string;
  description?: string;
  type?: string;
  unit?: string;
  cost?: number;
  price?: number;
  capacity?: number;
  capacityUnit?: string;
  availableQuantity?: number;
  isActive?: boolean;
};