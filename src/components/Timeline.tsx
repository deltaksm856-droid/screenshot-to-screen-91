import { fmtDate, type Activity, type TimelineEvent } from "@/lib/store";
import { SimBadge } from "./ui-kit";

const LABEL: Record<Activity, string> = { registrasi: "Registrasi", pemeriksaan: "Pemeriksaan", pengesahan: "Pengesahan", blockchain: "Pencatatan blockchain", perubahan: "Perubahan data" };

export function Timeline({ events, publicView = false }: { events: TimelineEvent[]; publicView?: boolean }) {
  const ev = [...events].sort((a, b) => a.at.localeCompare(b.at));
  if (!ev.length) return <p className="text-sm text-muted-foreground">Belum ada riwayat.</p>;
  return (
    <ol className="relative space-y-4 border-l-2 border-secondary pl-5">
      {ev.map((e, i) => (
        <li key={i} className="relative">
          <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ${e.type === "blockchain" ? "bg-warning" : "bg-primary"}`} />
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {LABEL[e.type]}
            <span className="rounded bg-muted px-1.5 text-[10px] font-medium text-muted-foreground">
              {e.type === "blockchain" ? "Belum terkonfirmasi di jaringan nyata" : "Tersimpan di database aplikasi"}
            </span>
            {e.simulated && <SimBadge />}
          </div>
          <div className="text-xs text-muted-foreground">{fmtDate(e.at)}{publicView || !e.by ? "" : ` · ${e.by}`}</div>
          <p className="text-sm">{e.note}</p>
        </li>
      ))}
    </ol>
  );
}
