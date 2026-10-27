import { useEffect, useState } from "react";

export type IndicatorKey = "varietas" | "bulir" | "aroma" | "asal" | "campuran";
export type IndicatorResult = "belum" | "sesuai" | "meragukan" | "tidak";
export type BatchStatus = "menunggu" | "sesuai" | "lanjutan" | "tidak_sesuai";

export interface KnowledgeIndicator {
  key: IndicatorKey;
  name: string;
  description: string;
  method: string;
  reference: string;
  source: string;
}

export interface KnowledgeSource {
  id: string;
  type: "Wawancara petani" | "Produsen" | "Penggilingan" | "Narasumber lain" | "Literatur";
  name: string;
  date: string;
  summary: string;
  simulated: boolean;
}

export interface TimelineEvent {
  type: "registrasi" | "pemeriksaan" | "pengesahan" | "blockchain";
  at: string;
  by: string;
  note: string;
}

export interface ChainRecord {
  dataHash: string;
  recordedAt: string;
  recorder: string;
  status: "SIMULASI" | "Terkonfirmasi";
  network: string;
  blockNumber: number | null;
  txHash: string | null;
}

export interface Batch {
  id: string;
  productName: string;
  variety: string;
  producer: string;
  origin: string;
  harvestDate: string;
  registrationDate: string;
  photo: string | null;
  documentName: string | null;
  simulated: boolean;
  status: BatchStatus;
  indicators: Record<IndicatorKey, { observation: string; result: IndicatorResult }>;
  inspector: string;
  inspectorNotes: string;
  inspectedAt: string | null;
  events: TimelineEvent[];
  chain: ChainRecord[];
}

export const STATUS_LABEL: Record<BatchStatus, string> = {
  menunggu: "Menunggu pemeriksaan",
  sesuai: "Sesuai berdasarkan bukti yang tersedia",
  lanjutan: "Perlu pemeriksaan lanjutan",
  tidak_sesuai: "Tidak sesuai berdasarkan hasil pemeriksaan",
};

export const RESULT_LABEL: Record<IndicatorResult, string> = {
  belum: "Belum diperiksa",
  sesuai: "Sesuai",
  meragukan: "Meragukan",
  tidak: "Tidak sesuai",
};

export const DEFAULT_INDICATORS: KnowledgeIndicator[] = [
  { key: "varietas", name: "Varietas beras", description: "Kecocokan varietas yang diklaim dengan ciri fisik dan dokumen benih.", method: "Pencocokan dokumen benih dan ciri morfologi bulir.", reference: "(isi data referensi varietas)", source: "(isi sumber)" },
  { key: "bulir", name: "Bentuk bulir", description: "Panjang, ramping/bulat, warna, dan kebeningan bulir.", method: "Pengamatan visual dan pengukuran sampel bulir.", reference: "(isi ukuran/rasio referensi)", source: "(isi sumber)" },
  { key: "aroma", name: "Aroma", description: "Aroma khas beras mentah maupun setelah dimasak.", method: "Uji cium oleh penguji berpengalaman.", reference: "(isi deskripsi aroma referensi)", source: "(isi sumber)" },
  { key: "asal", name: "Asal sawah", description: "Kesesuaian wilayah produksi yang diklaim dengan bukti lapangan.", method: "Cek dokumen, lokasi, dan konfirmasi kelompok tani.", reference: "(isi wilayah referensi)", source: "(isi sumber)" },
  { key: "campuran", name: "Indikasi pencampuran", description: "Adanya bulir dari varietas lain atau beras berbeda kualitas.", method: "Sortir sampel dan hitung proporsi bulir berbeda.", reference: "(isi ambang batas)", source: "(isi sumber)" },
];

const emptyIndicators = (): Batch["indicators"] => ({
  varietas: { observation: "", result: "belum" },
  bulir: { observation: "", result: "belum" },
  aroma: { observation: "", result: "belum" },
  asal: { observation: "", result: "belum" },
  campuran: { observation: "", result: "belum" },
});

export function newBatch(p: Omit<Batch, "status" | "indicators" | "inspector" | "inspectorNotes" | "inspectedAt" | "events" | "chain" | "simulated">, simulated = false): Batch {
  return {
    ...p,
    simulated,
    status: "menunggu",
    indicators: emptyIndicators(),
    inspector: "",
    inspectorNotes: "",
    inspectedAt: null,
    events: [{ type: "registrasi", at: new Date(p.registrationDate).toISOString(), by: p.producer, note: "Batch didaftarkan di aplikasi." }],
    chain: [],
  };
}

