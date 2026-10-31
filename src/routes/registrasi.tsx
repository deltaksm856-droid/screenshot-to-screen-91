import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Btn, Card, Field, Notice, PageHeader } from "@/components/ui-kit";
import { createBatch, errMsg, useSave } from "@/lib/data";

export const Route = createFileRoute("/registrasi")({
  head: () => ({
    meta: [
      { title: "Registrasi Produk — VeriBeras" },
      { name: "description", content: "Daftarkan batch beras lokal beserta asal, tanggal panen, foto, dan bukti pendukung." },
      { property: "og:title", content: "Registrasi Produk — VeriBeras" },
      { property: "og:description", content: "Formulir registrasi batch beras lokal." },
    ],
  }),
  component: Registrasi,
});

const schema = z.object({
  id: z.string().trim().regex(/^[A-Za-z0-9-]{3,30}$/, "3–30 karakter: huruf, angka, atau tanda hubung"),
  productName: z.string().trim().min(2, "Wajib diisi").max(100, "Maksimal 100 karakter"),
  variety: z.string().trim().min(2, "Wajib diisi").max(60, "Maksimal 60 karakter"),
  producer: z.string().trim().min(2, "Wajib diisi").max(100, "Maksimal 100 karakter"),
  origin: z.string().trim().min(2, "Wajib diisi").max(150, "Maksimal 150 karakter"),
  harvestDate: z.string().min(1, "Wajib diisi"),
  registrationDate: z.string().min(1, "Wajib diisi"),
}).refine((d) => d.harvestDate <= d.registrationDate, { path: ["registrationDate"], message: "Tanggal registrasi tidak boleh sebelum tanggal panen" });

function Registrasi() {
  const nav = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({ id: "", productName: "", variety: "", producer: "", origin: "", harvestDate: "", registrationDate: today });
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [doc, setDoc] = useState<string | null>(null);
  const [err, setErr] = useState<Partial<Record<string, string>>>({});
  const m = useSave(createBatch);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return setErr({ ...err, photo: "File harus berupa gambar" });
    if (file.size > 2_000_000) return setErr({ ...err, photo: "Ukuran foto maksimal 2 MB" });
    setErr({ ...err, photo: "" });
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(f);
    const errs: Partial<Record<string, string>> = {};
    if (!r.success) r.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
    if (!photo) errs.photo = "Foto beras wajib diunggah";
    setErr(errs);
    if (Object.keys(errs).length || !r.success) return;
    m.mutate({ ...r.data, photo, documentName: doc }, {
      onSuccess: () => nav({ to: "/produk/$batchId", params: { batchId: r.data.id } }),
    });
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Registrasi Produk" desc="Daftarkan batch beras yang akan diverifikasi." />
      <Card>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="ID batch produk" error={err.id}><input className="field" value={f.id} onChange={set("id")} placeholder="BRS-2026-001" /></Field>
          <Field label="Nama produk" error={err.productName}><input className="field" value={f.productName} onChange={set("productName")} /></Field>
          <Field label="Varietas beras yang diklaim" error={err.variety}><input className="field" value={f.variety} onChange={set("variety")} placeholder="mis. Pandan Wangi" /></Field>
          <Field label="Nama produsen / petani" error={err.producer}><input className="field" value={f.producer} onChange={set("producer")} /></Field>
          <div className="sm:col-span-2"><Field label="Asal sawah / wilayah produksi" error={err.origin}><input className="field" value={f.origin} onChange={set("origin")} /></Field></div>
          <Field label="Tanggal panen" error={err.harvestDate}><input type="date" className="field" value={f.harvestDate} onChange={set("harvestDate")} /></Field>
          <Field label="Tanggal registrasi" error={err.registrationDate}><input type="date" className="field" value={f.registrationDate} onChange={set("registrationDate")} /></Field>
          <Field label="Foto beras (maks. 2 MB)" error={err.photo}><input type="file" accept="image/*" className="field" onChange={onPhoto} /></Field>
          <Field label="Dokumen / bukti asal produk"><input type="file" accept=".pdf,image/*,.doc,.docx" className="field" onChange={(e) => setDoc(e.target.files?.[0]?.name.slice(0, 255) ?? null)} /></Field>
          {preview && <img src={preview} alt="Pratinjau foto beras" className="h-40 rounded-md object-cover sm:col-span-2" />}
          <div className="sm:col-span-2"><Notice>Data disimpan di database aplikasi. Untuk dokumen pendukung, baru nama file yang dicatat. Nama produsen tidak ditampilkan di halaman publik.</Notice></div>
          {m.error && <div className="sm:col-span-2"><Notice tone="warn">Penyimpanan gagal: {errMsg(m.error)}</Notice></div>}
          <div className="sm:col-span-2"><Btn type="submit" disabled={m.isPending}>{m.isPending ? "Menyimpan…" : "Daftarkan batch"}</Btn></div>
        </form>
      </Card>
    </div>
  );
}
