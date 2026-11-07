import { MODULE_KEYS, type ModuleKey } from "@/modules/entitlements/catalog";

const MODULE_BY_PERMISSION_PREFIX: ReadonlyArray<[string, ModuleKey]> = [
  ["clients.", MODULE_KEYS.CLIENTS],
  ["catalog.", MODULE_KEYS.CATALOG],
  ["resources.", MODULE_KEYS.RESOURCES],
  ["employees.", MODULE_KEYS.EMPLOYEES],
  ["carriers.", MODULE_KEYS.CARRIERS],
  ["suppliers.", MODULE_KEYS.SUPPLIERS],
  ["purchasing.", MODULE_KEYS.PURCHASING],
  ["expenses.", MODULE_KEYS.EXPENSES],
  ["accounts_payable.", MODULE_KEYS.ACCOUNTS_PAYABLE],
  ["payments.", MODULE_KEYS.PAYMENTS],
  ["guarantees.", MODULE_KEYS.PAYMENTS],
  ["invoices.", MODULE_KEYS.INVOICING],
  ["current_accounts.", MODULE_KEYS.CURRENT_ACCOUNTS],
  ["currencies.", MODULE_KEYS.CURRENCIES],
  ["profitability.", MODULE_KEYS.PROFITABILITY],
  ["reporting.", MODULE_KEYS.REPORTING],
  ["packs.", MODULE_KEYS.PACKS],
  ["inventory.", MODULE_KEYS.INVENTORY],
  ["pricing.", MODULE_KEYS.PRICING],
  ["subrentals.", MODULE_KEYS.SUBRENTALS],
  ["logistics.", MODULE_KEYS.LOGISTICS],
  ["delivery_notes.", MODULE_KEYS.DELIVERY_NOTES],
  ["returns.", MODULE_KEYS.RETURNS],
  ["agenda.", MODULE_KEYS.AGENDA],
  ["quotes.", MODULE_KEYS.QUOTES],
  ["operations.", MODULE_KEYS.OPERATIONS],
];

export function moduleForPermission(permission: string): ModuleKey | null {
  if (
    permission === "dashboard.read" ||
    permission.startsWith("company.") ||
    permission.startsWith("integrations.") ||
    permission.startsWith("users.") ||
    permission.startsWith("roles.") ||
    permission.startsWith("documents.")
  ) {
    return null;
  }

  return MODULE_BY_PERMISSION_PREFIX.find(([prefix]) => permission.startsWith(prefix))?.[1] ?? null;
}

export function effectivePermissions(rawPermissions: readonly string[], enabledModules: readonly string[]) {
  return rawPermissions.filter((permission) => {
    const moduleKey = moduleForPermission(permission);
    return !moduleKey || enabledModules.includes(moduleKey);
  });
}
