-- P5.52: compound tenant-scoped listing indexes. No data changes.
CREATE INDEX IF NOT EXISTS "Client_companyId_name_id_idx" ON "Client" ("companyId", "name", "id");
CREATE INDEX IF NOT EXISTS "Operation_companyId_startsAt_createdAt_id_idx" ON "Operation" ("companyId", "startsAt", "createdAt", "id");
CREATE INDEX IF NOT EXISTS "CatalogItem_companyId_type_trackStock_isActive_name_id_idx" ON "CatalogItem" ("companyId", "type", "trackStock", "isActive", "name", "id");
CREATE INDEX IF NOT EXISTS "PurchaseOrder_companyId_orderDate_sequenceNumber_id_idx" ON "PurchaseOrder" ("companyId", "orderDate", "sequenceNumber", "id");
CREATE INDEX IF NOT EXISTS "Invoice_companyId_createdAt_id_idx" ON "Invoice" ("companyId", "createdAt", "id");
