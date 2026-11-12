import type { ReactNode } from "react";

import type { TenantContext } from "@/modules/companies/tenant-context";
import type { ClientModuleDb } from "@/modules/clients/db";

export type ClientsProviderContext = {
  tenant: TenantContext;
  company: TenantContext["company"];
  db: ClientModuleDb;
  userId: string;
};

export type ClientsModuleProvider = {
  key: string;
  renderPage(context: ClientsProviderContext, page?: number, q?: string): Promise<ReactNode>;
  collectionGet(context: ClientsProviderContext): Promise<Response>;
  collectionPost(request: Request, context: ClientsProviderContext): Promise<Response>;
  itemGet(clientId: string, context: ClientsProviderContext): Promise<Response>;
  itemPut(request: Request, clientId: string, context: ClientsProviderContext): Promise<Response>;
  itemPatch(request: Request, clientId: string, context: ClientsProviderContext): Promise<Response>;
  itemDelete(clientId: string, context: ClientsProviderContext): Promise<Response>;
};
