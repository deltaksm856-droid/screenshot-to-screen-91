// Shared labels and view-model types. Data itself lives in Lovable Cloud (see data.ts).
export type IndicatorKey = "varietas" | "bulir" | "aroma" | "asal" | "campuran";
export type IndicatorResult = "belum" | "sesuai" | "meragukan" | "tidak";
export type BatchStatus = "menunggu" | "sesuai" | "lanjutan" | "tidak_sesuai";
export type Activity = "registrasi" | "pemeriksaan" | "pengesahan" | "blockchain" | "perubahan";

export const INDICATOR_KEYS: IndicatorKey[] = ["varietas", "bulir", "aroma", "asal", "campuran"];

export interface KnowledgeIndicator {
  id: string;
  key: IndicatorKey;
  name: string;
  description: string;
  method: string;
  reference: string;
  source: string;
}

export interface KnowledgeSource {
  id: string;
  type: string;
  name: string;
  date: string | null;
  summary: string;
  simulated: boolean;
}

export interface TimelineEvent {
  type: Activity;
  at: string;
  by: string;
  note: string;
  simulated: boolean;
}

export interface ChainRecord {
  id: string;
  dataHash: string;
  recordedAt: string;
  recorder: string;
  status: string;
  network: string;
  blockNumber: number | null;
  txHash: string | null;
}

export interface LatestVerification {
  inspector: string;
  notes: string;
  evidence: string;
  approved: boolean;
  inspectedAt: string;
  simulated: boolean;
}

export interface Batch {
  uuid: string;
  id: string; // batch code
  productName: string;
  variety: string;
  producer: string;
  origin: string;
  harvestDate: string;
  registrationDate: string;
  photoPath: string | null;
  documentName: string | null;
  simulated: boolean;
  status: BatchStatus;
  indicators: Record<IndicatorKey, { observation: string; result: IndicatorResult }>;
  latest: LatestVerification | null;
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

export const emptyIndicators = (): Batch["indicators"] => ({
  varietas: { observation: "", result: "belum" },
  bulir: { observation: "", result: "belum" },
  aroma: { observation: "", result: "belum" },
  asal: { observation: "", result: "belum" },
  campuran: { observation: "", result: "belum" },
});

/** SHA-256 of public, non-sensitive batch fields. Personal data (producer) is excluded. */
export async function hashBatch(b: Batch): Promise<string> {
  const payload = JSON.stringify({
    id: b.id, productName: b.productName, variety: b.variety, origin: b.origin,
    harvestDate: b.harvestDate, status: b.status,
    indicators: INDICATOR_KEYS.map((k) => [k, b.indicators[k].result, b.indicators[k].observation]),
    inspectedAt: b.latest?.inspectedAt ?? null,
  });
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  return "0x" + Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

export const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—";

/** Legacy browser-only storage key from stage 1. Read-only; never deleted automatically. */
export const LEGACY_KEY = "verifikasi-beras-v1";
