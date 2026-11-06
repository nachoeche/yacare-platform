"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  LockKeyhole,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

type Permission = { key: string; name: string; description: string; sensitivity?: "standard" | "sensitive" };
type Role = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  memberCount: number;
  permissionKeys: string[];
};
type Member = { id: string; userId: string; name: string; email: string; status: string; roleIds: string[] };

type RoleDraft = {
  id: string;
  name: string;
  description: string;
  permissionKeys: string[];
};

const GROUP_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  clients: "Clientes",
  catalog: "Catálogo",
  resources: "Recursos",
  packs: "Menús / Packs",
  inventory: "Stock",
  quotes: "Presupuestos",
  operations: "Operaciones",
  pricing: "Tarifas",
  subrentals: "Subalquileres",
  logistics: "Preparación logística",
  delivery_notes: "Remitos",
  returns: "Devoluciones",
  agenda: "Agenda",
  accounts_payable: "Cuentas por pagar",
  payments: "Cobros y garantías",
  guarantees: "Garantías",
  invoices: "Facturación",
  current_accounts: "Cuenta corriente",
  currencies: "Monedas",
  profitability: "Rentabilidad",
  reporting: "Reportes",
  documents: "Documentos privados",
  employees: "Empleados",
  carriers: "Transportistas",
  suppliers: "Proveedores",
  purchasing: "Compras",
  expenses: "Gastos",
  users: "Usuarios",
  roles: "Roles y permisos",
};

function normalized(value: string) {
  return value.trim().toLocaleLowerCase("es");
}

