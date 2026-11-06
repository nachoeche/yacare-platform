/**
 * TEMPLATE - no está registrado en runtime.
 *
 * Para una implementación específica de un cliente:
 * 1. copiar esta carpeta, por ejemplo a providers/acme;
 * 2. cambiar key a "acme";
 * 3. reemplazar únicamente los métodos que necesiten comportamiento propio;
 * 4. registrar el loader dinámico en providers/registry.ts;
 * 5. agregar la variante "acme" al slot clients.provider del catálogo central.
 *
 * El tenant, entitlement y RBAC siguen resolviéndose antes de llegar al provider.
 */
import { standardClientsProvider } from "@/modules/clients/providers/standard/provider";
import type { ClientsModuleProvider } from "@/modules/clients/providers/types";

export const customTemplateClientsProvider: ClientsModuleProvider = {
  ...standardClientsProvider,
  key: "replace_with_provider_key",

  // Ejemplo:
  // async collectionPost(request, context) {
  //   // Validaciones o persistencia específicas de esta variante.
  //   return standardClientsProvider.collectionPost(request, context);
  // },

  // También puede reemplazarse renderPage(...) para utilizar una UI completamente distinta.
};
