import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Btn, Card, Field, Notice, PageHeader, QueryState, ResultBadge, SimBadge, StatusBadge } from "@/components/ui-kit";
import { errMsg, saveVerification, useBatches, useKnowledge, usePhotoUrl, useSave } from "@/lib/data";
import { fmtDate, RESULT_LABEL, STATUS_LABEL, type Batch, type BatchStatus, type IndicatorKey, type IndicatorResult } from "@/lib/store";

export const Route = createFileRoute("/verifikasi")({
  head: () => ({
    meta: [
      { title: "Hasil Verifikasi — VeriBeras" },
      { name: "description", content: "Catat hasil pemeriksaan lima indikator dan status verifikasi batch beras." },
      { property: "og:title", content: "Hasil Verifikasi — VeriBeras" },
      { property: "og:description", content: "Pemeriksaan indikator dan status verifikasi batch beras." },
    ],
  }),
  component: Page,
});

interface Draft { status: BatchStatus; inspector: string; notes: string; evidence: string; indicators: Batch["indicators"] }

function Page() {
  const bq = useBatches();
  const kq = useKnowledge();
  const [id, setId] = useState("");
  const [d, setD] = useState<Draft | null>(null);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const m = useSave(saveVerification);
  const batch = bq.data?.find((x) => x.uuid === id);
  const photo = usePhotoUrl(batch?.photoPath ?? null);

  useEffect(() => { if (!id && bq.data?.[0]) setId(bq.data[0].uuid); }, [bq.data, id]);
  useEffect(() => {
    if (!batch) return setD(null);
    setD({ status: batch.status, inspector: batch.latest?.inspector ?? "", notes: batch.latest?.notes ?? "", evidence: batch.latest?.evidence ?? batch.documentName ?? "", indicators: structuredClone(batch.indicators) });
    setErr(""); setOk("");
  }, [id, batch?.latest?.inspectedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (approve: boolean) => {
    if (!d || !batch || !kq.data) return;
    setOk("");
    if (d.inspector.trim().length < 2) return setErr("Nama pemeriksa wajib diisi");
    const results = Object.values(d.indicators).map((i) => i.result);
    if (d.status !== "menunggu" && results.some((r) => r === "belum")) return setErr("Status akhir hanya bisa ditetapkan setelah kelima indikator diperiksa (tidak boleh berdasarkan satu indikator saja).");
    if (d.status === "sesuai" && results.some((r) => r !== "sesuai")) return setErr("Status 'Sesuai' memerlukan semua indikator bernilai sesuai.");
    if (approve && d.status === "menunggu") return setErr("Pilih status akhir sebelum mengesahkan.");
    setErr("");
    m.mutate({
      batchUuid: batch.uuid, status: d.status, inspector: d.inspector.trim(), notes: d.notes.slice(0, 2000), evidence: d.evidence.slice(0, 1000), approve,
      results: kq.data.map((k) => ({ knowledge_id: k.id, observation: d.indicators[k.key].observation, result: d.indicators[k.key].result })),
    }, { onSuccess: () => setOk(approve ? "Hasil disimpan ke database dan disahkan." : "Hasil pemeriksaan disimpan ke database.") });
  };

  const setInd = (k: IndicatorKey, patch: Partial<{ observation: string; result: IndicatorResult }>) =>
    d && setD({ ...d, indicators: { ...d.indicators, [k]: { ...d.indicators[k], ...patch } } });

  return (
    <div className="space-y-6">
      <PageHeader title="Hasil Verifikasi" desc="Hasil harus ditinjau oleh pemeriksa yang kompeten. Satu indikator atau satu foto tidak cukup untuk menyimpulkan produk palsu." />
      <QueryState q={bq}>
        {(list) => (
          <Card><Field label="Pilih batch"><select className="field max-w-md" value={id} onChange={(e) => setId(e.target.value)}>{list.map((b) => <option key={b.uuid} value={b.uuid}>{b.id} · {b.productName}</option>)}</select></Field></Card>
        )}
      </QueryState>
      {batch && d && kq.data && (
        <>
          <Card className="grid gap-4 md:grid-cols-[160px_1fr]">
            {photo ? <img src={photo} alt="Foto beras" className="h-36 w-full rounded-md object-cover" /> : <div className="flex h-36 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">Tanpa foto</div>}
            <div className="grid gap-1 text-sm sm:grid-cols-2">
              <div><b>ID:</b> {batch.id} {batch.simulated && <SimBadge />}</div>
              <div><b>Varietas diklaim:</b> {batch.variety}</div>
              <div><b>Produsen:</b> {batch.producer}</div>
              <div><b>Asal:</b> {batch.origin}</div>
              <div><b>Panen:</b> {batch.harvestDate}</div>
              <div><b>Dokumen pendukung:</b> {batch.documentName ?? "Belum ada"}</div>
              <div><b>Waktu pemeriksaan terakhir:</b> {fmtDate(batch.latest?.inspectedAt ?? null)}</div>
              <div><b>Status:</b> <StatusBadge status={batch.status} /></div>
            </div>
          </Card>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="text-left text-muted-foreground"><tr><th className="py-2">Indikator</th><th>Hasil observasi</th><th>Hasil pemeriksaan</th></tr></thead>
              <tbody>
                {kq.data.map((i) => (
                  <tr key={i.id} className="border-t align-top">
                    <td className="py-2 pr-3 font-semibold">{i.name}<div className="text-xs font-normal text-muted-foreground">{i.method}</div></td>
                    <td className="p-1"><textarea className="field min-h-16" maxLength={1000} value={d.indicators[i.key].observation} onChange={(e) => setInd(i.key, { observation: e.target.value })} /></td>
                    <td className="p-1">
                      <select className="field" value={d.indicators[i.key].result} onChange={(e) => setInd(i.key, { result: e.target.value as IndicatorResult })}>
                        {Object.entries(RESULT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                      <div className="mt-1"><ResultBadge r={d.indicators[i.key].result} /></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card className="grid gap-4 md:grid-cols-2">
            <Field label="Nama pemeriksa"><input className="field" maxLength={100} value={d.inspector} onChange={(e) => setD({ ...d, inspector: e.target.value })} /></Field>
            <Field label="Status verifikasi">
              <select className="field" value={d.status} onChange={(e) => setD({ ...d, status: e.target.value as BatchStatus })}>
                {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <div className="md:col-span-2"><Field label="Bukti pendukung yang diperiksa"><input className="field" maxLength={1000} value={d.evidence} onChange={(e) => setD({ ...d, evidence: e.target.value })} /></Field></div>
            <div className="md:col-span-2"><Field label="Catatan pemeriksa"><textarea className="field min-h-24" maxLength={2000} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} /></Field></div>
            {err && <div className="md:col-span-2"><Notice tone="warn">{err}</Notice></div>}
            {m.error && <div className="md:col-span-2"><Notice tone="warn">Penyimpanan gagal: {errMsg(m.error)}</Notice></div>}
            {ok && <div className="md:col-span-2"><Notice>{ok}</Notice></div>}
            <div className="flex flex-wrap gap-2 md:col-span-2">
              <Btn disabled={m.isPending} onClick={() => save(false)}>Simpan pemeriksaan</Btn>
              <Btn disabled={m.isPending} variant="outline" onClick={() => save(true)}>Simpan &amp; sahkan</Btn>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
