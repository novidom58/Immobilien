// Lädt alle Dateien der Supabase-Speicher herunter (für das wöchentliche
// Backup in .github/workflows/backup.yml). Ohne Abhängigkeiten, Node 20+.
// Aufruf: node scripts/backup-storage.mjs <Zielordner>
// Braucht NEXT_PUBLIC_SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const BUCKETS = ["kunden-dokumente", "listing-dokumente", "listing-photos"];
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ziel = process.argv[2] || "backup/storage";
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY fehlen.");
  process.exit(1);
}
const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function list(bucket, prefix) {
  const res = await fetch(`${url}/storage/v1/object/list/${bucket}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ prefix, limit: 1000, offset: 0 }),
  });
  if (!res.ok) throw new Error(`${bucket}/${prefix}: ${res.status} ${await res.text()}`);
  return res.json();
}

async function sichern(bucket, prefix = "", tiefe = 0) {
  if (tiefe > 4) return 0;
  let n = 0;
  for (const f of await list(bucket, prefix)) {
    const pfad = prefix ? `${prefix}/${f.name}` : f.name;
    if (!f.id) {
      n += await sichern(bucket, pfad, tiefe + 1);
      continue;
    }
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${pfad.split("/").map(encodeURIComponent).join("/")}`, { headers });
    if (!res.ok) throw new Error(`${bucket}/${pfad}: ${res.status}`);
    const datei = join(ziel, bucket, pfad);
    await mkdir(dirname(datei), { recursive: true });
    await writeFile(datei, Buffer.from(await res.arrayBuffer()));
    n++;
  }
  return n;
}

let total = 0;
for (const b of BUCKETS) {
  try {
    const n = await sichern(b);
    console.log(`${b}: ${n} Dateien`);
    total += n;
  } catch (e) {
    // Ein fehlender Speicher bricht das Backup nicht ab, wird aber gemeldet
    console.error(`Fehler bei ${b}: ${e.message}`);
    process.exitCode = 1;
  }
}
console.log(`Total: ${total} Dateien`);
