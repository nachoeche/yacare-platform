import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const logistics = read('src/modules/logistics/service.ts');
const calculations = read('src/modules/operations/calculations.ts');
const delivery = read('src/components/delivery-notes/delivery-notes-client.tsx');
const telemetry = read('src/lib/performance.ts');
assert.match(logistics, /groups:\s*true,[\s\S]*items:\s*true,/);
assert.match(logistics, /calculateLoadedOperationRequirements\(operation\)/);
assert.doesNotMatch(logistics.match(/export async function listLogisticsOperations[\s\S]*?(?=export async function startLogisticsPreparation)/)?.[0] ?? '', /calculateOperationRequirements\(/);
assert.match(calculations, /export function calculateLoadedOperationRequirements/);
assert.match(calculations, /return calculateLoadedOperationRequirements\(operation\)/);
assert.match(delivery, /Promise\.all\(\[/);
assert.match(telemetry, /YACARE_PERF_LOGS/);
for (const path of [
 'src/app/api/delivery-notes/route.ts',
 'src/app/api/delivery-notes/options/route.ts',
 'src/app/api/operations/agenda/route.ts',
 'src/app/api/invoices/route.ts'
]) assert.match(read(path), /timeServerStep/);
console.log('PASS P5.48.4 structural checks: no per-operation requirement queries; parallel client fetch; opt-in timing.');
