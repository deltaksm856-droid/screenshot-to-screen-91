import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Wheat, Menu, X } from "lucide-react";

const NAV = [
  { to: "/", label: "Dashboard" },
  { to: "/registrasi", label: "Registrasi Produk" },
  { to: "/pengetahuan-lokal", label: "Pengetahuan Lokal" },
  { to: "/pemeriksaan-ai", label: "Pemeriksaan AI" },
  { to: "/verifikasi", label: "Hasil Verifikasi" },
  { to: "/blockchain", label: "Pencatatan Blockchain" },
  { to: "/riwayat", label: "Riwayat Verifikasi" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => (
        <Link key={n.to} to={n.to} onClick={() => setOpen(false)} activeOptions={{ exact: n.to === "/" }}
          className="rounded-md px-3 py-2 text-sm text-sidebar-foreground/85 hover:bg-sidebar-accent"
          activeProps={{ className: "bg-sidebar-accent font-semibold text-sidebar-foreground" }}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
  const brand = (
    <div className="mb-6 flex items-center gap-2 text-sidebar-foreground">
      <Wheat className="h-7 w-7" />
      <div className="leading-tight"><div className="font-display text-lg font-semibold">VeriBeras</div><div className="text-[11px] opacity-75">Verifikasi Beras Lokal</div></div>
    </div>
  );
  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 bg-sidebar p-5 lg:block">{brand}{nav}
        <p className="mt-8 text-[11px] leading-relaxed text-sidebar-foreground/60">Proyek praktikum Keamanan Data &amp; Blockchain. Tahap 1: AI dan blockchain belum terintegrasi.</p>
      </aside>
      <header className="flex items-center justify-between bg-sidebar p-4 lg:hidden">
        <div className="[&>div]:mb-0">{brand}</div>
        <button aria-label="Menu" onClick={() => setOpen(!open)} className="text-sidebar-foreground">{open ? <X /> : <Menu />}</button>
      </header>
      {open && <div className="bg-sidebar p-4 lg:hidden">{nav}</div>}
      <main className="flex-1 p-5 lg:p-10">{children}</main>
    </div>
  );
}
