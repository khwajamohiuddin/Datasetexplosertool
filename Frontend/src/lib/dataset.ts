// Dataset helpers: types, sample data, parsing, statistics

export type Cell = string | number | null;
export type Row = Record<string, Cell>;
export type ColType = "number" | "string" | "date";

export interface Dataset {
  name: string;
  columns: string[];
  rows: Row[];
}

export interface ColumnInfo {
  name: string;
  type: ColType;
  missing: number;
  unique: number;
  // numeric stats
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  std?: number;
}

// --- Sample dataset: realistic e-commerce orders ---
const REGIONS = ["North America", "Europe", "Asia", "South America", "Africa"];
const CATEGORIES = ["Electronics", "Clothing", "Home", "Books", "Sports", "Beauty"];
const CHANNELS = ["Online", "Retail", "Wholesale"];

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function buildSampleDataset(): Dataset {
  const rand = rng(42);
  const rows: Row[] = [];
  const start = new Date(2024, 0, 1).getTime();
  for (let i = 0; i < 250; i++) {
    const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)];
    const region = REGIONS[Math.floor(rand() * REGIONS.length)];
    const channel = CHANNELS[Math.floor(rand() * CHANNELS.length)];
    const units = 1 + Math.floor(rand() * 20);
    const price = +(10 + rand() * 490).toFixed(2);
    const discount = +(rand() * 0.4).toFixed(2);
    const revenue = +(units * price * (1 - discount)).toFixed(2);
    const profit = +(revenue * (0.05 + rand() * 0.35)).toFixed(2);
    const rating = +(2 + rand() * 3).toFixed(1);
    const date = new Date(start + Math.floor(rand() * 360) * 86400000)
      .toISOString()
      .slice(0, 10);

    // Inject some missing values + duplicates realistically
    rows.push({
      order_id: `ORD-${1000 + i}`,
      date,
      region: rand() < 0.04 ? null : region,
      category,
      channel,
      units,
      price,
      discount: rand() < 0.06 ? null : discount,
      revenue,
      profit: rand() < 0.05 ? null : profit,
      customer_rating: rand() < 0.08 ? null : rating,
    });
  }
  // Add a few duplicate rows
  rows.push({ ...rows[5] });
  rows.push({ ...rows[27] });
  rows.push({ ...rows[120] });

  return {
    name: "sample_orders.csv",
    columns: [
      "order_id",
      "date",
      "region",
      "category",
      "channel",
      "units",
      "price",
      "discount",
      "revenue",
      "profit",
      "customer_rating",
    ],
    rows,
  };
}

// --- CSV parsing (simple, handles quoted fields) ---
export function parseCSV(text: string, name = "uploaded.csv"): Dataset {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length === 0) return { name, columns: [], rows: [] };
  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (inQ) {
        if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') inQ = false;
        else cur += c;
      } else {
        if (c === ",") { out.push(cur); cur = ""; }
        else if (c === '"') inQ = true;
        else cur += c;
      }
    }
    out.push(cur);
    return out;
  };
  const columns = parseLine(lines[0]).map((c) => c.trim());
  const rows: Row[] = lines.slice(1).map((line) => {
    const vals = parseLine(line);
    const row: Row = {};
    columns.forEach((col, idx) => {
      const raw = (vals[idx] ?? "").trim();
      if (raw === "" || raw.toLowerCase() === "null" || raw.toLowerCase() === "nan") {
        row[col] = null;
      } else if (!isNaN(Number(raw)) && raw !== "") {
        row[col] = Number(raw);
      } else {
        row[col] = raw;
      }
    });
    return row;
  });
  return { name, columns, rows };
}

// --- Inference + stats ---
export function inferType(values: Cell[]): ColType {
  let nums = 0, strs = 0, dates = 0, total = 0;
  for (const v of values) {
    if (v == null) continue;
    total++;
    if (typeof v === "number") nums++;
    else if (typeof v === "string") {
      if (/^\d{4}-\d{2}-\d{2}/.test(v)) dates++;
      else strs++;
    }
  }
  if (total === 0) return "string";
  if (nums / total > 0.7) return "number";
  if (dates / total > 0.7) return "date";
  return "string";
}

export function computeColumnInfo(ds: Dataset): ColumnInfo[] {
  return ds.columns.map((col) => {
    const vals = ds.rows.map((r) => r[col]);
    const type = inferType(vals);
    const missing = vals.filter((v) => v == null).length;
    const unique = new Set(vals.map((v) => (v == null ? "__NA__" : String(v)))).size;
    const info: ColumnInfo = { name: col, type, missing, unique };
    if (type === "number") {
      const nums = vals.filter((v): v is number => typeof v === "number");
      if (nums.length) {
        const sorted = [...nums].sort((a, b) => a - b);
        const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        const median =
          sorted.length % 2 === 1
            ? sorted[(sorted.length - 1) / 2]
            : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
        const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
        info.min = sorted[0];
        info.max = sorted[sorted.length - 1];
        info.mean = +mean.toFixed(3);
        info.median = +median.toFixed(3);
        info.std = +Math.sqrt(variance).toFixed(3);
      }
    }
    return info;
  });
}

export function countDuplicates(ds: Dataset): number {
  const seen = new Set<string>();
  let dup = 0;
  for (const row of ds.rows) {
    const key = ds.columns.map((c) => String(row[c])).join("\u0001");
    if (seen.has(key)) dup++;
    else seen.add(key);
  }
  return dup;
}

