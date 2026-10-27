import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, Loading, Notice, PageHeader, SimBadge, StatusBadge, Btn } from "@/components/ui-kit";
import { resetDemo, useStore } from "@/lib/store";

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

function Dashboard() {
  const s = useStore();
  if (!s) return <Loading />;
  const b = s.batches;
  const stats = [
    { label: "Batch terdaftar", v: b.length },
    { label: "Pemeriksaan selesai", v: b.filter((x) => x.status !== "menunggu").length },
    { label: "Menunggu pemeriksaan", v: b.filter((x) => x.status === "menunggu").length },
    { label: "Catatan blockchain", v: b.reduce((n, x) => n + x.chain.length, 0) },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Verifikasi Produk Beras Lokal" desc="Menggabungkan pengetahuan lokal, analisis AI, dan pencatatan integritas data dengan blockchain.">
        <Btn variant="outline" onClick={() => confirm("Kembalikan ke data contoh awal?") && resetDemo()}>Reset data contoh</Btn>
      </PageHeader>
      <Notice tone="warn">Data bertanda <SimBadge /> adalah contoh demonstrasi, bukan hasil penelitian lapangan. AI dan blockchain nyata belum terhubung pada tahap ini.</Notice>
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
                <tr key={x.id} className="border-t">
                  <td className="py-2 font-mono text-xs">{x.id} {x.simulated && <SimBadge />}</td>
                  <td>{x.productName}</td><td>{x.origin}</td><td><StatusBadge status={x.status} /></td>
                  <td><Link to="/produk/$batchId" params={{ batchId: x.id }} className="text-primary underline">Detail</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
