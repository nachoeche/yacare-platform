export type ResourceReleasePolicyValue =
  | "AUTO"
  | "MANUAL";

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

  totalQuantity?: number | null;

  releasePolicy?: ResourceReleasePolicyValue;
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

  totalQuantity?: number | null;

  releasePolicy?: ResourceReleasePolicyValue;

  isActive?: boolean;
};