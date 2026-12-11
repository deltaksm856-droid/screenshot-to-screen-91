import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, Notice, PageHeader, QueryState, SimBadge, StatusBadge, Btn } from "@/components/ui-kit";
import { TanyaAI } from "@/components/TanyaAI";
import { errMsg, importLegacy, readLegacy, useBatches, useSave } from "@/lib/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — VeriBeras" },
      { name: "description", content: "Ringkasan batch beras lokal, pemeriksaan, dan catatan integritas data." },
      { property: "og:title", content: "Dashboard — VeriBeras" },
      { property: "og:description", content: "Ringkasan verifikasi beras lokal berbasis pengetahuan lokal, AI, dan blockchain." },
    ],
  }),
  component: Dashboard,
});

function LegacyImport() {
  const [count, setCount] = useState(0);
  const [msg, setMsg] = useState("");
  useEffect(() => { const l = readLegacy(); setCount(l.batches.length + l.sources.length); }, []);
  const m = useSave(importLegacy);
  if (!count) return null;
  return (
    <Notice tone="warn">
      Ditemukan {count} data buatan Anda yang masih tersimpan hanya di browser ini (dari tahap sebelumnya). Data tersebut belum ada di database.
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Btn disabled={m.isPending} onClick={() => confirm(`Salin ${count} data ke database? Salinan di browser tetap disimpan.`) &&
          m.mutate(undefined, {
            onSuccess: (r) => setMsg(`${r.ok} data berhasil disalin.${r.failed.length ? " Gagal: " + r.failed.join("; ") : ""}`),
            onError: (e) => setMsg("Gagal menyalin: " + errMsg(e)),
          })}>{m.isPending ? "Menyalin…" : "Salin ke database"}</Btn>
        {msg && <span>{msg}</span>}
      </div>
    </Notice>
  );
}

function Dashboard() {
  const q = useBatches();
  return (
    <div className="space-y-6">
      <PageHeader title="Verifikasi Produk Beras Lokal" desc="Menggabungkan pengetahuan lokal, analisis AI, dan pencatatan integritas data dengan blockchain." />
      <Notice tone="warn">Data bertanda <SimBadge /> adalah contoh demonstrasi, bukan hasil penelitian lapangan. AI terhubung melalui backend server; blockchain nyata belum terhubung pada tahap ini.</Notice>
      <TanyaAI />
      <LegacyImport />
      <QueryState q={q}>
        {(b) => {
          const stats = [
            { label: "Batch terdaftar", v: b.length },
            { label: "Pemeriksaan selesai", v: b.filter((x) => x.status !== "menunggu").length },
            { label: "Menunggu pemeriksaan", v: b.filter((x) => x.status === "menunggu").length },
            { label: "Catatan blockchain (SIMULASI)", v: b.reduce((n, x) => n + x.chain.length, 0) },
          ];
          return (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((x) => (
                  <Card key={x.label}><div className="text-sm text-muted-foreground">{x.label}</div><div className="mt-1 font-display text-4xl font-semibold text-primary">{x.v}</div></Card>
                ))}
              </div>
              <Card>
                <h2 className="mb-3 text-xl font-semibold">Batch terbaru</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted-foreground"><tr><th className="py-2">ID Batch</th><th>Produk</th><th>Asal</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                      {b.map((x) => (
                        <tr key={x.uuid} className="border-t">
                          <td className="py-2 font-mono text-xs">{x.id} {x.simulated && <SimBadge />}</td>
                          <td>{x.productName}</td><td>{x.origin}</td><td><StatusBadge status={x.status} /></td>
                          <td><Link to="/produk/$batchId" params={{ batchId: x.id }} className="text-primary underline">Detail</Link></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
