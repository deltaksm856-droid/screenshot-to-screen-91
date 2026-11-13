import { useEffect, useState } from "react";
import { queryOptions, useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  emptyIndicators, LEGACY_KEY, type Batch, type BatchStatus, type IndicatorKey, type IndicatorResult,
  type KnowledgeIndicator, type KnowledgeSource,
} from "./store";

/** Turn database errors into readable Indonesian messages. */
export function errMsg(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  if (/duplicate key.*batch_code/i.test(m)) return "ID batch sudah terdaftar.";
  if (/row-level security|permission denied/i.test(m)) return "Anda tidak memiliki izin untuk menyimpan data ini. Pastikan sudah login.";
  if (/check constraint/i.test(m)) return "Data tidak memenuhi aturan validasi.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "Koneksi ke database gagal. Periksa internet Anda lalu coba lagi.";
  return m || "Terjadi kesalahan yang tidak diketahui.";
}

// ---------- Batches (single source for dashboard, detail, verification, chain, history) ----------
async function fetchBatches(): Promise<Batch[]> {
  const { data, error } = await supabase
    .from("batches")
    .select("*, verifications(*, verification_results(observation, result, local_knowledge(indicator_key))), audit_logs(*), chain_records(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((r) => {
    const latest = [...r.verifications].sort((a, b) => b.inspected_at.localeCompare(a.inspected_at))[0];
    const indicators = emptyIndicators();
    latest?.verification_results.forEach((vr) => {
      const k = vr.local_knowledge?.indicator_key as IndicatorKey | undefined;
      if (k && k in indicators) indicators[k] = { observation: vr.observation, result: vr.result as IndicatorResult };
    });
    return {
      uuid: r.id, id: r.batch_code, productName: r.product_name, variety: r.variety, producer: r.producer,
      origin: r.origin, harvestDate: r.harvest_date, registrationDate: r.registration_date,
      photoPath: r.photo_url, documentName: r.document_name, simulated: r.is_simulated, status: r.status as BatchStatus,
      indicators,
      latest: latest ? { inspector: latest.inspector, notes: latest.notes, evidence: latest.evidence, approved: latest.approved, inspectedAt: latest.inspected_at, simulated: latest.is_simulated } : null,
      events: r.audit_logs.map((a) => ({ type: a.activity, at: a.created_at, by: a.actor_name, note: a.summary, simulated: a.is_simulated })),
      chain: r.chain_records.map((c) => ({ id: c.id, dataHash: c.data_hash, recordedAt: c.recorded_at, recorder: c.recorder, status: c.status, network: c.network, blockNumber: c.block_number, txHash: c.tx_hash })),
    } satisfies Batch;
  });
}
export const batchesQuery = queryOptions({ queryKey: ["batches"], queryFn: fetchBatches });

async function fetchKnowledge(): Promise<KnowledgeIndicator[]> {
  const { data, error } = await supabase.from("local_knowledge").select("*").order("sort_order");
  if (error) throw error;
  return data.map((k) => ({ id: k.id, key: k.indicator_key as IndicatorKey, name: k.name, description: k.description, method: k.method, reference: k.reference, source: k.source }));
}
export const knowledgeQuery = queryOptions({ queryKey: ["knowledge"], queryFn: fetchKnowledge });

async function fetchSources(): Promise<KnowledgeSource[]> {
  const { data, error } = await supabase.from("sources").select("*").order("created_at");
  if (error) throw error;
  return data.map((s) => ({ id: s.id, type: s.source_type, name: s.name, date: s.source_date, summary: s.summary, simulated: s.is_simulated }));
}
export const sourcesQuery = queryOptions({ queryKey: ["sources"], queryFn: fetchSources });

export const useBatches = () => useQuery(batchesQuery);
export const useKnowledge = () => useQuery(knowledgeQuery);
export const useSources = () => useQuery(sourcesQuery);

/** Any write invalidates every view so dashboard, detail, and history stay consistent. */
export function useSave<TVars, TData>(fn: (v: TVars) => Promise<TData>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSettled: () => qc.invalidateQueries() });
}

async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Anda harus login terlebih dahulu.");
  return data.user.id;
}