export function totalMissing(ds: Dataset): number {
  let m = 0;
  for (const row of ds.rows) for (const col of ds.columns) if (row[col] == null) m++;
  return m;
}

export function removeDuplicates(ds: Dataset): Dataset {
  const seen = new Set<string>();
  const rows: Row[] = [];
  for (const row of ds.rows) {
    const key = ds.columns.map((c) => String(row[c])).join("\u0001");
    if (!seen.has(key)) { seen.add(key); rows.push(row); }
  }
  return { ...ds, rows };
}

export function dropMissing(ds: Dataset): Dataset {
  const rows = ds.rows.filter((r) => ds.columns.every((c) => r[c] != null));
  return { ...ds, rows };
}

export function fillMissing(ds: Dataset): Dataset {
  const infos = computeColumnInfo(ds);
  const fills: Record<string, Cell> = {};
  for (const info of infos) {
    if (info.type === "number" && info.mean !== undefined) fills[info.name] = +info.mean.toFixed(2);
    else {
      const counts = new Map<string, number>();
      for (const r of ds.rows) {
        const v = r[info.name];
        if (v == null) continue;
        const k = String(v);
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
      let best = "Unknown", bestC = -1;
      counts.forEach((c, k) => { if (c > bestC) { best = k; bestC = c; } });
      fills[info.name] = best;
    }
  }
  const rows = ds.rows.map((r) => {
    const nr: Row = { ...r };
    for (const col of ds.columns) if (nr[col] == null) nr[col] = fills[col];
    return nr;
  });
  return { ...ds, rows };
}

export function toCSV(ds: Dataset): string {
  const escape = (v: Cell) => {
    if (v == null) return "";
    const s = String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const header = ds.columns.join(",");
  const body = ds.rows.map((r) => ds.columns.map((c) => escape(r[c])).join(",")).join("\n");
  return `${header}\n${body}`;
}

// Pearson correlation matrix for numeric columns
export function correlationMatrix(ds: Dataset, numericCols: string[]): number[][] {
  const n = numericCols.length;
  const vectors = numericCols.map((col) => ds.rows.map((r) => (typeof r[col] === "number" ? (r[col] as number) : NaN)));
  const result: number[][] = [];
  for (let i = 0; i < n; i++) {
    result[i] = [];
    for (let j = 0; j < n; j++) {
      result[i][j] = pearson(vectors[i], vectors[j]);
    }
  }
  return result;
}

function pearson(a: number[], b: number[]): number {
  const pairs: [number, number][] = [];
  for (let i = 0; i < a.length; i++) if (!isNaN(a[i]) && !isNaN(b[i])) pairs.push([a[i], b[i]]);
  if (pairs.length < 2) return 0;
  const meanA = pairs.reduce((s, p) => s + p[0], 0) / pairs.length;
  const meanB = pairs.reduce((s, p) => s + p[1], 0) / pairs.length;
  let num = 0, da = 0, db = 0;
  for (const [x, y] of pairs) {
    num += (x - meanA) * (y - meanB);
    da += (x - meanA) ** 2;
    db += (y - meanB) ** 2;
  }
  const den = Math.sqrt(da * db);
  return den === 0 ? 0 : +(num / den).toFixed(3);
}

export function generateInsights(ds: Dataset): string[] {
  const insights: string[] = [];
  const infos = computeColumnInfo(ds);
  insights.push(`Dataset contains ${ds.rows.length.toLocaleString()} rows across ${ds.columns.length} columns.`);
  const dup = countDuplicates(ds);
  if (dup > 0) insights.push(`Detected ${dup} duplicate row${dup > 1 ? "s" : ""} — consider removing them to avoid skewed metrics.`);
  const worst = [...infos].filter((i) => i.missing > 0).sort((a, b) => b.missing - a.missing)[0];
  if (worst) insights.push(`Column "${worst.name}" has the highest missingness (${worst.missing} values, ${((worst.missing / ds.rows.length) * 100).toFixed(1)}%).`);
  const numerics = infos.filter((i) => i.type === "number");
  if (numerics.length >= 2) {
    const cols = numerics.map((n) => n.name);
    const mat = correlationMatrix(ds, cols);
    let best = { i: 0, j: 1, v: 0 };
    for (let i = 0; i < cols.length; i++)
      for (let j = i + 1; j < cols.length; j++)
        if (Math.abs(mat[i][j]) > Math.abs(best.v)) best = { i, j, v: mat[i][j] };
    if (Math.abs(best.v) > 0.3)
      insights.push(`Strong ${best.v > 0 ? "positive" : "negative"} correlation (${best.v.toFixed(2)}) between "${cols[best.i]}" and "${cols[best.j]}".`);
  }
  const highSkew = numerics.find((n) => n.mean !== undefined && n.median !== undefined && n.std && Math.abs(n.mean - n.median) > n.std * 0.5);
  if (highSkew) insights.push(`"${highSkew.name}" appears skewed (mean ${highSkew.mean} vs median ${highSkew.median}). Consider log-transform before modeling.`);
  const cat = infos.find((i) => i.type === "string" && i.unique <= 10 && i.unique > 1);
  if (cat) insights.push(`"${cat.name}" looks categorical with ${cat.unique} unique values — good candidate for grouping or color encoding.`);
  if (insights.length < 3) insights.push("Data looks clean overall. Try the visualization panel to explore distributions.");
  return insights;
}
