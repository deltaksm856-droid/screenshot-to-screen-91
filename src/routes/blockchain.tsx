import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Btn, Card, Field, Loading, Notice, PageHeader, SimBadge } from "@/components/ui-kit";
import { fmtDate, hashBatch, updateBatch, useStore } from "@/lib/store";

export const Route = createFileRoute("/blockchain")({
  head: () => ({
    meta: [
      { title: "Pencatatan Blockchain — VeriBeras" },
      { name: "description", content: "Pencatatan hash integritas data batch beras (tahap simulasi)." },
      { property: "og:title", content: "Pencatatan Blockchain — VeriBeras" },
      { property: "og:description", content: "Hash data batch beras untuk pemeriksaan integritas." },
    ],
  }),
  component: Page,
});

function Page() {
  const s = useStore();
  const [id, setId] = useState("");
  const [recorder, setRecorder] = useState("");
  const [err, setErr] = useState("");
  const [check, setCheck] = useState<Record<string, boolean>>({});
  if (!s) return <Loading />;
  const rows = s.batches.flatMap((b) => b.chain.map((c, i) => ({ b, c, i })));

  const record = async () => {
    const b = s.batches.find((x) => x.id === id);
    if (!b) return setErr("Pilih batch");
    if (recorder.trim().length < 2) return setErr("Isi identitas pihak pencatat");
    if (!b.events.some((e) => e.type === "pengesahan")) return setErr("Batch harus disahkan pemeriksa sebelum dicatat.");
    setErr("");
    const dataHash = await hashBatch(b);
    const at = new Date().toISOString();
    updateBatch(b.id, (x) => ({
      ...x,
      chain: [...x.chain, { dataHash, recordedAt: at, recorder: recorder.trim(), status: "SIMULASI", network: "SIMULASI (lokal, bukan jaringan nyata)", blockNumber: null, txHash: null }],
      events: [...x.events, { type: "blockchain", at, by: recorder.trim(), note: "Hash dicatat di simulasi lokal (SIMULASI)." }],
    }));
  };

  const verify = async (key: string, batchId: string, h: string) => {
    const b = s.batches.find((x) => x.id === batchId)!;
    setCheck({ ...check, [key]: (await hashBatch(b)) === h });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Pencatatan Blockchain" desc="Hanya hash dari data publik batch yang dicatat — data pribadi seperti nama petani tidak disertakan." />
      <Notice tone="warn"><SimBadge /> Semua catatan di halaman ini adalah simulasi lokal. Belum ada transaksi yang dikirim ke blockchain nyata. Integrasi smart contract pada jaringan EVM testnet disiapkan untuk tahap berikutnya.</Notice>
      <Notice>Blockchain hanya membantu membuktikan bahwa data <b>tidak berubah</b> sejak dicatat. Blockchain tidak membuktikan bahwa data awal yang dimasukkan sudah benar.</Notice>
      <Card className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <Field label="Batch (sudah disahkan)"><select className="field" value={id} onChange={(e) => setId(e.target.value)}><option value="">— Pilih —</option>{s.batches.map((b) => <option key={b.id} value={b.id}>{b.id}</option>)}</select></Field>
        <Field label="Identitas pihak pencatat"><input className="field" value={recorder} onChange={(e) => setRecorder(e.target.value)} placeholder="mis. Admin Koperasi" /></Field>
        <Btn onClick={record}>Catat hash (SIMULASI)</Btn>
        {err && <p className="text-sm text-destructive md:col-span-3">{err}</p>}
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="text-left text-muted-foreground"><tr><th className="py-2">ID Batch</th><th>Hash data</th><th>Waktu</th><th>Pencatat</th><th>Status</th><th>Jaringan</th><th>Blok</th><th>Tx hash</th><th>Integritas</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className="py-4 text-muted-foreground">Belum ada catatan.</td></tr>}
            {rows.map(({ b, c, i }) => {
              const k = b.id + i;
              return (
                <tr key={k} className="border-t align-top">
                  <td className="py-2 font-mono text-xs">{b.id}</td>
                  <td className="max-w-[200px] break-all font-mono text-xs">{c.dataHash}</td>
                  <td>{fmtDate(c.recordedAt)}</td><td>{c.recorder}</td><td><SimBadge /></td>
                  <td className="text-xs">{c.network}</td><td>{c.blockNumber ?? "—"}</td><td>{c.txHash ?? "Belum tersedia"}</td>
                  <td>
                    <button className="text-xs text-primary underline" onClick={() => verify(k, b.id, c.dataHash)}>Cek ulang</button>
                    {k in check && <div className={`text-xs ${check[k] ? "text-success" : "text-destructive"}`}>{check[k] ? "Cocok dengan data saat ini" : "Data telah berubah sejak dicatat"}</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
