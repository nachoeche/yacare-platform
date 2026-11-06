export type QuoteStatusValue =
  | "DRAFT"
  | "SENT"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELLED";

export type QuoteTotals = {
  cost: number;
  basePrice: number;
  finalPrice: number;
  profit: number;
  marginPercentage: number;
};

export type QuoteListItem = {
  id: string;
  title: string;
  description: string | null;

  status: QuoteStatusValue;

  currency: string;

  finalPrice: number | null;

  validUntil: string | null;

  createdAt: string;
  updatedAt: string;
  frozenAt?: string | null;

  client: {
    id: string;
    name: string;
    legalName: string | null;
    email: string | null;
  };

  _count: {
    groups: number;
    items: number;
  };

  totals: QuoteTotals;
};

export type QuoteClientOption = {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string | null;
  email: string | null;
};

export type QuoteCatalogOption = {
  id: string;
  name: string;
  description: string | null;
  type: "PRODUCT" | "SERVICE";
  unit: string | null;
  cost: string | null;
  price: string | null;
};

export type QuoteResourceOption = {
  id: string;
  name: string;
  description: string | null;
  type: string | null;
  unit: string | null;
  cost: string | null;
  price: string | null;
};

export type QuotePackOption = {
  id: string;
  name: string;
  description: string | null;
};

export type QuotePriceListOption = { id: string; name: string; currency: string; isDefault: boolean };
export type QuoteCurrencyOption = { id: string; code: string; name: string; symbol: string | null; isBase: boolean };

export type QuoteBuilderOptions = {
  clients: QuoteClientOption[];
  catalogItems?: QuoteCatalogOption[];
  resources?: QuoteResourceOption[];
  packs?: QuotePackOption[];
  priceLists?: QuotePriceListOption[];
  currencies?: QuoteCurrencyOption[];
};

export type QuoteGroupView = {
  id: string;
  sourcePackId: string | null;
  parentGroupId: string | null;

  name: string;
  description: string | null;

  quantity: number;
  position: number;
};

export type QuoteItemView = {
  id: string;

  groupId: string | null;

  sourceCatalogItemId: string | null;
  sourceResourceId: string | null;

  type: "PRODUCT" | "SERVICE" | "RESOURCE";

  name: string;
  description: string | null;
  unit: string | null;

  quantity: number;

  unitCost: number;
  unitPrice: number;
  pricingModeSnapshot?: "PER_UNIT" | "PER_DAY" | "PER_PERSON" | "PER_SERVICE" | "FIXED" | null;
  pricingMultiplierSnapshot?: number;
  priceListNameSnapshot?: string | null;
  pricePeriodNameSnapshot?: string | null;

  position: number;
};

export type QuoteDetailView = {
  id: string;

  title: string;
  description: string | null;

  status: QuoteStatusValue;

  currency: string;

  finalPrice: number | null;

  validUntil: string | null;
  priceListId?: string | null;
  pricingDate?: string | null;

  internalNotes: string | null;
  commercialNotes: string | null;

  createdAt: string;
  updatedAt: string;
  frozenAt?: string | null;

  client: {
    id: string;
    name: string;
    legalName: string | null;
    taxId: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
  };

  groups: QuoteGroupView[];
  items: QuoteItemView[];

  totals: QuoteTotals;
};