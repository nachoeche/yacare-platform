import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const content = readFileSync('src/components/dashboard/custom-dashboard.tsx', 'utf8');
for (const feature of ['Widgets disponibles', 'addWidget', 'onDragStart', 'onDragOver', 'onDrop', 'onDragEnd', 'dataTransfer', 'Guardar cambios', 'Cancelar', 'setSavedWidgets', 'aria-label={`Agregar']) {
  assert.ok(content.includes(feature), `Missing dashboard editor behavior: ${feature}`);
}
assert.match(content, /catalog\.filter\(/);
assert.match(content, /fetch\("\/api\/dashboard\/layout"/);
console.log('P3.42 dashboard visual editor checks: OK');
