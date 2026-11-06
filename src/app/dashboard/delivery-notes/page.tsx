import { getActiveCompany } from "@/modules/companies/get-active-company";
import { DeliveryNotesClient } from "@/components/delivery-notes/delivery-notes-client";

export default async function DeliveryNotesPage() {
  const { tenant } = await getActiveCompany("delivery_notes.read", "delivery_notes");
  return <DeliveryNotesClient canCreate={tenant.permissions.includes("delivery_notes.create")} canUpdate={tenant.permissions.includes("delivery_notes.update")} canConfirm={tenant.permissions.includes("delivery_notes.confirm")} canVoid={tenant.permissions.includes("delivery_notes.void")} />;
}
