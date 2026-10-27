import { fmtDate, type Batch } from "@/lib/store";
import { SimBadge } from "./ui-kit";

const LABEL = { registrasi: "Registrasi", pemeriksaan: "Pemeriksaan", pengesahan: "Pengesahan", blockchain: "Pencatatan blockchain" };

export function Timeline({ batch, publicView = false }: { batch: Batch; publicView?: boolean }) {
  const ev = [...batch.events].sort((a, b) => a.at.localeCompare(b.at));
  return (
    <ol className="relative space-y-4 border-l-2 border-secondary pl-5">
      {ev.map((e, i) => (
        <li key={i} className="relative">
          <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ${e.type === "blockchain" ? "bg-warning" : "bg-primary"}`} />
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {LABEL[e.type]}
            <span className="rounded bg-muted px-1.5 text-[10px] font-medium text-muted-foreground">
              {e.type === "blockchain" ? "Belum terkonfirmasi di jaringan nyata" : "Tersimpan di aplikasi"}
            </span>
            {(batch.simulated || e.type === "blockchain") && <SimBadge />}
          </div>
          <div className="text-xs text-muted-foreground">{fmtDate(e.at)}{publicView && e.type === "registrasi" ? "" : ` · ${e.by}`}</div>
          <p className="text-sm">{e.note}</p>
        </li>
      ))}
    </ol>
  );
}
