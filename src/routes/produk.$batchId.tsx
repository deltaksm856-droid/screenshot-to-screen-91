import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Btn, Card, Loading, Notice, PageHeader, ResultBadge, SimBadge, StatusBadge } from "@/components/ui-kit";
import { Timeline } from "@/components/Timeline";
import { useStore } from "@/lib/store";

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

function Page() {
  const { batchId } = Route.useParams();
  const s = useStore();
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(window.location.href), []);
  if (!s) return <Loading />;
  const b = s.batches.find((x) => x.id === batchId);
  if (!b) return <Card><p>Batch “{batchId}” tidak ditemukan.</p><Link to="/" className="text-primary underline">Kembali</Link></Card>;

  const download = () => {
    const svg = document.getElementById("qr")?.outerHTML;
    if (!svg) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.download = `qr-${b.id}.svg`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <PageHeader title={b.productName} desc={`Batch ${b.id}`}>{b.simulated && <SimBadge />}</PageHeader>
      <Notice>Halaman publik untuk konsumen. Nama produsen tidak ditampilkan untuk melindungi data pribadi.</Notice>
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card className="space-y-4">
          {b.photo && <img src={b.photo} alt={`Foto ${b.productName}`} className="h-56 w-full rounded-md object-cover" />}
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div><b>Varietas:</b> {b.variety}</div><div><b>Asal:</b> {b.origin}</div>
            <div><b>Tanggal panen:</b> {b.harvestDate}</div><div><b>Registrasi:</b> {b.registrationDate}</div>
            <div className="sm:col-span-2"><b>Status:</b> <StatusBadge status={b.status} /></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {s.indicators.map((i) => <span key={i.key} className="text-xs">{i.name}: <ResultBadge r={b.indicators[i.key].result} /></span>)}
          </div>
        </Card>
        <Card className="flex flex-col items-center gap-3 text-center">
          <h2 className="text-lg font-semibold">QR Code</h2>
          <div className="rounded-lg bg-card p-3">{url && <QRCodeSVG id="qr" value={url} size={200} marginSize={2} />}</div>
          <p className="break-all text-xs text-muted-foreground">{url}</p>
          <Btn variant="outline" onClick={download}>Unduh QR (SVG)</Btn>
        </Card>
      </div>
      <Card><h2 className="mb-4 text-xl font-semibold">Riwayat</h2><Timeline batch={b} publicView /></Card>
    </div>
  );
}
