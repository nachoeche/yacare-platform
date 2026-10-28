export type QuoteStatusValue =
  | "DRAFT"
  | "SENT"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELLED";

export type CreateQuoteInput = {
  companyId: string;
  clientId: string;

  title: string;
  description?: string;

  validUntil?: Date | null;

  currency?: string;

  priceListId?: string | null;
  pricingDate?: Date | null;

  finalPrice?: number | null;

  internalNotes?: string;
  commercialNotes?: string;
};

export type UpdateQuoteInput = {
  companyId: string;
  quoteId: string;

  clientId: string;

  title: string;
  description?: string;

  validUntil?: Date | null;

  currency?: string;

  priceListId?: string | null;
  pricingDate?: Date | null;

  finalPrice?: number | null;

  internalNotes?: string;
  commercialNotes?: string;
};

export type AddQuoteCatalogItemInput = {
  companyId: string;
  quoteId: string;

  catalogItemId: string;

  groupId?: string | null;

  quantity: number;

  position?: number;
};

export type AddQuoteResourceInput = {
  companyId: string;
  quoteId: string;

  resourceId: string;

  groupId?: string | null;

  quantity: number;

  position?: number;
};

export type AddPackToQuoteInput = {
  companyId: string;
  quoteId: string;

  packId: string;

  quantity?: number;

  position?: number;
};

export type UpdateQuoteItemInput = {
  companyId: string;
  quoteId: string;
  quoteItemId: string;

  name: string;
  description?: string | null;
  unit?: string | null;

  quantity: number;

  unitCost: number;
  unitPrice: number;
  pricingModeSnapshot?: "PER_UNIT" | "PER_DAY" | "PER_PERSON" | "PER_SERVICE" | "FIXED" | null;
  pricingMultiplierSnapshot?: number;

  position?: number;
};

export type UpdateQuoteGroupInput = {
  companyId: string;
  quoteId: string;
  quoteGroupId: string;

  name?: string;
  description?: string | null;

  quantity: number;

  position?: number;
};