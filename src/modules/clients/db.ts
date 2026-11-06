import type { PrismaClient } from "@/generated/prisma/client";

export type ClientModuleDb = Pick<
  PrismaClient,
  "client"
>;