// ---------- Mutations ----------
export interface NewBatch {
  id: string; productName: string; variety: string; producer: string; origin: string;
  harvestDate: string; registrationDate: string; photo: File | null; documentName: string | null;
}
export async function createBatch(b: NewBatch) {
  const user = await uid();
  let photoPath: string | null = null;
  if (b.photo) {
    const ext = (b.photo.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    photoPath = `${user}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("batch-photos").upload(photoPath, b.photo, { contentType: b.photo.type });
    if (up.error) throw new Error("Foto gagal diunggah: " + up.error.message);
  }
  const { error } = await supabase.from("batches").insert({
    batch_code: b.id, product_name: b.productName, variety: b.variety, producer: b.producer, origin: b.origin,
    harvest_date: b.harvestDate, registration_date: b.registrationDate, photo_url: photoPath, document_name: b.documentName,
    created_by: user,
  });
  if (error) {
    if (photoPath) await supabase.storage.from("batch-photos").remove([photoPath]);
    throw error;
  }
}

export async function updateKnowledge(v: { id: string; field: "description" | "method" | "reference" | "source"; value: string }) {
  const value = v.value.slice(0, 2000);
  const updated_at = new Date().toISOString();
  const update = v.field === "description" ? { description: value, updated_at }
    : v.field === "method" ? { method: value, updated_at }
    : v.field === "reference" ? { reference: value, updated_at }
    : { source: value, updated_at };
  const { error } = await supabase.from("local_knowledge").update(update).eq("id", v.id);
  if (error) throw error;
}

export async function addSource(v: { type: string; name: string; date: string; summary: string }) {
  const user = await uid();
  const { error } = await supabase.from("sources").insert({ source_type: v.type, name: v.name, source_date: v.date || null, summary: v.summary, created_by: user });
  if (error) throw error;
}
export async function deleteSource(id: string) {
  const { error } = await supabase.from("sources").delete().eq("id", id);
  if (error) throw error;
}

export async function saveVerification(v: {
  batchUuid: string; status: BatchStatus; inspector: string; notes: string; evidence: string; approve: boolean;
  results: { knowledge_id: string; observation: string; result: IndicatorResult }[];
}) {
  const { error } = await supabase.rpc("save_verification", {
    _batch_id: v.batchUuid, _status: v.status, _inspector: v.inspector, _notes: v.notes, _evidence: v.evidence,
    _approve: v.approve, _results: v.results,
  });
  if (error) throw error;
}

export async function recordChain(v: { batchUuid: string; dataHash: string; recorder: string }) {
  const user = await uid();
  const { error } = await supabase.from("chain_records").insert({ batch_id: v.batchUuid, data_hash: v.dataHash, recorder: v.recorder, created_by: user });
  if (error) throw error;
}

// ---------- Photos (private bucket, signed URLs) ----------
export function usePhotoUrl(path: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return setUrl(null);
    let alive = true;
    supabase.storage.from("batch-photos").createSignedUrl(path, 3600).then(({ data }) => alive && setUrl(data?.signedUrl ?? null));
    return () => { alive = false; };
  }, [path]);
  return url;
}

// ---------- Legacy browser data (stage 1) ----------
interface LegacyBatch { id: string; productName: string; variety: string; producer: string; origin: string; harvestDate: string; registrationDate: string; photo: string | null; documentName: string | null; simulated: boolean }
interface LegacySource { type: string; name: string; date: string; summary: string; simulated: boolean }

export function readLegacy(): { batches: LegacyBatch[]; sources: LegacySource[] } {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return { batches: [], sources: [] };
    const s = JSON.parse(raw) as { batches?: LegacyBatch[]; sources?: LegacySource[] };
    return { batches: (s.batches ?? []).filter((b) => !b.simulated), sources: (s.sources ?? []).filter((x) => !x.simulated) };
  } catch {
    return { batches: [], sources: [] };
  }
}

/** Copies non-simulated stage-1 browser data into the database. Browser copy is kept. */
export async function importLegacy(): Promise<{ ok: number; failed: string[] }> {
  const { batches, sources } = readLegacy();
  let ok = 0;
  const failed: string[] = [];
  for (const b of batches) {
    try {
      let photo: File | null = null;
      if (b.photo) {
        const blob = await (await fetch(b.photo)).blob();
        photo = new File([blob], "foto.jpg", { type: blob.type || "image/jpeg" });
      }
      await createBatch({ ...b, photo });
      ok++;
    } catch (e) { failed.push(`${b.id}: ${errMsg(e)}`); }
  }
  for (const s of sources) {
    try { await addSource(s); ok++; } catch (e) { failed.push(`${s.name}: ${errMsg(e)}`); }
  }
  return { ok, failed };
}
