import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { Btn, Card, Notice, PageHeader, QueryState, ResultBadge, SimBadge, StatusBadge } from "@/components/ui-kit";
import { Timeline } from "@/components/Timeline";
import { usePhotoUrl } from "@/lib/data";
import type { Activity, BatchStatus, IndicatorResult } from "@/lib/store";

export const Route = createFileRoute("/produk/$batchId")({
  head: ({ params }) => ({
    meta: [
      { title: `Produk ${params.batchId} — VeriBeras` },
      { name: "description", content: `Informasi dan riwayat verifikasi batch beras ${params.batchId}.` },
      { property: "og:title", content: `Produk ${params.batchId} — VeriBeras` },
      { property: "og:description", content: "Pelacakan produk beras lokal untuk konsumen." },
    ],
  }),
  component: Page,
});

interface PublicBatch {
  batch_code: string; product_name: string; variety: string; origin: string; harvest_date: string; registration_date: string;
  photo_url: string | null; status: BatchStatus; is_simulated: boolean;
  results: { name: string; result: IndicatorResult }[];
  events: { activity: Activity; summary: string; created_at: string; is_simulated: boolean }[];
}

function Page() {
  const { batchId } = Route.useParams();
  const q = useQuery({
    queryKey: ["batches", "public", batchId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_batch", { _code: batchId });
      if (error) throw error;
      return (data as unknown as PublicBatch | null) ?? null;
    },
  });
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(window.location.href), []);
  const photo = usePhotoUrl(q.data?.photo_url ?? null);

  const download = () => {
    const svg = document.getElementById("qr")?.outerHTML;
    if (!svg) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.download = `qr-${batchId}.svg`;
    a.click();
  };

  return (
    <QueryState q={{ ...q, data: q.data === undefined ? undefined : q.data }}>
      {(b) => !b ? (
        <Card><p>Batch “{batchId}” tidak ditemukan.</p><Link to="/" className="text-primary underline">Kembali</Link></Card>
      ) : (
        <div className="space-y-6">
          <PageHeader title={b.product_name} desc={`Batch ${b.batch_code}`}>{b.is_simulated && <SimBadge />}</PageHeader>
          <Notice>Halaman publik untuk konsumen. Nama produsen dan pemeriksa tidak ditampilkan untuk melindungi data pribadi.</Notice>
          <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
            <Card className="space-y-4">
              {photo && <img src={photo} alt={`Foto ${b.product_name}`} className="h-56 w-full rounded-md object-cover" />}
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <div><b>Varietas:</b> {b.variety}</div><div><b>Asal:</b> {b.origin}</div>
                <div><b>Tanggal panen:</b> {b.harvest_date}</div><div><b>Registrasi:</b> {b.registration_date}</div>
                <div className="sm:col-span-2"><b>Status:</b> <StatusBadge status={b.status} /></div>
              </div>
              <div className="flex flex-wrap gap-2">
                {b.results.length ? b.results.map((r) => <span key={r.name} className="text-xs">{r.name}: <ResultBadge r={r.result} /></span>) : <span className="text-xs text-muted-foreground">Belum ada pemeriksaan.</span>}
              </div>
            </Card>
            <Card className="flex flex-col items-center gap-3 text-center">
              <h2 className="text-lg font-semibold">QR Code</h2>
              <div className="rounded-lg bg-card p-3">{url && <QRCodeSVG id="qr" value={url} size={200} marginSize={2} />}</div>
              <p className="break-all text-xs text-muted-foreground">{url}</p>
              <Btn variant="outline" onClick={download}>Unduh QR (SVG)</Btn>
            </Card>
          </div>
          <Card><h2 className="mb-4 text-xl font-semibold">Riwayat</h2>
            <Timeline publicView events={b.events.map((e) => ({ type: e.activity, at: e.created_at, by: "", note: e.summary, simulated: e.is_simulated }))} />
          </Card>
        </div>
      )}
    </QueryState>
  );
}
