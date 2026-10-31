import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Wheat, Menu, X, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser, useDisplayName } from "@/lib/auth";
import { Btn, Card, Loading } from "./ui-kit";

const NAV = [
  { to: "/", label: "Dashboard" },
  { to: "/registrasi", label: "Registrasi Produk" },
  { to: "/pengetahuan-lokal", label: "Pengetahuan Lokal" },
  { to: "/pemeriksaan-ai", label: "Pemeriksaan AI" },
  { to: "/verifikasi", label: "Hasil Verifikasi" },
  { to: "/blockchain", label: "Pencatatan Blockchain" },
  { to: "/riwayat", label: "Riwayat Verifikasi" },
] as const;

const isPublic = (p: string) => p === "/auth" || p.startsWith("/produk/");

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { user, loading } = useAuthUser();
  const name = useDisplayName(user);
  const { pathname } = useLocation();
  const qc = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_IN" || e === "USER_UPDATED") qc.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => (
        <Link key={n.to} to={n.to} onClick={() => setOpen(false)} activeOptions={{ exact: n.to === "/" }}
          className="rounded-md px-3 py-2 text-sm text-sidebar-foreground/85 hover:bg-sidebar-accent"
          activeProps={{ className: "bg-sidebar-accent font-semibold text-sidebar-foreground" }}>
          {n.label}
        </Link>
      ))}
      <div className="mt-4 border-t border-sidebar-accent pt-4 text-sm text-sidebar-foreground/85">
        {user ? (
          <>
            <div className="px-3 text-xs opacity-75">Masuk sebagai</div>
            <div className="truncate px-3 font-semibold">{name}</div>
            <button onClick={signOut} className="mt-2 flex items-center gap-2 rounded-md px-3 py-2 hover:bg-sidebar-accent"><LogOut className="h-4 w-4" /> Keluar</button>
          </>
        ) : (
          <Link to="/auth" className="block rounded-md px-3 py-2 hover:bg-sidebar-accent">Masuk / Daftar</Link>
        )}
      </div>
    </nav>
  );
  const brand = (
    <div className="mb-6 flex items-center gap-2 text-sidebar-foreground">
      <Wheat className="h-7 w-7" />
      <div className="leading-tight"><div className="font-display text-lg font-semibold">VeriBeras</div><div className="text-[11px] opacity-75">Verifikasi Beras Lokal</div></div>
    </div>
  );

  let content = children;
  if (!isPublic(pathname)) {
    if (loading) content = <Loading />;
    else if (!user) content = (
      <Card className="mx-auto max-w-md text-center">
        <h2 className="text-xl font-semibold">Login diperlukan</h2>
        <p className="mt-2 text-sm text-muted-foreground">Data verifikasi hanya dapat dilihat dan diubah oleh pengguna yang sudah login.</p>
        <Link to="/auth"><Btn className="mt-4">Masuk / Daftar</Btn></Link>
      </Card>
    );
  }

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 bg-sidebar p-5 lg:block">{brand}{nav}
        <p className="mt-8 text-[11px] leading-relaxed text-sidebar-foreground/60">Proyek praktikum Keamanan Data &amp; Blockchain. AI dan blockchain nyata belum terintegrasi.</p>
      </aside>
      <header className="flex items-center justify-between bg-sidebar p-4 lg:hidden">
        <div className="[&>div]:mb-0">{brand}</div>
        <button aria-label="Menu" onClick={() => setOpen(!open)} className="text-sidebar-foreground">{open ? <X /> : <Menu />}</button>
      </header>
      {open && <div className="bg-sidebar p-4 lg:hidden">{nav}</div>}
      <main className="flex-1 p-5 lg:p-10">{content}</main>
    </div>
  );
}
