import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Btn, Card, Field, Loading, Notice, PageHeader } from "@/components/ui-kit";
import { useStore } from "@/lib/store";
import { AI_AVAILABLE, analyzeRiceImage, type AiImageAnalysis } from "@/lib/integrations";

export const Route = createFileRoute("/pemeriksaan-ai")({
  head: () => ({
    meta: [
      { title: "Pemeriksaan AI — VeriBeras" },
      { name: "description", content: "Unggah foto beras untuk analisis karakteristik visual dengan AI." },
      { property: "og:title", content: "Pemeriksaan AI — VeriBeras" },
      { property: "og:description", content: "Analisis visual foto beras (tahap integrasi AI)." },
    ],
  }),
  component: Page,
});

function Page() {
  const s = useStore();
  const [batchId, setBatchId] = useState("");
  const [upload, setUpload] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<AiImageAnalysis | null | "unavailable">(null);
  if (!s) return <Loading />;
  const batch = s.batches.find((b) => b.id === batchId);
  const photo = upload ?? batch?.photo ?? null;

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) return setErr("File harus berupa gambar");
    setErr("");
    const r = new FileReader();
    r.onload = () => { setUpload(r.result as string); setResult(null); };
    r.readAsDataURL(f);
  };

  const run = async () => {
    if (!photo) return setErr("Pilih atau unggah foto terlebih dahulu");
    const r = await analyzeRiceImage(photo);
    setResult(r ?? "unavailable");
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Pemeriksaan AI" desc="Analisis karakteristik visual bulir beras dari foto." />
      <Notice tone="warn"><b>Status: analisis AI belum tersedia.</b> Model analisis gambar belum terintegrasi pada tahap ini, sehingga tidak ada hasil yang ditampilkan.</Notice>
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-4">
          <Field label="Batch (opsional)">
            <select className="field" value={batchId} onChange={(e) => { setBatchId(e.target.value); setUpload(null); setResult(null); }}>
              <option value="">— Pilih batch —</option>
              {s.batches.map((b) => <option key={b.id} value={b.id}>{b.id} · {b.productName}</option>)}
            </select>
          </Field>
          <Field label="Unggah foto beras" error={err}><input type="file" accept="image/*" className="field" onChange={onFile} /></Field>
          <Btn onClick={run}>Periksa dengan AI</Btn>
        </Card>
        <Card>
          {photo ? <img src={photo} alt="Foto beras" className="w-full rounded-md object-cover" /> : <div className="flex h-56 items-center justify-center rounded-md bg-muted text-sm text-muted-foreground">Belum ada foto</div>}
        </Card>
      </div>
      <Card>
        <h2 className="mb-2 text-xl font-semibold">Hasil analisis</h2>
        {result === null && <p className="text-sm text-muted-foreground">Belum ada pemeriksaan dijalankan.</p>}
        {result === "unavailable" && <p className="text-sm">Analisis AI belum tersedia {AI_AVAILABLE ? "" : "(model belum terintegrasi)"}. Lakukan pemeriksaan visual manual di halaman Hasil Verifikasi.</p>}
        {result && result !== "unavailable" && (
          <div className="text-sm">
            <p className="text-muted-foreground">Model: {result.model}</p>
            <h3 className="mt-2 font-semibold">Karakteristik terdeteksi</h3><ul className="list-disc pl-5">{result.detected.map((d) => <li key={d}>{d}</li>)}</ul>
            <h3 className="mt-2 font-semibold">Kemungkinan ketidaksesuaian</h3><ul className="list-disc pl-5">{result.possibleMismatch.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="mt-2 italic">{result.confidenceNote}</p>
          </div>
        )}
      </Card>
    </div>
  );
}
