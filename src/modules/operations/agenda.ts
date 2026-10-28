import { OperationStatus, OperationType } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type AgendaEventType =
  | "OPERATION_START"
  | "DELIVERY"
  | "EVENT"
  | "PICKUP";

export type AgendaEvent = {
  id: string;
  type: AgendaEventType;
  at: string;
  actualAt: string | null;
  operationId: string;
  operationName: string;
  operationType: string;
  operationStatus: string;
  client: { id: string; name: string } | null;
  responsibleName: string | null;
  location: string | null;
};

type AgendaFilters = {
  status?: string | null;
  type?: string | null;
  clientId?: string | null;
  responsibleName?: string | null;
};

export async function getOperationsAgenda(
  companyId: string,
  from: Date,
  to: Date,
  filters: AgendaFilters = {}
): Promise<AgendaEvent[]> {
  const operations = await prisma.operation.findMany({
    where: {
      companyId,
      ...(filters.status ? { status: filters.status as OperationStatus } : {}),
      ...(filters.type ? { type: filters.type as OperationType } : {}),
      ...(filters.clientId ? { clientId: filters.clientId } : {}),
      ...(filters.responsibleName
        ? { responsibleName: filters.responsibleName }
        : {}),
      OR: [
        { startsAt: { gte: from, lt: to } },
        { deliveryAt: { gte: from, lt: to } },
        { pickupAt: { gte: from, lt: to } },
        {
          AND: [
            { deliveryAt: null },
            { deliveries: { some: { deliveredAt: { gte: from, lt: to } } } },
          ],
        },
      ],
    },
    select: {
      id: true,
      name: true,
      type: true,
      status: true,
      startsAt: true,
      deliveryAt: true,
      pickupAt: true,
      responsibleName: true,
      location: true,
      client: { select: { id: true, name: true } },
      deliveries: {
        orderBy: { deliveredAt: "desc" },
        take: 1,
        select: { deliveredAt: true },
      },
    },
  });

  const events: AgendaEvent[] = [];

  for (const operation of operations) {
    const common = {
      operationId: operation.id,
      operationName: operation.name,
      operationType: operation.type,
      operationStatus: operation.status,
      client: operation.client,
      responsibleName: operation.responsibleName,
      location: operation.location,
    };

    if (operation.startsAt && inRange(operation.startsAt, from, to)) {
      events.push({
        id: `${operation.id}:${operation.type === "EVENT" ? "event" : "start"}`,
        type: operation.type === "EVENT" ? "EVENT" : "OPERATION_START",
        at: operation.startsAt.toISOString(),
        actualAt: null,
        ...common,
      });
    }

    const latestDelivery = operation.deliveries[0]?.deliveredAt ?? null;
    const deliveryAt = operation.deliveryAt ?? latestDelivery;
    if (deliveryAt && inRange(deliveryAt, from, to)) {
      events.push({
        id: `${operation.id}:delivery`,
        type: "DELIVERY",
        at: deliveryAt.toISOString(),
        actualAt: latestDelivery?.toISOString() ?? null,
        ...common,
      });
    }

    if (operation.pickupAt && inRange(operation.pickupAt, from, to)) {
      events.push({
        id: `${operation.id}:pickup`,
        type: "PICKUP",
        at: operation.pickupAt.toISOString(),
        actualAt: null,
        ...common,
      });
    }
  }

  return events.sort((a, b) => a.at.localeCompare(b.at));
}

export async function getOperationsAgendaOptions(companyId: string) {
  const [clients, responsibilities] = await Promise.all([
    prisma.client.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.operation.findMany({
      where: { companyId, responsibleName: { not: null } },
      select: { responsibleName: true },
      distinct: ["responsibleName"],
      orderBy: { responsibleName: "asc" },
    }),
  ]);

  return {
    clients,
    responsibleNames: responsibilities
      .map((item) => item.responsibleName)
      .filter((value): value is string => Boolean(value)),
  };
}

function inRange(value: Date, from: Date, to: Date) {
  return value >= from && value < to;
}
