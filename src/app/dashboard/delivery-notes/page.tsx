import { getActiveCompany } from "@/modules/companies/get-active-company";
import { DeliveryNotesClient } from "@/components/delivery-notes/delivery-notes-client";

export default async function DeliveryNotesPage() {
  await getActiveCompany("operations.read", "delivery_notes");
  return <DeliveryNotesClient />;
}
