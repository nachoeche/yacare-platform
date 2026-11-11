/** Targeted regression checks for P5.48 without requiring a live database. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('typescript');
function loadTs(file, mocked) {
  const source = fs.readFileSync(file, 'utf8');
  const compiled = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const sandbox = { exports, require: (name) => {
    if (name in mocked) return mocked[name];
    throw new Error(`Unexpected module: ${name}`);
  }};
  vm.runInNewContext(compiled, sandbox, { filename: file });
  return exports;
}

const sampleQuotes = [
  { id: 'quote-one', finalPrice: null,
    groups: [{ id: 'g', parentGroupId: null, quantity: 2 }],
    items: [
      { groupId: 'g', quantity: 3, unitCost: 5, unitPrice: 10, pricingModeSnapshot: 'PER_UNIT', pricingMultiplierSnapshot: 1 },
      { groupId: 'g', quantity: 9, unitCost: 0, unitPrice: 15, pricingModeSnapshot: 'FIXED', pricingMultiplierSnapshot: 1 },
    ],
  },
  { id: 'quote-two', finalPrice: 80, groups: [], items: [{ groupId: null, quantity: 2, unitCost: 12, unitPrice: 25, pricingModeSnapshot: 'PER_DAY', pricingMultiplierSnapshot: 3 }] },
];
let batchReads = 0;
const { calculateQuoteTotalsBatch, calculateQuoteTotalsFromData, calculateQuoteTotals } = loadTs('src/modules/quotes/calculations.ts', {
  '@/lib/prisma': { prisma: {
    quote: {
      async findMany({ where }) {
        batchReads++;
        assert.equal(where.companyId, 'tenant-a');
        assert.deepEqual(Array.from(where.id.in), ['quote-one', 'quote-two']);
        return sampleQuotes;
      },
      async findFirst({ where }) {
        assert.equal(where.companyId, 'tenant-a');
        return sampleQuotes.find((quote) => quote.id === where.id) ?? null;
      },
    },
  } },
});
const result = await calculateQuoteTotalsBatch('tenant-a', ['quote-one', 'quote-two', 'quote-one']);
assert.equal(batchReads, 1, 'batch lookup must not issue one SQL read per quote');
assert.equal(result.get('quote-one').cost, 30);
assert.equal(result.get('quote-one').basePrice, 90);
assert.equal(result.get('quote-one').finalPrice, 90);
assert.equal(result.get('quote-two').cost, 24);
assert.equal(result.get('quote-two').basePrice, 150);
assert.equal(result.get('quote-two').finalPrice, 80);
assert.equal(result.get('quote-two').profit, 56);
assert.equal(result.get('quote-two').marginPercentage, 70);
assert.equal(JSON.stringify(result.get('quote-one')), JSON.stringify(calculateQuoteTotalsFromData(sampleQuotes[0])));
assert.equal(JSON.stringify(await calculateQuoteTotals('tenant-a', 'quote-one')), JSON.stringify(result.get('quote-one')));
assert.equal((await calculateQuoteTotalsBatch('tenant-a', [])).size, 0);
assert.equal(batchReads, 1, 'empty input should not hit database');

const sessionSource = fs.readFileSync('src/lib/session.ts', 'utf8');
const tenantSource = fs.readFileSync('src/modules/companies/tenant-context.ts', 'utf8');
assert.match(sessionSource, /cache\(async function getCurrentSession/);
assert.match(tenantSource, /cache\(async function getTenantContext/);
const quotesPage = fs.readFileSync('src/app/dashboard/quotes/page.tsx', 'utf8');
assert.match(quotesPage, /calculateQuoteTotalsBatch/);
assert.match(quotesPage, /getQuoteListOptions/);
const reportsPage = fs.readFileSync('src/app/dashboard/reports/page.tsx', 'utf8');
const reportsClient = fs.readFileSync('src/components/reporting/reporting-client.tsx', 'utf8');
assert.match(reportsPage, /selectedGroup.*await buildReport/s);
assert.doesNotMatch(reportsPage, /Promise\.all\(groups\.map/);
assert.match(reportsClient, /navigate\(g\)/);
const optionsSource = fs.readFileSync('src/modules/quotes/queries.ts', 'utf8');
assert.match(optionsSource, /getQuoteListOptions/);
console.log('PASS P5.48: targeted checks for batch totals, tenant scoping, request cache, and reporting lazy loads.');
