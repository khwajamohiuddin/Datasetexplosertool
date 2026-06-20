import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Database,
  Download,
  FileSpreadsheet,
  Filter,
  Hash,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  ScatterChart as ScatterIcon,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  XCircle,
  Search,
  Layers,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

import {
  buildSampleDataset,
  computeColumnInfo,
  correlationMatrix,
  countDuplicates,
  Dataset,
  dropMissing,
  fillMissing,
  generateInsights,
  parseCSV,
  removeDuplicates,
  toCSV,
  totalMissing,
} from "@/lib/dataset";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dataset Explorer & Visualization Tool" },
      { name: "description", content: "Upload, clean, analyze and visualize CSV & Excel datasets in a modern dark analytics dashboard." },
      { property: "og:title", content: "Dataset Explorer & Visualization Tool" },
      { property: "og:description", content: "A professional analytics dashboard for exploring and visualizing datasets." },
    ],
  }),
  component: ExplorerPage,
});

type ChartKind = "histogram" | "bar" | "line" | "pie" | "scatter" | "box";

const CHART_OPTIONS: { value: ChartKind; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "histogram", label: "Histogram", icon: BarChart3 },
  { value: "bar", label: "Bar Chart", icon: BarChart3 },
  { value: "line", label: "Line Chart", icon: LineChartIcon },
  { value: "pie", label: "Pie Chart", icon: PieChartIcon },
  { value: "scatter", label: "Scatter Plot", icon: ScatterIcon },
  { value: "box", label: "Box Plot", icon: Activity },
];

const PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function ExplorerPage() {
  const [dataset, setDataset] = useState<Dataset>(() => buildSampleDataset());
  const fileRef = useRef<HTMLInputElement>(null);

  const infos = useMemo(() => computeColumnInfo(dataset), [dataset]);
  const numericCols = useMemo(() => infos.filter((i) => i.type === "number").map((i) => i.name), [infos]);
  const categoricalCols = useMemo(() => infos.filter((i) => i.type !== "number").map((i) => i.name), [infos]);
  const dupCount = useMemo(() => countDuplicates(dataset), [dataset]);
  const missingCount = useMemo(() => totalMissing(dataset), [dataset]);
  const insights = useMemo(() => generateInsights(dataset), [dataset]);

  // ---- File upload ----
  const handleFile = async (file: File) => {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const uploadResponse = await fetch("http://127.0.0.1:8000/upload", {
      method: "POST",
      body: formData,
    });

    const stats = await uploadResponse.json();

    const previewResponse = await fetch("http://127.0.0.1:8000/preview");
    const previewRows = await previewResponse.json();

    const columns =
      previewRows.length > 0 ? Object.keys(previewRows[0]) : [];

    const ds = {
      name: file.name,
      columns,
      rows: previewRows,
    };

    setDataset(ds);

    toast.success("Dataset uploaded successfully", {
      description: `${stats.rows} rows · ${stats.columns} columns`,
    });
  } catch (error) {
    toast.error("Upload failed");
    console.error(error);
  }
};

  const handleDownload = () => {
    const blob = new Blob([toCSV(dataset)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = dataset.name.replace(/\.[^.]+$/, "") + "_cleaned.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Download started");
  };

  return (
    <div className="min-h-screen flex w-full text-foreground">
      {/* SIDEBAR */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col gap-6 p-5 border-r border-border/60 bg-sidebar/80 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl gradient-bg grid place-items-center metric-glow">
            <Database className="size-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Explorer</p>
            <p className="text-xs text-muted-foreground">v1.0 · Analytics</p>
          </div>
        </div>

        <Card className="glass-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Upload className="size-4 text-primary" /> Upload dataset
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <button
              onClick={() => fileRef.current?.click()}
              className="group w-full rounded-xl border border-dashed border-border/70 hover:border-primary/60 transition-all py-6 px-4 text-center bg-muted/30 hover:bg-muted/50"
            >
              <FileSpreadsheet className="size-7 mx-auto mb-2 text-muted-foreground group-hover:text-primary transition-colors" />
              <p className="text-xs font-medium">Drop CSV or Excel</p>
              <p className="text-[10px] text-muted-foreground mt-1">or click to browse</p>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => {
                setDataset(buildSampleDataset());
                toast.success("Sample dataset loaded");
              }}
            >
              Load sample data
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Wand2 className="size-4 text-accent" /> Data cleaning
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            <Button
              variant="outline"
              size="sm"
              className="justify-start"
              onClick={() => {
                const next = removeDuplicates(dataset);
                const removed = dataset.rows.length - next.rows.length;
                setDataset(next);
                toast.success(`Removed ${removed} duplicate row${removed === 1 ? "" : "s"}`);
              }}
            >
              <Trash2 className="size-4" /> Remove duplicates
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="justify-start"
              onClick={() => {
                setDataset(fillMissing(dataset));
                toast.success("Filled missing values", { description: "Numeric → mean · Categorical → mode" });
              }}
            >
              <Filter className="size-4" /> Fill missing values
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="justify-start"
              onClick={() => {
                const next = dropMissing(dataset);
                const removed = dataset.rows.length - next.rows.length;
                setDataset(next);
                toast.success(`Dropped ${removed} row${removed === 1 ? "" : "s"} with missing values`);
              }}
            >
              <XCircle className="size-4" /> Drop missing rows
            </Button>
          </CardContent>
        </Card>

        <div className="mt-auto">
          <Button className="w-full gradient-bg text-white border-0 hover:opacity-90" onClick={handleDownload}>
            <Download className="size-4" /> Download cleaned CSV
          </Button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 min-w-0 flex flex-col">
        <TopBar dataset={dataset} />

        <div className="p-6 lg:p-8 space-y-8">
          <MetricsRow
            rows={dataset.rows.length}
            cols={dataset.columns.length}
            missing={missingCount}
            duplicates={dupCount}
          />

          <Tabs defaultValue="preview" className="space-y-6">
            <TabsList className="bg-card/60 backdrop-blur border border-border/60 p-1 h-auto flex flex-wrap">
              {[
                ["preview", "Preview"],
                ["info", "Info"],
                ["missing", "Missing values"],
                ["viz", "Visualization"],
                ["corr", "Correlation"],
                ["insights", "Insights"],
              ].map(([v, l]) => (
                <TabsTrigger key={v} value={v} className="data-[state=active]:gradient-bg data-[state=active]:text-white px-4">
                  {l}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="preview"><PreviewTable dataset={dataset} /></TabsContent>
            <TabsContent value="info"><DatasetInfo dataset={dataset} /></TabsContent>
            <TabsContent value="missing"><MissingPanel dataset={dataset} /></TabsContent>
            <TabsContent value="viz"><VisualizationPanel dataset={dataset} numericCols={numericCols} categoricalCols={categoricalCols} /></TabsContent>
            <TabsContent value="corr"><CorrelationPanel dataset={dataset} numericCols={numericCols} /></TabsContent>
            <TabsContent value="insights"><InsightsPanel insights={insights} /></TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}

// ============== TOP BAR ==============
function TopBar({ dataset }: { dataset: Dataset }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4 px-6 lg:px-8 h-16">
        <div className="flex items-center gap-3 min-w-0">
          <div className="lg:hidden size-9 rounded-lg gradient-bg grid place-items-center">
            <Database className="size-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight truncate">
              Dataset Explorer & <span className="gradient-text">Visualization Tool</span>
            </h1>
            <p className="hidden sm:block text-xs text-muted-foreground truncate">
              Active: <span className="text-foreground/80 font-medium">{dataset.name}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="bg-muted/60 border border-border/60 gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" /> Ready
          </Badge>
        </div>
      </div>
    </header>
  );
}

// ============== METRICS ==============
function MetricsRow({ rows, cols, missing, duplicates }: { rows: number; cols: number; missing: number; duplicates: number }) {
  const items = [
    { label: "Rows", value: rows.toLocaleString(), icon: Layers, accent: "from-[oklch(0.66_0.19_265)] to-[oklch(0.55_0.2_265)]" },
    { label: "Columns", value: cols.toLocaleString(), icon: Hash, accent: "from-[oklch(0.66_0.22_305)] to-[oklch(0.55_0.22_305)]" },
    { label: "Missing values", value: missing.toLocaleString(), icon: XCircle, accent: "from-[oklch(0.72_0.16_195)] to-[oklch(0.55_0.18_220)]" },
    { label: "Duplicate rows", value: duplicates.toLocaleString(), icon: Trash2, accent: "from-[oklch(0.7_0.2_25)] to-[oklch(0.66_0.22_305)]" },
  ];
  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
      {items.map((it, i) => (
        <Card
          key={it.label}
          className="glass-card metric-glow border-border/60 overflow-hidden relative animate-fade-in"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${it.accent}`} />
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{it.label}</p>
                <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">{it.value}</p>
              </div>
              <div className={`size-10 rounded-xl bg-gradient-to-br ${it.accent} grid place-items-center shadow-lg`}>
                <it.icon className="size-5 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ============== PREVIEW ==============
function PreviewTable({ dataset }: { dataset: Dataset }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 12;

  const filtered = useMemo(() => {
    if (!query.trim()) return dataset.rows;
    const q = query.toLowerCase();
    return dataset.rows.filter((r) => dataset.columns.some((c) => String(r[c] ?? "").toLowerCase().includes(q)));
  }, [dataset, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const slice = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <Card className="glass-card border-border/60 animate-fade-in">
      <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
        <div>
          <CardTitle className="text-base">Dataset preview</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">{filtered.length.toLocaleString()} matching rows</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
            placeholder="Search any value…"
            className="pl-9 bg-muted/40 border-border/60"
          />
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="rounded-lg border border-border/60 max-h-[520px]">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                {dataset.columns.map((c) => (
                  <TableHead key={c} className="font-semibold whitespace-nowrap text-foreground/80">{c}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {slice.map((row, idx) => (
                <TableRow key={idx} className="hover:bg-primary/5">
                  {dataset.columns.map((c) => {
                    const v = row[c];
                    return (
                      <TableCell key={c} className="whitespace-nowrap tabular-nums">
                        {v == null ? <span className="text-destructive/80 italic">null</span> : String(v)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
              {slice.length === 0 && (
                <TableRow><TableCell colSpan={dataset.columns.length} className="text-center py-10 text-muted-foreground">No rows match your search</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
        <div className="flex items-center justify-between mt-4 text-sm">
          <p className="text-muted-foreground">Page {safePage + 1} of {pageCount}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={safePage === 0}>
              <ChevronLeft className="size-4" /> Prev
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} disabled={safePage >= pageCount - 1}>
              Next <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============== INFO ==============
function DatasetInfo({ dataset }: { dataset: Dataset }) {
  const infos = useMemo(() => computeColumnInfo(dataset), [dataset]);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="glass-card border-border/60 animate-fade-in">
        <CardHeader><CardTitle className="text-base">Column types</CardTitle></CardHeader>
        <CardContent>
          <ScrollArea className="max-h-[420px]">
            <div className="grid gap-2">
              {infos.map((i) => (
                <div key={i.name} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`size-8 rounded-md grid place-items-center ${i.type === "number" ? "bg-primary/15 text-primary" : i.type === "date" ? "bg-accent/15 text-accent" : "bg-muted-foreground/15 text-muted-foreground"}`}>
                      {i.type === "number" ? <Hash className="size-4" /> : <FileSpreadsheet className="size-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{i.name}</p>
                      <p className="text-xs text-muted-foreground">{i.unique} unique · {i.missing} missing</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="capitalize border-border/70">{i.type}</Badge>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Card className="glass-card border-border/60 animate-fade-in">
        <CardHeader><CardTitle className="text-base">Summary statistics</CardTitle></CardHeader>
        <CardContent>
          <ScrollArea className="max-h-[420px]">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Column</TableHead>
                  <TableHead className="text-right">Min</TableHead>
                  <TableHead className="text-right">Max</TableHead>
                  <TableHead className="text-right">Mean</TableHead>
                  <TableHead className="text-right">Median</TableHead>
                  <TableHead className="text-right">Std</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {infos.filter((i) => i.type === "number").map((i) => (
                  <TableRow key={i.name}>
                    <TableCell className="font-medium">{i.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{i.min}</TableCell>
                    <TableCell className="text-right tabular-nums">{i.max}</TableCell>
                    <TableCell className="text-right tabular-nums">{i.mean}</TableCell>
                    <TableCell className="text-right tabular-nums">{i.median}</TableCell>
                    <TableCell className="text-right tabular-nums">{i.std}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

// ============== MISSING ==============
function MissingPanel({ dataset }: { dataset: Dataset }) {
  const infos = useMemo(() => computeColumnInfo(dataset), [dataset]);
  const total = dataset.rows.length;
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {infos.map((i, idx) => {
        const pct = total === 0 ? 0 : (i.missing / total) * 100;
        return (
          <Card key={i.name} className="glass-card border-border/60 animate-fade-in" style={{ animationDelay: `${idx * 40}ms` }}>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium truncate">{i.name}</p>
                <span className={`text-xs tabular-nums ${pct > 0 ? "text-accent" : "text-emerald-400"}`}>{pct.toFixed(1)}%</span>
              </div>
              <Progress value={pct} className="h-2 bg-muted/40 [&>div]:gradient-bg" />
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>{i.missing} missing</span>
                <span>{total - i.missing} present</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ============== VISUALIZATION ==============
function VisualizationPanel({
  dataset,
  numericCols,
  categoricalCols,
}: {
  dataset: Dataset;
  numericCols: string[];
  categoricalCols: string[];
}) {
  const [kind, setKind] = useState<ChartKind>("bar");
  const allCols = [...categoricalCols, ...numericCols];
  const [xAxis, setXAxis] = useState<string>(categoricalCols[0] ?? allCols[0] ?? "");
  const [yAxis, setYAxis] = useState<string>(numericCols[0] ?? "");
  const [color, setColor] = useState<string>(categoricalCols[0] ?? "");

  const data = useMemo(() => buildChartData(dataset, kind, xAxis, yAxis, color), [dataset, kind, xAxis, yAxis, color]);

  return (
    <Card className="glass-card border-border/60 animate-fade-in">
      <CardHeader>
        <div className="flex flex-wrap gap-3 items-end justify-between">
          <div>
            <CardTitle className="text-base">Visualization</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">Plotly-style interactive charts</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 w-full lg:w-auto">
            <Selector label="Chart type" value={kind} onChange={(v) => setKind(v as ChartKind)}
              options={CHART_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
            <Selector label="X-axis" value={xAxis} onChange={setXAxis} options={allCols.map((c) => ({ value: c, label: c }))} />
            <Selector label="Y-axis" value={yAxis} onChange={setYAxis} options={numericCols.map((c) => ({ value: c, label: c }))} disabled={kind === "pie" || kind === "histogram"} />
            <Selector label="Color" value={color} onChange={setColor} options={[{ value: "", label: "None" }, ...categoricalCols.map((c) => ({ value: c, label: c }))]} />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[420px] w-full rounded-xl bg-gradient-to-b from-muted/30 to-transparent border border-border/50 p-4">
          <ResponsiveContainer width="100%" height="100%">
            {renderChart(kind, data)}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function Selector({ label, value, onChange, options, disabled }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; disabled?: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <Select value={value || "__none"} onValueChange={(v) => onChange(v === "__none" ? "" : v)} disabled={disabled}>
        <SelectTrigger className="bg-muted/40 border-border/60 h-9">
          <SelectValue placeholder="Select…" />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value || "__none"} value={o.value || "__none"}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function buildChartData(ds: Dataset, kind: ChartKind, x: string, y: string, color: string) {
  if (!x) return [] as any[];
  if (kind === "histogram") {
    const values = ds.rows.map((r) => r[x]).filter((v): v is number => typeof v === "number");
    if (values.length === 0) return [];
    const min = Math.min(...values), max = Math.max(...values);
    const bins = 12;
    const step = (max - min) / bins || 1;
    const out = Array.from({ length: bins }, (_, i) => ({
      bucket: `${(min + i * step).toFixed(1)}`,
      count: 0,
    }));
    for (const v of values) {
      const idx = Math.min(bins - 1, Math.floor((v - min) / step));
      out[idx].count++;
    }
    return out;
  }
  if (kind === "pie") {
    const counts = new Map<string, number>();
    for (const r of ds.rows) {
      const k = String(r[x] ?? "Unknown");
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return Array.from(counts, ([name, value]) => ({ name, value }));
  }
  if (kind === "scatter") {
    return ds.rows
      .filter((r) => typeof r[x] === "number" && typeof r[y] === "number")
      .map((r) => ({ x: r[x] as number, y: r[y] as number, group: color ? String(r[color]) : "all" }));
  }
  if (kind === "box") {
    // Simulated box: min/q1/median/q3/max bars grouped by x
    const groups = new Map<string, number[]>();
    for (const r of ds.rows) {
      const k = String(r[x] ?? "Unknown");
      const v = r[y];
      if (typeof v !== "number") continue;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(v);
    }
    return Array.from(groups, ([name, arr]) => {
      const s = arr.sort((a, b) => a - b);
      const q = (p: number) => s[Math.floor((s.length - 1) * p)];
      return { name, min: s[0], q1: q(0.25), median: q(0.5), q3: q(0.75), max: s[s.length - 1] };
    });
  }
  // bar / line: aggregate y (mean) by x
  const groups = new Map<string, number[]>();
  for (const r of ds.rows) {
    const k = String(r[x] ?? "Unknown");
    const v = r[y];
    if (typeof v !== "number") continue;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(v);
  }
  return Array.from(groups, ([name, arr]) => ({
    name,
    value: +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2),
  })).slice(0, 30);
}

function chartTooltipStyle() {
  return {
    contentStyle: {
      background: "oklch(0.21 0.028 265)",
      border: "1px solid oklch(0.3 0.03 265 / 0.6)",
      borderRadius: 10,
      color: "white",
    } as React.CSSProperties,
    labelStyle: { color: "rgba(255,255,255,0.7)" } as React.CSSProperties,
  };
}

function renderChart(kind: ChartKind, data: any[]) {
  const t = chartTooltipStyle();
  const grid = <CartesianGrid stroke="oklch(0.3 0.03 265 / 0.4)" strokeDasharray="3 3" />;
  if (kind === "histogram") {
    return (
      <BarChart data={data}>
        <defs>
          <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.95} />
            <stop offset="100%" stopColor="var(--brand-2)" stopOpacity={0.7} />
          </linearGradient>
        </defs>
        {grid}
        <XAxis dataKey="bucket" stroke="oklch(0.7 0.03 260)" fontSize={11} />
        <YAxis stroke="oklch(0.7 0.03 260)" fontSize={11} />
        <RTooltip {...t} />
        <Bar dataKey="count" fill="url(#g1)" radius={[6, 6, 0, 0]} />
      </BarChart>
    );
  }
  if (kind === "bar") {
    return (
      <BarChart data={data}>
        <defs>
          <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.95} />
            <stop offset="100%" stopColor="var(--brand-2)" stopOpacity={0.7} />
          </linearGradient>
        </defs>
        {grid}
        <XAxis dataKey="name" stroke="oklch(0.7 0.03 260)" fontSize={11} />
        <YAxis stroke="oklch(0.7 0.03 260)" fontSize={11} />
        <RTooltip {...t} />
        <Bar dataKey="value" fill="url(#g2)" radius={[6, 6, 0, 0]} />
      </BarChart>
    );
  }
  if (kind === "line") {
    return (
      <LineChart data={data}>
        {grid}
        <XAxis dataKey="name" stroke="oklch(0.7 0.03 260)" fontSize={11} />
        <YAxis stroke="oklch(0.7 0.03 260)" fontSize={11} />
        <RTooltip {...t} />
        <Line type="monotone" dataKey="value" stroke="var(--brand)" strokeWidth={2.5} dot={{ fill: "var(--brand-2)", r: 3 }} />
      </LineChart>
    );
  }
  if (kind === "pie") {
    return (
      <PieChart>
        <RTooltip {...t} />
        <Legend />
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={140} innerRadius={70} paddingAngle={2}>
          {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
        </Pie>
      </PieChart>
    );
  }
  if (kind === "scatter") {
    return (
      <ScatterChart>
        {grid}
        <XAxis type="number" dataKey="x" stroke="oklch(0.7 0.03 260)" fontSize={11} />
        <YAxis type="number" dataKey="y" stroke="oklch(0.7 0.03 260)" fontSize={11} />
        <RTooltip {...t} cursor={{ stroke: "var(--brand)", strokeDasharray: "3 3" }} />
        <Scatter data={data} fill="var(--brand)" />
      </ScatterChart>
    );
  }
  // box (approx with stacked bars)
  return (
    <BarChart data={data}>
      {grid}
      <XAxis dataKey="name" stroke="oklch(0.7 0.03 260)" fontSize={11} />
      <YAxis stroke="oklch(0.7 0.03 260)" fontSize={11} />
      <RTooltip {...t} />
      <Legend />
      <Bar dataKey="min" stackId="a" fill="transparent" />
      <Bar dataKey="q1" stackId="a" fill="var(--chart-2)" />
      <Bar dataKey="median" stackId="a" fill="var(--brand)" />
      <Bar dataKey="q3" stackId="a" fill="var(--chart-2)" />
      <Bar dataKey="max" stackId="a" fill="var(--chart-3)" />
    </BarChart>
  );
}

// ============== CORRELATION ==============
function CorrelationPanel({ dataset, numericCols }: { dataset: Dataset; numericCols: string[] }) {
  const matrix = useMemo(() => correlationMatrix(dataset, numericCols), [dataset, numericCols]);
  const colorFor = (v: number) => {
    const a = Math.min(1, Math.abs(v));
    return v >= 0
      ? `color-mix(in oklab, var(--brand) ${a * 90}%, transparent)`
      : `color-mix(in oklab, var(--brand-2) ${a * 90}%, transparent)`;
  };
  const pairs = useMemo(() => {
    const out: { a: string; b: string; v: number }[] = [];
    for (let i = 0; i < numericCols.length; i++)
      for (let j = i + 1; j < numericCols.length; j++)
        out.push({ a: numericCols[i], b: numericCols[j], v: matrix[i][j] });
    return out.sort((x, y) => Math.abs(y.v) - Math.abs(x.v)).slice(0, 8);
  }, [matrix, numericCols]);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="glass-card border-border/60 lg:col-span-2 animate-fade-in">
        <CardHeader><CardTitle className="text-base">Correlation heatmap</CardTitle></CardHeader>
        <CardContent>
          <ScrollArea className="w-full">
            <div className="inline-block min-w-full">
              <div className="grid" style={{ gridTemplateColumns: `140px repeat(${numericCols.length}, minmax(72px, 1fr))` }}>
                <div />
                {numericCols.map((c) => (
                  <div key={c} className="text-[11px] text-muted-foreground p-2 text-center truncate font-medium">{c}</div>
                ))}
                {numericCols.map((row, i) => (
                  <div key={`row-${row}`} className="contents">
                    <div className="text-[11px] text-muted-foreground p-2 truncate font-medium">{row}</div>
                    {numericCols.map((_, j) => {
                      const v = matrix[i][j];
                      return (
                        <div
                          key={`${i}-${j}`}
                          className="aspect-square m-0.5 rounded-md grid place-items-center text-[11px] font-medium tabular-nums border border-border/40"
                          style={{ background: colorFor(v), color: Math.abs(v) > 0.5 ? "white" : "oklch(0.9 0.01 250)" }}
                        >
                          {v.toFixed(2)}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Card className="glass-card border-border/60 animate-fade-in">
        <CardHeader><CardTitle className="text-base">Top feature relationships</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {pairs.map((p, i) => (
            <div key={i} className="rounded-lg border border-border/60 bg-muted/30 p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="truncate"><span className="text-foreground/90 font-medium">{p.a}</span> <span className="text-muted-foreground">↔</span> <span className="text-foreground/90 font-medium">{p.b}</span></span>
                <Badge variant="outline" className={`tabular-nums border-border/70 ${p.v >= 0 ? "text-primary" : "text-accent"}`}>{p.v.toFixed(2)}</Badge>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-muted/50 overflow-hidden">
                <div className={`h-full ${p.v >= 0 ? "bg-primary" : "bg-accent"}`} style={{ width: `${Math.abs(p.v) * 100}%` }} />
              </div>
            </div>
          ))}
          {pairs.length === 0 && <p className="text-sm text-muted-foreground">Need at least 2 numeric columns.</p>}
        </CardContent>
      </Card>
    </div>
  );
}

// ============== INSIGHTS ==============
function InsightsPanel({ insights }: { insights: string[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {insights.map((text, i) => (
        <Card key={i} className="glass-card border-border/60 animate-fade-in" style={{ animationDelay: `${i * 60}ms` }}>
          <CardContent className="pt-5 flex gap-3">
            <div className="size-9 rounded-lg gradient-bg grid place-items-center shrink-0 metric-glow">
              <Sparkles className="size-4 text-white" />
            </div>
            <p className="text-sm leading-relaxed">{text}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
