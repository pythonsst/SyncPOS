import { readdir, readFile, stat } from "fs/promises";
import { join } from "path";
import { gzipSync } from "zlib";

async function walk(d) {
  const out = [];
  for (const e of await readdir(d)) {
    const p = join(d, e);
    (await stat(p)).isDirectory() ? out.push(...await walk(p)) : out.push(p);
  }
  return out;
}

const files = (await walk("dist"))
  .filter(p => /\.(m?js|css)$/.test(p) && !p.endsWith(".map"));

let raw = 0, gz = 0;
for (const f of files) {
  const buf = await readFile(f);
  raw += buf.length;
  gz  += gzipSync(buf).length;
}
const kb = n => (n/1024).toFixed(1);

console.log(`Files: ${files.length}`);
console.log(`Raw total: ${kb(raw)} KB`);
console.log(`Gzip total: ${kb(gz)} KB`);
if (gz > 200*1024) {
  console.error("❌ Over 200 KB (gzipped).");
  process.exit(1);
} else {
  console.log("✅ Under 200 KB (gzipped).");
}
