export type OperationStatusValue =
  | "DRAFT"
  | "PLANNED"
  | "IN_PREPARATION"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type OperationTypeValue =
  | "EVENT"
  | "SALE"
  | "ORDER"
  | "RENTAL"
  | "SERVICE"
  | "INTERNAL"
  | "OTHER";

export type OperationOriginValue =
  | "MANUAL"
  | "QUOTE";

export type OperationItemTypeValue =
  | "PRODUCT"
  | "SERVICE"
  | "RESOURCE";

export type CreateManualOperationInput = {
  clientId?: string | null;

  name: string;
  description?: string | null;

  type: OperationTypeValue;

  startsAt?: string | null;
  endsAt?: string | null;
  deliveryAt?: string | null;
  pickupAt?: string | null;

  responsibleName?: string | null;
  responsibleEmployeeId?: string | null;
  carrierId?: string | null;
  vehicleId?: string | null;
  pickupCarrierId?: string | null;
  pickupVehicleId?: string | null;
  location?: string | null;
  internalNotes?: string | null;
};

export type CreateOperationFromQuoteInput = {
  quoteId: string;

  name?: string;
  type: OperationTypeValue;

  startsAt?: string | null;
  endsAt?: string | null;
  deliveryAt?: string | null;
  pickupAt?: string | null;

  responsibleName?: string | null;
  responsibleEmployeeId?: string | null;
  carrierId?: string | null;
  vehicleId?: string | null;
  pickupCarrierId?: string | null;
  pickupVehicleId?: string | null;
  location?: string | null;
  internalNotes?: string | null;
};

export type UpdateOperationInput = {
  clientId?: string | null;

  name: string;
  description?: string | null;

  type: OperationTypeValue;

  startsAt?: string | null;
  endsAt?: string | null;
  deliveryAt?: string | null;
  pickupAt?: string | null;

  responsibleName?: string | null;
  responsibleEmployeeId?: string | null;
  carrierId?: string | null;
  vehicleId?: string | null;
  pickupCarrierId?: string | null;
  pickupVehicleId?: string | null;
  location?: string | null;
  internalNotes?: string | null;
};

export type AddOperationCatalogItemInput = {
  catalogItemId: string;
  quantity: number;
  groupId?: string | null;
};

export type AddOperationResourceInput = {
  resourceId: string;
  quantity: number;
  groupId?: string | null;
};

export type AddPackToOperationInput = {
  packId: string;
  quantity: number;
  parentGroupId?: string | null;
};

export type UpdateOperationItemInput = {
  name: string;
  description?: string | null;
  unit?: string | null;

  quantity: number;
  unitCost: number;

  position: number;
};

export type UpdateOperationGroupInput = {
  quantity: number;
  position: number;
};