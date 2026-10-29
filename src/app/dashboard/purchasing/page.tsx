import { PurchasingClient } from "@/components/purchasing/purchasing-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listPurchaseOrders, purchasingOptions } from "@/modules/purchasing/service";

export default async function PurchasingPage() {
  const { company } = await getActiveCompany("purchasing.read");
  const [orders, options] = await Promise.all([
    listPurchaseOrders(company.id),
    purchasingOptions(company.id),
  ]);

  return (
    <PurchasingClient
      initialOrders={JSON.parse(JSON.stringify(orders))}
      suppliers={JSON.parse(JSON.stringify(options.suppliers))}
      products={JSON.parse(JSON.stringify(options.products))}
    />
  );
}
