import pg from "pg";
const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL no está configurada.");
const db = new Client({ connectionString: url });
await db.connect();
try {
  const requiredTables = ["Carrier", "Vehicle"];
  for (const table of requiredTables) {
    const r = await db.query(`SELECT to_regclass('public."${table}"') AS name`);
    if (!r.rows[0].name) throw new Error(`Falta tabla ${table}`);
  }
  const columns = await db.query(`SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public' AND ((table_name='Operation' AND column_name IN ('carrierId','vehicleId','pickupCarrierId','pickupVehicleId')) OR (table_name IN ('Delivery','DeliveryNote') AND column_name IN ('carrierId','vehicleId')))`);
  const got = new Set(columns.rows.map(r => `${r.table_name}.${r.column_name}`));
  for (const key of ['Operation.carrierId','Operation.vehicleId','Operation.pickupCarrierId','Operation.pickupVehicleId','Delivery.carrierId','Delivery.vehicleId','DeliveryNote.carrierId','DeliveryNote.vehicleId']) if (!got.has(key)) throw new Error(`Falta ${key}`);
  const vehicleDimensions = await db.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='Vehicle' AND column_name='dimensions'`);
  if (vehicleDimensions.rowCount !== 1) throw new Error('Falta Vehicle.dimensions');
  const perms = await db.query(`SELECT key FROM "Permission" WHERE key LIKE 'carriers.%'`);
  if (perms.rowCount < 4) throw new Error('Faltan permisos carriers.*');
  console.log('Carrier management smoke check OK');
} finally { await db.end(); }
