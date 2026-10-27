import { createFileRoute } from "@tanstack/react-router";
import { Card, Loading, Notice, PageHeader, StatusBadge } from "@/components/ui-kit";
import { Timeline } from "@/components/Timeline";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/riwayat")({
  head: () => ({
    meta: [
      { title: "Riwayat Verifikasi — VeriBeras" },
      { name: "description", content: "Urutan waktu registrasi, pemeriksaan, pengesahan, dan pencatatan blockchain." },
      { property: "og:title", content: "Riwayat Verifikasi — VeriBeras" },
      { property: "og:description", content: "Riwayat lengkap verifikasi setiap batch beras." },
    ],
  }),
  component: Page,
});

function Page() {
  const s = useStore();
  if (!s) return <Loading />;
  return (
    <div className="space-y-6">
      <PageHeader title="Riwayat Verifikasi" />
      <Notice>“Tersimpan di aplikasi” berarti tercatat di browser ini. Belum ada transaksi blockchain yang terkonfirmasi di jaringan nyata.</Notice>
      <div className="grid gap-6 lg:grid-cols-2">
        {s.batches.map((b) => (
          <Card key={b.id}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{b.id}</h2><StatusBadge status={b.status} /></div>
            <Timeline batch={b} />
          </Card>
        ))}
      </div>
    </div>
  );
}
