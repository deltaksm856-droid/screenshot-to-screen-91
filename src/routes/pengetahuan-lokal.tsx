import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Btn, Card, Field, Notice, PageHeader, QueryState, SimBadge } from "@/components/ui-kit";
import { addSource, deleteSource, errMsg, updateKnowledge, useBatches, useKnowledge, useSave, useSources } from "@/lib/data";

export const Route = createFileRoute("/pengetahuan-lokal")({
  head: () => ({
    meta: [
      { title: "Pengetahuan Lokal — VeriBeras" },
      { name: "description", content: "Indikator verifikasi beras berbasis pengetahuan petani, produsen, dan penggilingan." },
      { property: "og:title", content: "Pengetahuan Lokal — VeriBeras" },
      { property: "og:description", content: "Tabel indikator verifikasi dan catatan sumber narasumber." },
    ],
  }),
  component: Page,
});

const TYPES = ["Wawancara petani", "Produsen", "Penggilingan", "Narasumber lain", "Literatur"] as const;
const FIELDS = ["description", "method", "reference", "source"] as const;

function Page() {
  const kq = useKnowledge();
  const sq = useSources();
  const bq = useBatches();
  const [src, setSrc] = useState<{ type: string; name: string; date: string; summary: string }>({ type: TYPES[0], name: "", date: "", summary: "" });
  const [err, setErr] = useState("");
  const upd = useSave(updateKnowledge);
  const add = useSave(addSource);
  const del = useSave(deleteSource);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = src.name.trim(), summary = src.summary.trim();
    if (name.length < 2 || name.length > 100 || summary.length < 5 || summary.length > 1000 || !src.date)
      return setErr("Lengkapi nama (2–100 karakter), tanggal, dan ringkasan (5–1000 karakter).");
    setErr("");
    add.mutate({ ...src, name, summary }, { onSuccess: () => setSrc({ type: TYPES[0], name: "", date: "", summary: "" }) });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Pengetahuan Lokal" desc="Indikator verifikasi beras. Isi data referensi dan sumber dari penelitian lapangan Anda — teks dalam kurung adalah tempat isian. Perubahan disimpan saat kolom ditinggalkan." />
      <Notice tone="warn">Jangan mengisi hasil wawancara yang tidak benar-benar dilakukan. Hasil observasi per batch dicatat di halaman Hasil Verifikasi.</Notice>
      {upd.error && <Notice tone="warn">Penyimpanan gagal: {errMsg(upd.error)}</Notice>}
      <QueryState q={kq}>
        {(inds) => (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="text-left text-muted-foreground"><tr><th className="py-2">Indikator</th><th>Deskripsi</th><th>Metode pemeriksaan</th><th>Data referensi</th><th>Sumber pengetahuan</th><th>Hasil observasi</th></tr></thead>
              <tbody>
                {inds.map((i) => (
                  <tr key={i.id} className="border-t align-top">
                    <td className="py-2 pr-2 font-semibold">{i.name}</td>
                    {FIELDS.map((f) => (
                      <td key={f} className="p-1">
                        <textarea className="field min-h-20" defaultValue={i[f]} maxLength={2000}
                          onBlur={(e) => e.target.value !== i[f] && upd.mutate({ id: i.id, field: f, value: e.target.value })} />
                      </td>
                    ))}
                    <td className="p-1 text-xs text-muted-foreground">
                      {(bq.data ?? []).filter((b) => b.indicators[i.key].result !== "belum").length} batch telah diobservasi
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </QueryState>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-xl font-semibold">Catat sumber narasumber</h2>
          <form onSubmit={submit} className="space-y-3" noValidate>
            <Field label="Jenis sumber"><select className="field" value={src.type} onChange={(e) => setSrc({ ...src, type: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Nama / inisial narasumber"><input className="field" value={src.name} onChange={(e) => setSrc({ ...src, name: e.target.value })} /></Field>
            <Field label="Tanggal"><input type="date" className="field" value={src.date} onChange={(e) => setSrc({ ...src, date: e.target.value })} /></Field>
            <Field label="Ringkasan informasi" error={err}><textarea className="field min-h-24" value={src.summary} onChange={(e) => setSrc({ ...src, summary: e.target.value })} /></Field>
            {add.error && <Notice tone="warn">Penyimpanan gagal: {errMsg(add.error)}</Notice>}
            <Btn type="submit" disabled={add.isPending}>{add.isPending ? "Menyimpan…" : "Simpan sumber"}</Btn>
          </form>
        </Card>
        <Card>
          <h2 className="mb-3 text-xl font-semibold">Daftar sumber</h2>
          {del.error && <Notice tone="warn">Gagal menghapus: {errMsg(del.error)}</Notice>}
          <QueryState q={sq}>
            {(list) => (
              <ul className="space-y-3">
                {list.map((x) => (
                  <li key={x.id} className="rounded-md border bg-cream p-3 text-sm">
                    <div className="flex items-center justify-between gap-2"><span className="font-semibold">{x.type} · {x.name}</span>{x.simulated && <SimBadge />}</div>
                    <div className="text-xs text-muted-foreground">{x.date || "Tanggal belum diisi"}</div>
                    <p className="mt-1">{x.summary}</p>
                    {!x.simulated && <button className="mt-1 text-xs text-destructive underline" onClick={() => confirm("Hapus sumber ini?") && del.mutate(x.id)}>Hapus</button>}
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </Card>
      </div>
    </div>
  );
}
