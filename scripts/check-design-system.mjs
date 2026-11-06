import {readFileSync,existsSync} from "node:fs";
import assert from "node:assert/strict";
const read=p=>readFileSync(p,"utf8");
const css=read("src/app/globals.css");
for(const name of ["background","surface","foreground","muted","border","primary","success","warning","danger","focus"]) {
 assert(css.includes(`--${name}:`),`Missing token ${name}`);
 assert(css.includes(`--color-${name}:`),`Missing Tailwind token ${name}`);
}
assert(css.includes(":root.dark"),"Missing opt-in dark tokens");
for(const name of ["button","field","table","badge","tabs","feedback","overlays","toast"]) assert(existsSync(`src/components/ui/${name}.tsx`),`Missing component ${name}`);
assert(read("src/components/ui/delete-confirm-dialog.tsx").includes('<Button intent="danger"'),"Delete dialog must use Button");
assert(read("src/components/operations/operations-table.tsx").includes("border-border"),"Operations table must use tokens");
assert(read("src/components/company-settings/company-settings-client.tsx").includes("bg-surface"),"Company Settings must use tokens");
console.log("P3.39 design-system structural checks: OK");
