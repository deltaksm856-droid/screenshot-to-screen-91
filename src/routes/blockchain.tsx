import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Btn, Card, Field, Notice, PageHeader, QueryState, SimBadge } from "@/components/ui-kit";
import { errMsg, recordChain, useBatches, useSave } from "@/lib/data";
import { fmtDate, hashBatch } from "@/lib/store";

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
  const q = useBatches();
  const [id, setId] = useState("");
  const [recorder, setRecorder] = useState("");
  const [err, setErr] = useState("");
  const [check, setCheck] = useState<Record<string, boolean>>({});
  const m = useSave(recordChain);

  const record = async () => {
    const b = q.data?.find((x) => x.uuid === id);
    if (!b) return setErr("Pilih batch");
    if (recorder.trim().length < 2 || recorder.trim().length > 100) return setErr("Isi identitas pihak pencatat (2–100 karakter)");
    if (!b.events.some((e) => e.type === "pengesahan")) return setErr("Batch harus disahkan pemeriksa sebelum dicatat.");
    setErr("");
    m.mutate({ batchUuid: b.uuid, dataHash: await hashBatch(b), recorder: recorder.trim() });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Pencatatan Blockchain" desc="Hanya hash dari data publik batch yang dicatat — data pribadi seperti nama petani tidak disertakan." />
      <Notice tone="warn"><SimBadge /> Semua catatan di halaman ini adalah simulasi yang disimpan di database aplikasi. Belum ada transaksi yang dikirim ke blockchain nyata. Integrasi smart contract pada jaringan EVM testnet disiapkan untuk tahap berikutnya.</Notice>
      <Notice>Blockchain hanya membantu membuktikan bahwa data <b>tidak berubah</b> sejak dicatat. Blockchain tidak membuktikan bahwa data awal yang dimasukkan sudah benar.</Notice>
      <QueryState q={q}>
        {(list) => {
          const rows = list.flatMap((b) => b.chain.map((c) => ({ b, c })));
          return (
            <>
              <Card className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                <Field label="Batch (sudah disahkan)"><select className="field" value={id} onChange={(e) => setId(e.target.value)}><option value="">— Pilih —</option>{list.map((b) => <option key={b.uuid} value={b.uuid}>{b.id}</option>)}</select></Field>
                <Field label="Identitas pihak pencatat"><input className="field" value={recorder} onChange={(e) => setRecorder(e.target.value)} placeholder="mis. Admin Koperasi" /></Field>
                <Btn onClick={record} disabled={m.isPending}>{m.isPending ? "Menyimpan…" : "Catat hash (SIMULASI)"}</Btn>
                {err && <p className="text-sm text-destructive md:col-span-3">{err}</p>}
                {m.error && <p className="text-sm text-destructive md:col-span-3">Penyimpanan gagal: {errMsg(m.error)}</p>}
              </Card>
              <Card className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-sm">
                  <thead className="text-left text-muted-foreground"><tr><th className="py-2">ID Batch</th><th>Hash data</th><th>Waktu</th><th>Pencatat</th><th>Status</th><th>Jaringan</th><th>Blok</th><th>Tx hash</th><th>Integritas</th></tr></thead>
                  <tbody>
                    {rows.length === 0 && <tr><td colSpan={9} className="py-4 text-muted-foreground">Belum ada catatan.</td></tr>}
                    {rows.map(({ b, c }) => (
                      <tr key={c.id} className="border-t align-top">
                        <td className="py-2 font-mono text-xs">{b.id}</td>
                        <td className="max-w-[200px] break-all font-mono text-xs">{c.dataHash}</td>
                        <td>{fmtDate(c.recordedAt)}</td><td>{c.recorder}</td><td><SimBadge /></td>
                        <td className="text-xs">{c.network}</td><td>{c.blockNumber ?? "—"}</td><td>{c.txHash ?? "Belum tersedia"}</td>
                        <td>
                          <button className="text-xs text-primary underline" onClick={async () => setCheck({ ...check, [c.id]: (await hashBatch(b)) === c.dataHash })}>Cek ulang</button>
                          {c.id in check && <div className={`text-xs ${check[c.id] ? "text-success" : "text-destructive"}`}>{check[c.id] ? "Cocok dengan data saat ini" : "Data berbeda dari saat dicatat"}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
