import type { ReactNode } from "react";
import type { BatchStatus, IndicatorResult } from "@/lib/store";
import { STATUS_LABEL, RESULT_LABEL } from "@/lib/store";
import { errMsg } from "@/lib/data";

export function SimBadge() {
  return <span className="inline-flex items-center rounded-full bg-sim px-2 py-0.5 text-[10px] font-bold tracking-wider text-sim-foreground">SIMULASI</span>;
}

export function PageHeader({ title, desc, children }: { title: string; desc?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold text-primary">{title}</h1>
        {desc && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border bg-card p-5 shadow-sm ${className}`}>{children}</div>;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <div role={tone === "warn" ? "alert" : undefined} className={`rounded-lg border p-3 text-sm ${tone === "warn" ? "border-warning bg-sim/40 text-warning-foreground" : "border-secondary bg-secondary text-secondary-foreground"}`}>
      {children}
    </div>
  );
}

const statusTone: Record<BatchStatus, string> = {
  menunggu: "bg-muted text-muted-foreground",
  sesuai: "bg-success text-primary-foreground",
  lanjutan: "bg-warning text-warning-foreground",
  tidak_sesuai: "bg-destructive text-destructive-foreground",
};
export function StatusBadge({ status }: { status: BatchStatus }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[status]}`}>{STATUS_LABEL[status]}</span>;
}

const resTone: Record<IndicatorResult, string> = {
  belum: "bg-muted text-muted-foreground",
  sesuai: "bg-secondary text-secondary-foreground",
  meragukan: "bg-sim text-sim-foreground",
  tidak: "bg-destructive text-destructive-foreground",
};
export function ResultBadge({ r }: { r: IndicatorResult }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs ${resTone[r]}`}>{RESULT_LABEL[r]}</span>;
}

export function Btn({ children, variant = "primary", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" }) {
  const v = variant === "primary" ? "bg-primary text-primary-foreground hover:opacity-90" : "border bg-card text-foreground hover:bg-muted";
  return <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${v} ${p.className ?? ""}`}>{children}</button>;
}

export function Field({ label, error, children }: { label: string; error?: string | undefined; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
    </label>
  );
}

export function Loading() {
  return <p className="text-sm text-muted-foreground">Memuat data…</p>;
}

/** Shows loading / load-error state for a query, or renders children with data. */
export function QueryState<T>({ q, children }: { q: { data: T | undefined; error: unknown; isLoading: boolean; refetch: () => unknown }; children: (d: T) => ReactNode }) {
  if (q.isLoading) return <Loading />;
  if (q.error || q.data === undefined)
    return <Notice tone="warn">Gagal memuat data dari database: {errMsg(q.error)} <button className="ml-2 underline" onClick={() => q.refetch()}>Coba lagi</button></Notice>;
  return <>{children(q.data)}</>;
}
