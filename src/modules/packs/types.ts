export type PackCatalogItemInput = {
  catalogItemId: string;
  quantity: number;
};

export type PackResourceInput = {
  resourceId: string;
  quantity: number;
};

export type PackChildInput = {
  childPackId: string;
  quantity: number;
};

export type CreatePackInput = {
  companyId: string;

  name: string;
  description?: string;

  catalogItems?: PackCatalogItemInput[];
  resources?: PackResourceInput[];
  childPacks?: PackChildInput[];
};

export type UpdatePackInput = {
  companyId: string;
  packId: string;

  name: string;
  description?: string;

  catalogItems?: PackCatalogItemInput[];
  resources?: PackResourceInput[];
  childPacks?: PackChildInput[];

  isActive?: boolean;
};