function seed(): Batch[] {
  const a = newBatch({ id: "SIM-BRS-001", productName: "Beras Pandan Wangi (SIMULASI)", variety: "Pandan Wangi", producer: "Petani Contoh A", origin: "Contoh: Kab. Cianjur", harvestDate: "2026-08-10", registrationDate: "2026-09-01", photo: null, documentName: null }, true);
  const b = newBatch({ id: "SIM-BRS-002", productName: "Beras Rojolele (SIMULASI)", variety: "Rojolele", producer: "Petani Contoh B", origin: "Contoh: Kab. Klaten", harvestDate: "2026-08-20", registrationDate: "2026-09-05", photo: null, documentName: null }, true);
  b.status = "lanjutan";
  b.inspector = "Pemeriksa Contoh";
  b.inspectorNotes = "Data contoh SIMULASI — bukan hasil pemeriksaan nyata.";
  b.inspectedAt = "2026-09-10T03:00:00.000Z";
  b.indicators.bulir = { observation: "SIMULASI: sebagian bulir tampak lebih ramping.", result: "meragukan" };
  b.events.push({ type: "pemeriksaan", at: b.inspectedAt, by: b.inspector, note: "Pemeriksaan contoh (SIMULASI)." });
  const c = newBatch({ id: "SIM-BRS-003", productName: "Beras Mentik Susu (SIMULASI)", variety: "Mentik Susu", producer: "Petani Contoh C", origin: "Contoh: Kab. Magelang", harvestDate: "2026-07-28", registrationDate: "2026-08-15", photo: null, documentName: null }, true);
  c.status = "sesuai";
  c.inspector = "Pemeriksa Contoh";
  c.inspectorNotes = "Data contoh SIMULASI.";
  c.inspectedAt = "2026-08-20T02:00:00.000Z";
  (Object.keys(c.indicators) as IndicatorKey[]).forEach((k) => (c.indicators[k] = { observation: "SIMULASI", result: "sesuai" }));
  c.events.push({ type: "pemeriksaan", at: c.inspectedAt, by: c.inspector, note: "Pemeriksaan contoh (SIMULASI)." });
  c.events.push({ type: "pengesahan", at: "2026-08-21T02:00:00.000Z", by: c.inspector, note: "Hasil disahkan (SIMULASI)." });
  c.chain.push({ dataHash: "0x" + "a1b2c3d4".repeat(8), recordedAt: "2026-08-21T03:00:00.000Z", recorder: "Admin Contoh", status: "SIMULASI", network: "SIMULASI (lokal, bukan jaringan nyata)", blockNumber: null, txHash: null });
  c.events.push({ type: "blockchain", at: "2026-08-21T03:00:00.000Z", by: "Admin Contoh", note: "Hash dicatat di simulasi lokal (SIMULASI)." });
  return [a, b, c];
}

interface State { batches: Batch[]; indicators: KnowledgeIndicator[]; sources: KnowledgeSource[] }
const KEY = "verifikasi-beras-v1";
let state: State | null = null;
const listeners = new Set<() => void>();

function load(): State {
  if (state) return state;
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
    if (raw) return (state = JSON.parse(raw));
  } catch { /* ignore */ }
  return (state = {
    batches: seed(),
    indicators: DEFAULT_INDICATORS,
    sources: [{ id: "sim-1", type: "Wawancara petani", name: "(Contoh) Narasumber belum diisi", date: "", summary: "SIMULASI — ganti dengan catatan wawancara asli.", simulated: true }],
  });
}

export function update(fn: (s: State) => State): string | null {
  state = fn(load());
  let err: string | null = null;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { err = "Penyimpanan browser penuh. Coba gunakan foto berukuran lebih kecil."; }
  listeners.forEach((l) => l());
  return err;
}

export function updateBatch(id: string, fn: (b: Batch) => Batch) {
  return update((s) => ({ ...s, batches: s.batches.map((b) => (b.id === id ? fn(structuredClone(b)) : b)) }));
}

export function resetDemo() {
  if (typeof window !== "undefined") localStorage.removeItem(KEY);
  state = null;
  load();
  listeners.forEach((l) => l());
}

/** Returns null until hydrated on the client, to avoid SSR mismatch. */
export function useStore(): State | null {
  const [s, setS] = useState<State | null>(null);
  useEffect(() => {
    setS(load());
    const l = () => setS({ ...load() });
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return s;
}

/** SHA-256 of public, non-sensitive batch fields. Personal data is excluded. */
export async function hashBatch(b: Batch): Promise<string> {
  const payload = JSON.stringify({
    id: b.id, productName: b.productName, variety: b.variety, origin: b.origin,
    harvestDate: b.harvestDate, status: b.status, indicators: b.indicators, inspectedAt: b.inspectedAt,
  });
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  return "0x" + Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

export const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—";