export function RolesClient({
  roles,
  permissions,
  members,
  canManage,
  currentUserId,
}: {
  roles: Role[];
  permissions: readonly Permission[];
  members: Member[];
  canManage: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [editRole, setEditRole] = useState<RoleDraft | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [pendingRoleId, setPendingRoleId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [memberPending, setMemberPending] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [roleSearch, setRoleSearch] = useState("");
  const [permissionSearch, setPermissionSearch] = useState("");
  const [memberSearch, setMemberSearch] = useState("");

  useModalDismiss({ open: createOpen, onClose: () => setCreateOpen(false), disabled: pending });
  useModalDismiss({ open: Boolean(editRole), onClose: () => setEditRole(null), disabled: pending });

  const groupedPermissions = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const group = permission.key.split(".")[0];
      map.set(group, [...(map.get(group) ?? []), permission]);
    }
    return [...map.entries()];
  }, [permissions]);

  const visibleRoles = useMemo(() => {
    const query = normalized(roleSearch);
    if (!query) return roles;
    return roles.filter((role) =>
      [role.name, role.key, role.description ?? ""].some((value) => normalized(value).includes(query))
    );
  }, [roles, roleSearch]);

  const visiblePermissionGroups = useMemo(() => {
    const query = normalized(permissionSearch);
    if (!query) return groupedPermissions;

    return groupedPermissions
      .map(([group, groupPermissions]) => {
        const groupLabel = GROUP_LABELS[group] ?? group;
        if (normalized(groupLabel).includes(query)) return [group, groupPermissions] as [string, Permission[]];

        const matches = groupPermissions.filter((permission) =>
          [permission.name, permission.key, permission.description].some((value) =>
            normalized(value).includes(query)
          )
        );
        return [group, matches] as [string, Permission[]];
      })
      .filter(([, groupPermissions]) => groupPermissions.length > 0);
  }, [groupedPermissions, permissionSearch]);

  const visibleMembers = useMemo(() => {
    const query = normalized(memberSearch);
    if (!query) return members;
    return members.filter((member) =>
      [member.name, member.email, member.status].some((value) => normalized(value).includes(query))
    );
  }, [members, memberSearch]);

  const allGroupKeys = useMemo(() => groupedPermissions.map(([group]) => group), [groupedPermissions]);
  const allCollapsed = allGroupKeys.length > 0 && allGroupKeys.every((group) => collapsedGroups.has(group));

  function toggleGroup(group: string) {
    setCollapsedGroups((current) => {
      const next = new Set(current);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  }

  function setAllGroupsCollapsed(collapsed: boolean) {
    setCollapsedGroups(collapsed ? new Set(allGroupKeys) : new Set());
  }

  async function createRole(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/rbac/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, permissionKeys: selected }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo crear el rol.");
      setName("");
      setDescription("");
      setSelected([]);
      setCreateOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo crear el rol.");
    } finally {
      setPending(false);
    }
  }

  async function saveRole(input: RoleDraft) {
    setPending(true);
    setPendingRoleId(input.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/rbac/roles/${input.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: input.name,
          description: input.description,
          permissionKeys: input.permissionKeys,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo actualizar el rol.");
      setEditRole(null);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar el rol.");
    } finally {
      setPending(false);
      setPendingRoleId(null);
    }
  }

  async function togglePermission(role: Role, permissionKey: string, checked: boolean) {
    if (!canManage || role.key === "OWNER" || pendingRoleId) return;
    const nextPermissionKeys = checked
      ? [...role.permissionKeys, permissionKey]
      : role.permissionKeys.filter((key) => key !== permissionKey);

    await saveRole({
      id: role.id,
      name: role.name,
      description: role.description ?? "",
      permissionKeys: nextPermissionKeys,
    });
  }

  async function deleteRole(role: Role) {
    const assignmentText = role.memberCount > 0
      ? `\n\nEste rol está asignado a ${role.memberCount} usuario${role.memberCount === 1 ? "" : "s"}. Al eliminarlo, esas asignaciones también se quitarán.`
      : "";
    if (!confirm(`¿Eliminar el rol “${role.name}”?${assignmentText}\n\nEsta acción no se puede deshacer.`)) return;

    setPendingRoleId(role.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/rbac/roles/${role.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo eliminar el rol.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo eliminar el rol.");
    } finally {
      setPendingRoleId(null);
    }
  }

  async function updateMemberRoles(memberId: string, roleIds: string[]) {
    setMemberPending(memberId);
    setMessage(null);
    try {
      const response = await fetch(`/api/company/members/${memberId}/roles`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleIds }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudieron actualizar los roles.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudieron actualizar los roles.");
    } finally {
      setMemberPending(null);
    }
  }

  function openEdit(role: Role) {
    if (role.key === "OWNER") return;
    setEditRole({
      id: role.id,
      name: role.name,
      description: role.description ?? "",
      permissionKeys: [...role.permissionKeys],
    });
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-emerald-700">Configuración</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Roles y permisos</h1>
          <p className="mt-2 text-sm text-slate-500">
            Administrá los permisos por rol y asigná uno o más roles a cada usuario.
          </p>
        </div>
        {canManage ? (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Plus size={18} /> Nuevo rol
          </button>
        ) : null}
      </div>

      {message ? <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div> : null}

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="border-b border-neutral-200 px-5 py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Matriz de permisos</h2>
              <p className="mt-1 text-xs text-slate-500">
                Cada columna es un rol. OWNER es inmutable; ADMIN, MEMBER y los roles personalizados pueden adaptarse a esta empresa.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-slate-500">
              <LockKeyhole size={14} /> OWNER siempre conserva todos los permisos.
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-1 flex-col gap-2 sm:flex-row">
              <SearchField
                value={roleSearch}
                onChange={setRoleSearch}
                placeholder="Buscar rol..."
                ariaLabel="Buscar rol"
              />
              <SearchField
                value={permissionSearch}
                onChange={setPermissionSearch}
                placeholder="Buscar permiso..."
                ariaLabel="Buscar permiso"
              />
            </div>
            <button
              type="button"
              onClick={() => setAllGroupsCollapsed(!allCollapsed)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-neutral-200 px-3 text-sm font-medium text-slate-600 hover:bg-neutral-50"
            >
              {allCollapsed ? <ChevronsUpDown size={16} /> : <ChevronsDownUp size={16} />}
              {allCollapsed ? "Expandir todo" : "Contraer todo"}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
            <span>{visibleRoles.length} de {roles.length} roles</span>
            <span>•</span>
            <span>{visiblePermissionGroups.reduce((total, [, items]) => total + items.length, 0)} de {permissions.length} permisos</span>
          </div>
        </div>

        <div className="max-h-[65vh] overflow-auto">
          <table className="min-w-[980px] w-full border-collapse text-sm">
            <thead className="sticky top-0 z-30">
              <tr className="border-b border-neutral-200 bg-neutral-50/95 backdrop-blur">
                <th className="sticky left-0 z-40 min-w-[320px] bg-neutral-50 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Permiso
                </th>
                {visibleRoles.map((role) => (
                  <th key={role.id} className="min-w-[165px] border-l border-neutral-200 bg-neutral-50/95 px-3 py-3 text-center align-top">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="font-semibold text-slate-900">{role.name}</span>
                      {role.key === "OWNER" ? (
                        <LockKeyhole size={14} className="text-slate-400" aria-label="Rol inmutable" />
                      ) : canManage ? (
                        <button
                          type="button"
                          onClick={() => openEdit(role)}
                          className="rounded p-1 text-slate-400 hover:bg-white hover:text-emerald-700"
                          title="Editar nombre, descripción y permisos"
                        >
                          <Pencil size={13} />
                        </button>
                      ) : null}
                      {!role.isSystem && canManage ? (
                        <button
                          type="button"
                          onClick={() => void deleteRole(role)}
                          disabled={pendingRoleId === role.id}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          title="Eliminar rol"
                        >
                          <Trash2 size={13} />
                        </button>
                      ) : null}
                    </div>
                    <div className="mt-1 text-[11px] font-normal text-slate-400">
                      {role.memberCount} asignación{role.memberCount === 1 ? "" : "es"}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRoles.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-5 py-10 text-center text-sm text-slate-500">
                    No encontramos roles con ese criterio.
                  </td>
                </tr>
              ) : visiblePermissionGroups.length === 0 ? (
                <tr>
                  <td colSpan={visibleRoles.length + 1} className="px-5 py-10 text-center text-sm text-slate-500">
                    No encontramos permisos con ese criterio.
                  </td>
                </tr>
              ) : (
                visiblePermissionGroups.map(([group, groupPermissions]) => {
                  const isCollapsed = !permissionSearch && collapsedGroups.has(group);
                  return (
                    <PermissionGroupRows
                      key={group}
                      group={group}
                      permissions={groupPermissions}
                      roles={visibleRoles}
                      collapsed={isCollapsed}
                      canManage={canManage}
                      pendingRoleId={pendingRoleId}
                      onToggleGroup={() => toggleGroup(group)}
                      onTogglePermission={togglePermission}
                    />
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="border-b border-neutral-200 px-5 py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Asignaciones por usuario</h2>
              <p className="mt-1 text-xs text-slate-500">
                Cada usuario tiene un rol base y puede sumar roles personalizados; sus permisos se acumulan.
              </p>
            </div>
            <div className="w-full lg:max-w-sm">
              <SearchField
                value={memberSearch}
                onChange={setMemberSearch}
                placeholder="Buscar por nombre o email..."
                ariaLabel="Buscar usuario"
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">{visibleMembers.length} de {members.length} usuarios</p>
        </div>
        <div className="max-h-[55vh] overflow-auto">
          <table className="min-w-[760px] w-full border-collapse text-sm">
            <thead className="sticky top-0 z-20">
              <tr className="border-b border-neutral-200 bg-neutral-50/95 backdrop-blur">
                <th className="sticky left-0 z-30 min-w-[280px] bg-neutral-50 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Usuario</th>
                {visibleRoles.map((role) => (
                  <th key={role.id} className="min-w-[140px] border-l border-neutral-200 bg-neutral-50/95 px-3 py-3 text-center text-xs font-semibold text-slate-600">
                    {role.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleMembers.length === 0 ? (
                <tr>
                  <td colSpan={visibleRoles.length + 1} className="px-5 py-10 text-center text-sm text-slate-500">
                    No encontramos usuarios con ese criterio.
                  </td>
                </tr>
              ) : (
                visibleMembers.map((member) => (
                  <tr key={member.id} className="border-b border-neutral-100 last:border-b-0 hover:bg-neutral-50/60">
                    <td className="sticky left-0 z-10 bg-white px-5 py-4">
                      <p className="font-medium text-slate-900">{member.name}{member.userId === currentUserId ? " (vos)" : ""}</p>
                      <p className="text-xs text-slate-500">{member.email}</p>
                    </td>
                    {visibleRoles.map((role) => {
                      const checked = member.roleIds.includes(role.id);
                      return (
                        <td key={role.id} className="border-l border-neutral-100 px-3 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!canManage || member.userId === currentUserId || memberPending === member.id}
                            onChange={(event) => {
                              if (role.isSystem) {
                                if (!event.target.checked) return;
                                const customRoleIds = member.roleIds.filter((id) => {
                                  const assignedRole = roles.find((candidate) => candidate.id === id);
                                  return assignedRole && !assignedRole.isSystem;
                                });
                                void updateMemberRoles(member.id, [...customRoleIds, role.id]);
                                return;
                              }

                              const next = event.target.checked
                                ? [...member.roleIds, role.id]
                                : member.roleIds.filter((id) => id !== role.id);
                              void updateMemberRoles(member.id, next);
                            }}
                            className="h-4 w-4 accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                            aria-label={`${member.name} - ${role.name}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {createOpen ? (
        <RoleModal
          title="Nuevo rol personalizado"
          name={name}
          description={description}
          selected={selected}
          permissions={groupedPermissions}
          pending={pending}
          submitLabel="Crear rol"
          onNameChange={setName}
          onDescriptionChange={setDescription}
          onSelectedChange={setSelected}
          onClose={() => setCreateOpen(false)}
          onSubmit={createRole}
        />
      ) : null}

      {editRole ? (
        <RoleModal
          title="Editar rol"
          name={editRole.name}
          description={editRole.description}
          selected={editRole.permissionKeys}
          permissions={groupedPermissions}
          pending={pending}
          submitLabel="Guardar cambios"
          onNameChange={(value) => setEditRole((current) => current ? { ...current, name: value } : current)}
          onDescriptionChange={(value) => setEditRole((current) => current ? { ...current, description: value } : current)}
          onSelectedChange={(value) => setEditRole((current) => current ? { ...current, permissionKeys: value } : current)}
          onClose={() => setEditRole(null)}
          onSubmit={(event) => {
            event.preventDefault();
            if (editRole) void saveRole(editRole);
          }}
        />
      ) : null}
    </div>
  );
}

function PermissionGroupRows({
  group,
  permissions,
  roles,
  collapsed,
  canManage,
  pendingRoleId,
  onToggleGroup,
  onTogglePermission,
}: {
  group: string;
  permissions: Permission[];
  roles: Role[];
  collapsed: boolean;
  canManage: boolean;
  pendingRoleId: string | null;
  onToggleGroup: () => void;
  onTogglePermission: (role: Role, permissionKey: string, checked: boolean) => Promise<void>;
}) {
  return (
    <>
      <tr className="border-y border-neutral-200 bg-neutral-50/70">
        <td colSpan={roles.length + 1} className="sticky left-0 px-0 py-0">
          <button
            type="button"
            onClick={onToggleGroup}
            className="flex w-full items-center gap-2 px-5 py-2.5 text-left hover:bg-neutral-100/80"
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronRight size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{GROUP_LABELS[group] ?? group}</span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-slate-400">{permissions.length}</span>
          </button>
        </td>
      </tr>
      {!collapsed
        ? permissions.map((permission) => (
            <tr key={permission.key} className="border-b border-neutral-100 hover:bg-neutral-50/60">
              <td className="sticky left-0 z-10 bg-white px-5 py-3 hover:bg-neutral-50">
                <div className="pl-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="block font-medium text-slate-800">{permission.name}</span>
                    {permission.sensitivity === "sensitive" ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">Sensible</span>
                    ) : null}
                  </div>
                  <span className="mt-0.5 block max-w-[460px] text-xs leading-4 text-slate-500">{permission.description}</span>
                  <span className="mt-0.5 block text-[11px] font-mono text-slate-400">{permission.key}</span>
                </div>
              </td>
              {roles.map((role) => {
                const checked = role.permissionKeys.includes(permission.key);
                const immutable = role.key === "OWNER";
                return (
                  <td key={`${role.id}-${permission.key}`} className="border-l border-neutral-100 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${permission.name} - ${role.name}`}
                      checked={checked}
                      disabled={!canManage || immutable || pendingRoleId === role.id || Boolean(pendingRoleId && pendingRoleId !== role.id)}
                      onChange={(event) => void onTogglePermission(role, permission.key, event.target.checked)}
                      className="h-4 w-4 accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </td>
                );
              })}
            </tr>
          ))
        : null}
    </>
  );
}

function SearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
}) {
  return (
    <label className="relative block w-full sm:max-w-sm">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-10 w-full rounded-xl border border-neutral-200 bg-white pl-9 pr-9 text-sm text-slate-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-neutral-100 hover:text-slate-700"
          aria-label="Limpiar búsqueda"
        >
          <X size={14} />
        </button>
      ) : null}
    </label>
  );
}

function RoleModal({
  title,
  name,
  description,
  selected,
  permissions,
  pending,
  submitLabel,
  onNameChange,
  onDescriptionChange,
  onSelectedChange,
  onClose,
  onSubmit,
}: {
  title: string;
  name: string;
  description: string;
  selected: string[];
  permissions: Array<[string, Permission[]]>;
  pending: boolean;
  submitLabel: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onSelectedChange: (value: string[]) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
}) {
  const [permissionSearch, setPermissionSearch] = useState("");

  const visiblePermissions = useMemo(() => {
    const query = normalized(permissionSearch);
    if (!query) return permissions;
    return permissions
      .map(([group, groupPermissions]) => {
        const groupLabel = GROUP_LABELS[group] ?? group;
        if (normalized(groupLabel).includes(query)) return [group, groupPermissions] as [string, Permission[]];
        return [
          group,
          groupPermissions.filter((permission) =>
            [permission.name, permission.key, permission.description].some((value) => normalized(value).includes(query))
          ),
        ] as [string, Permission[]];
      })
      .filter(([, groupPermissions]) => groupPermissions.length > 0);
  }, [permissionSearch, permissions]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={() => !pending && onClose()}>
      <form onSubmit={onSubmit} onMouseDown={(event) => event.stopPropagation()} className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-xl font-semibold text-slate-950">{title}</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            Nombre
            <input value={name} onChange={(event) => onNameChange(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-neutral-300 px-3" required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Descripción
            <input value={description} onChange={(event) => onDescriptionChange(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-neutral-300 px-3" />
          </label>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchField
            value={permissionSearch}
            onChange={setPermissionSearch}
            placeholder="Buscar permiso..."
            ariaLabel="Buscar permiso en rol"
          />
          <span className="text-xs text-slate-500">{selected.length} permisos seleccionados</span>
        </div>

        <div className="mt-4 space-y-4">
          {visiblePermissions.length ? visiblePermissions.map(([group, groupPermissions]) => (
            <div key={group} className="rounded-xl border border-neutral-200 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{GROUP_LABELS[group] ?? group}</p>
                <button
                  type="button"
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                  onClick={() => {
                    const groupKeys = groupPermissions.map((permission) => permission.key);
                    const hasAll = groupKeys.every((key) => selected.includes(key));
                    onSelectedChange(
                      hasAll
                        ? selected.filter((key) => !groupKeys.includes(key))
                        : [...new Set([...selected, ...groupKeys])]
                    );
                  }}
                >
                  {groupPermissions.every((permission) => selected.includes(permission.key)) ? "Quitar grupo" : "Seleccionar grupo"}
                </button>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {groupPermissions.map((permission) => (
                  <label key={permission.key} className="flex items-start gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="mt-1 accent-emerald-700"
                      checked={selected.includes(permission.key)}
                      onChange={(event) => onSelectedChange(
                        event.target.checked
                          ? [...selected, permission.key]
                          : selected.filter((key) => key !== permission.key)
                      )}
                    />
                    <span>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{permission.name}</span>
                        {permission.sensitivity === "sensitive" ? (
                          <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700">Sensible</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-xs leading-4 text-slate-500">{permission.description}</span>
                      <span className="mt-0.5 block text-[11px] font-mono text-slate-400">{permission.key}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )) : (
            <div className="rounded-xl border border-dashed border-neutral-200 px-4 py-8 text-center text-sm text-slate-500">
              No encontramos permisos con ese criterio.
            </div>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="h-10 rounded-xl border border-neutral-300 px-4 text-sm">Cancelar</button>
          <button type="submit" disabled={pending} className="h-10 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-50">
            {pending ? "Guardando..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
