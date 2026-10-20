export type PackView = {
  id: string;
  name: string;
  description: string | null;

  calculatedCost: number;
  calculatedPrice: number;

  profit: number;
  marginPercentage: number;

  catalogItemsCount: number;
  resourcesCount: number;
  childPacksCount: number;

  isActive: boolean;

  createdAt: string;
  updatedAt: string;
  canDelete: boolean;
  deleteBlockedReason: string | null;
};

export type PackCatalogOption = {
  id: string;
  name: string;
  type: "PRODUCT" | "SERVICE";
  unit: string | null;

  cost: string | null;
  price: string | null;
};

export type PackResourceOption = {
  id: string;
  name: string;
  type: string | null;
  unit: string | null;

  cost: string | null;
  price: string | null;
};

export type PackChildOption = {
  id: string;
  name: string;
  description: string | null;

  calculatedCost: number;
  calculatedPrice: number;
};

export type PackBuilderOptions = {
  catalogItems: PackCatalogOption[];
  resources: PackResourceOption[];
  packs: PackChildOption[];
};