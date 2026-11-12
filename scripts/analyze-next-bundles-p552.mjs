import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const staticDir = path.join(root, ".next", "static", "chunks");
if (!fs.existsSync(staticDir)) {
  console.error("No Next.js production chunks found. Run npm run build first.");
  process.exitCode = 1;
} else {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".js")) {
        const buf = fs.readFileSync(full);
        files.push({ filename: path.relative(staticDir, full), raw: buf.length, gzip: zlib.gzipSync(buf, { level: 6 }).length });
      }
    }
  };
  walk(staticDir);
  files.sort((a,b) => b.gzip-a.gzip);
  console.log(`P5.52 Next bundle audit: ${files.length} JS chunks (build output)`);
  for (const file of files.slice(0,15)) {
    const marker = file.gzip > 250 * 1024 ? " [REVIEW]" : "";
    console.log(`${String((file.gzip/1024).toFixed(1)).padStart(7)} KiB gzip | ${String((file.raw/1024).toFixed(1)).padStart(7)} KiB raw | ${file.filename}${marker}`);
  }
  const pagesPath = path.join(root, ".next", "app-build-manifest.json");
  if (fs.existsSync(pagesPath)) {
    const pages = JSON.parse(fs.readFileSync(pagesPath,"utf8")).pages ?? {};
    console.log("\nRoute JS bundle estimate (unique referenced chunks; not actual network waterfall):");
    for (const route of ["/dashboard/page", "/dashboard/invoices/page", "/dashboard/operations/page", "/dashboard/stock/page", "/dashboard/purchasing/page"]) {
      const assets = [...new Set(pages[route] ?? [])].filter(x => x.endsWith(".js"));
      let bytes = 0;
      for(const asset of assets) {
        const f = path.join(root, ".next", asset.replace(/^\//,""));
        if (fs.existsSync(f)) bytes += zlib.gzipSync(fs.readFileSync(f)).length;
      }
      console.log(`${route}: ${(bytes/1024).toFixed(1)} KiB gzip, ${assets.length} referenced chunks`);
    }
  }
  console.log("Note: all-chunk totals are not initial-page download. Use browser Coverage/Network for real transferred bytes.");
}
