import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Btn, Card, Field, Loading, Notice, PageHeader, ResultBadge, SimBadge, StatusBadge } from "@/components/ui-kit";
import { fmtDate, RESULT_LABEL, STATUS_LABEL, updateBatch, useStore, type Batch, type BatchStatus, type IndicatorKey, type IndicatorResult } from "@/lib/store";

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

function Page() {
  const s = useStore();
  const [id, setId] = useState("");
  const [draft, setDraft] = useState<Batch | null>(null);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  useEffect(() => {
    if (s && !id && s.batches[0]) setId(s.batches[0].id);
  }, [s, id]);
  useEffect(() => {
    const b = s?.batches.find((x) => x.id === id);
    setDraft(b ? structuredClone(b) : null);
    setErr(""); setOk("");
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return <Loading />;

  const save = (approve: boolean) => {
    if (!draft) return;
    if (draft.inspector.trim().length < 2) return setErr("Nama pemeriksa wajib diisi");
    const results = Object.values(draft.indicators).map((i) => i.result);
    const checked = results.filter((r) => r !== "belum").length;
    if (draft.status !== "menunggu" && checked < 5) return setErr("Status akhir hanya bisa ditetapkan setelah kelima indikator diperiksa (tidak boleh berdasarkan satu indikator saja).");
    if (draft.status === "sesuai" && results.some((r) => r !== "sesuai")) return setErr("Status 'Sesuai' memerlukan semua indikator bernilai sesuai.");
    if (approve && draft.status === "menunggu") return setErr("Pilih status akhir sebelum mengesahkan.");
    setErr("");
    const now = new Date().toISOString();
    updateBatch(draft.id, (b) => {
      const next: Batch = { ...draft, events: b.events, chain: b.chain, inspectedAt: now };
      next.events = [...b.events, { type: "pemeriksaan", at: now, by: draft.inspector, note: `Pemeriksaan: ${STATUS_LABEL[draft.status]}` }];
      if (approve) next.events.push({ type: "pengesahan", at: now, by: draft.inspector, note: "Hasil pemeriksaan disahkan oleh pemeriksa." });
      return next;
    });
    setOk(approve ? "Hasil disimpan dan disahkan." : "Hasil pemeriksaan disimpan.");
  };

  const setInd = (k: IndicatorKey, patch: Partial<{ observation: string; result: IndicatorResult }>) =>
    draft && setDraft({ ...draft, indicators: { ...draft.indicators, [k]: { ...draft.indicators[k], ...patch } } });

  return (
    <div className="space-y-6">
      <PageHeader title="Hasil Verifikasi" desc="Hasil harus ditinjau oleh pemeriksa yang kompeten. Satu indikator atau satu foto tidak cukup untuk menyimpulkan produk palsu." />
      <Card><Field label="Pilih batch"><select className="field max-w-md" value={id} onChange={(e) => setId(e.target.value)}>{s.batches.map((b) => <option key={b.id} value={b.id}>{b.id} · {b.productName}</option>)}</select></Field></Card>
      {draft && (
        <>
          <Card className="grid gap-4 md:grid-cols-[160px_1fr]">
            {draft.photo ? <img src={draft.photo} alt="Foto beras" className="h-36 w-full rounded-md object-cover" /> : <div className="flex h-36 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">Tanpa foto</div>}
            <div className="grid gap-1 text-sm sm:grid-cols-2">
              <div><b>ID:</b> {draft.id} {draft.simulated && <SimBadge />}</div>
              <div><b>Varietas diklaim:</b> {draft.variety}</div>
              <div><b>Produsen:</b> {draft.producer}</div>
              <div><b>Asal:</b> {draft.origin}</div>
              <div><b>Panen:</b> {draft.harvestDate}</div>
              <div><b>Bukti pendukung:</b> {draft.documentName ?? "Belum ada"}</div>
              <div><b>Waktu pemeriksaan:</b> {fmtDate(draft.inspectedAt)}</div>
              <div><b>Status:</b> <StatusBadge status={draft.status} /></div>
            </div>
          </Card>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="text-left text-muted-foreground"><tr><th className="py-2">Indikator</th><th>Hasil observasi</th><th>Hasil pemeriksaan</th></tr></thead>
              <tbody>
                {s.indicators.map((i) => (
                  <tr key={i.key} className="border-t align-top">
                    <td className="py-2 pr-3 font-semibold">{i.name}<div className="text-xs font-normal text-muted-foreground">{i.method}</div></td>
                    <td className="p-1"><textarea className="field min-h-16" value={draft.indicators[i.key].observation} onChange={(e) => setInd(i.key, { observation: e.target.value })} /></td>
                    <td className="p-1">
                      <select className="field" value={draft.indicators[i.key].result} onChange={(e) => setInd(i.key, { result: e.target.value as IndicatorResult })}>
                        {Object.entries(RESULT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                      <div className="mt-1"><ResultBadge r={draft.indicators[i.key].result} /></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card className="grid gap-4 md:grid-cols-2">
            <Field label="Nama pemeriksa"><input className="field" value={draft.inspector} onChange={(e) => setDraft({ ...draft, inspector: e.target.value })} /></Field>
            <Field label="Status verifikasi">
              <select className="field" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as BatchStatus })}>
                {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <div className="md:col-span-2"><Field label="Catatan pemeriksa"><textarea className="field min-h-24" value={draft.inspectorNotes} onChange={(e) => setDraft({ ...draft, inspectorNotes: e.target.value })} /></Field></div>
            {err && <div className="md:col-span-2"><Notice tone="warn">{err}</Notice></div>}
            {ok && <div className="md:col-span-2"><Notice>{ok}</Notice></div>}
            <div className="flex flex-wrap gap-2 md:col-span-2"><Btn onClick={() => save(false)}>Simpan pemeriksaan</Btn><Btn variant="outline" onClick={() => save(true)}>Simpan &amp; sahkan</Btn></div>
          </Card>
        </>
      )}
    </div>
  );
}
