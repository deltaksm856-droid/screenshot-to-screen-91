import { createFileRoute } from "@tanstack/react-router";
import { Card, Notice, PageHeader, QueryState, StatusBadge } from "@/components/ui-kit";
import { Timeline } from "@/components/Timeline";
import { useBatches } from "@/lib/data";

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
  const q = useBatches();
  return (
    <div className="space-y-6">
      <PageHeader title="Riwayat Verifikasi" />
      <Notice>“Tersimpan di database aplikasi” berarti tercatat di database VeriBeras. Belum ada transaksi blockchain yang terkonfirmasi di jaringan nyata.</Notice>
      <QueryState q={q}>
        {(list) => (
          <div className="grid gap-6 lg:grid-cols-2">
            {list.map((b) => (
              <Card key={b.uuid}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{b.id}</h2><StatusBadge status={b.status} /></div>
                <Timeline events={b.events} />
              </Card>
            ))}
          </div>
        )}
      </QueryState>
    </div>
  );
}
