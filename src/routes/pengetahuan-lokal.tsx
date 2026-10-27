import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Btn, Card, Field, Loading, Notice, PageHeader, SimBadge } from "@/components/ui-kit";
import { update, useStore, type KnowledgeIndicator, type KnowledgeSource } from "@/lib/store";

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

function Page() {
  const s = useStore();
  const [src, setSrc] = useState<{ type: KnowledgeSource["type"]; name: string; date: string; summary: string }>({ type: TYPES[0], name: "", date: "", summary: "" });
  const [err, setErr] = useState("");
  if (!s) return <Loading />;

  const edit = (key: string, field: keyof KnowledgeIndicator, v: string) =>
    update((st) => ({ ...st, indicators: st.indicators.map((i) => (i.key === key ? { ...i, [field]: v } : i)) }));

  const addSrc = (e: React.FormEvent) => {
    e.preventDefault();
    if (src.name.trim().length < 2 || src.summary.trim().length < 5 || !src.date) return setErr("Lengkapi nama, tanggal, dan ringkasan (min. 5 karakter).");
    setErr("");
    update((st) => ({ ...st, sources: [...st.sources, { ...src, name: src.name.trim().slice(0, 100), summary: src.summary.trim().slice(0, 1000), id: crypto.randomUUID(), simulated: false }] }));
    setSrc({ type: TYPES[0], name: "", date: "", summary: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Pengetahuan Lokal" desc="Indikator verifikasi beras. Isi data referensi dan sumber dari penelitian lapangan Anda — teks dalam kurung adalah tempat isian." />
      <Notice tone="warn">Jangan mengisi hasil wawancara yang tidak benar-benar dilakukan. Hasil observasi per batch dicatat di halaman Hasil Verifikasi.</Notice>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="text-left text-muted-foreground"><tr><th className="py-2">Indikator</th><th>Deskripsi</th><th>Metode pemeriksaan</th><th>Data referensi</th><th>Sumber pengetahuan</th><th>Hasil observasi</th></tr></thead>
          <tbody>
            {s.indicators.map((i) => (
              <tr key={i.key} className="border-t align-top">
                <td className="py-2 pr-2 font-semibold">{i.name}</td>
                {(["description", "method", "reference", "source"] as const).map((f) => (
                  <td key={f} className="p-1"><textarea className="field min-h-20" value={i[f]} onChange={(e) => edit(i.key, f, e.target.value)} /></td>
                ))}
                <td className="p-1 text-xs text-muted-foreground">
                  {s.batches.filter((b) => b.indicators[i.key].result !== "belum").length} batch telah diobservasi
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-xl font-semibold">Catat sumber narasumber</h2>
          <form onSubmit={addSrc} className="space-y-3">
            <Field label="Jenis sumber"><select className="field" value={src.type} onChange={(e) => setSrc({ ...src, type: e.target.value as KnowledgeSource["type"] })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Nama / inisial narasumber"><input className="field" value={src.name} onChange={(e) => setSrc({ ...src, name: e.target.value })} /></Field>
            <Field label="Tanggal"><input type="date" className="field" value={src.date} onChange={(e) => setSrc({ ...src, date: e.target.value })} /></Field>
            <Field label="Ringkasan informasi" error={err}><textarea className="field min-h-24" value={src.summary} onChange={(e) => setSrc({ ...src, summary: e.target.value })} /></Field>
            <Btn type="submit">Simpan sumber</Btn>
          </form>
        </Card>
        <Card>
          <h2 className="mb-3 text-xl font-semibold">Daftar sumber</h2>
          <ul className="space-y-3">
            {s.sources.map((x) => (
              <li key={x.id} className="rounded-md border bg-cream p-3 text-sm">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">{x.type} · {x.name}</span>{x.simulated && <SimBadge />}</div>
                <div className="text-xs text-muted-foreground">{x.date || "Tanggal belum diisi"}</div>
                <p className="mt-1">{x.summary}</p>
                <button className="mt-1 text-xs text-destructive underline" onClick={() => update((st) => ({ ...st, sources: st.sources.filter((y) => y.id !== x.id) }))}>Hapus</button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
