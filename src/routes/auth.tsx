import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import "@lovable.dev/cloud-auth-js/styles.css";
import { Btn, Card, Field, Notice, PageHeader } from "@/components/ui-kit";
import { useAuthUser } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk — VeriBeras" },
      { name: "description", content: "Masuk atau daftar untuk mengelola data verifikasi beras lokal." },
      { property: "og:title", content: "Masuk — VeriBeras" },
      { property: "og:description", content: "Masuk ke aplikasi VeriBeras." },
    ],
  }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email("Email tidak valid").max(255),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(72),
  displayName: z.string().trim().max(100).optional(),
});

function AuthPage() {
  const nav = useNavigate();
  const { user } = useAuthUser();
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [f, setF] = useState({ email: "", password: "", displayName: "" });
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) nav({ to: "/" }); }, [user, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setInfo("");
    const r = schema.safeParse(f);
    if (!r.success) return setErr(r.error.issues[0]?.message ?? "Data tidak valid");
    if (mode === "daftar" && (r.data.displayName ?? "").length < 2) return setErr("Nama tampilan minimal 2 karakter");
    setBusy(true);
    if (mode === "masuk") {
      const { error } = await supabase.auth.signInWithPassword({ email: r.data.email, password: r.data.password });
      if (error) setErr(/invalid/i.test(error.message) ? "Email atau kata sandi salah." : error.message);
    } else {
      const { error } = await supabase.auth.signUp({
        email: r.data.email, password: r.data.password,
        options: { emailRedirectTo: window.location.origin, data: { display_name: r.data.displayName } },
      });
      if (error) setErr(error.message);
      else setInfo("Pendaftaran berhasil. Periksa email Anda untuk konfirmasi sebelum masuk.");
    }
    setBusy(false);
  };

  const social = async (p: "google" | "lovable") => {
    setErr("");
    const res = await lovable.auth.signInWithOAuth(p, { redirect_uri: window.location.origin });
    if (res.error) setErr(res.error.message ?? "Gagal masuk.");
  };

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title={mode === "masuk" ? "Masuk" : "Daftar akun"} desc="Login diperlukan untuk menambah atau mengubah data verifikasi." />
      <Card className="space-y-4">
        <form onSubmit={submit} className="space-y-3" noValidate>
          {mode === "daftar" && <Field label="Nama tampilan (dipakai sebagai pemeriksa/pencatat)"><input className="field" value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} /></Field>}
          <Field label="Email"><input type="email" className="field" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Kata sandi"><input type="password" className="field" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          {err && <Notice tone="warn">{err}</Notice>}
          {info && <Notice>{info}</Notice>}
          <Btn type="submit" disabled={busy} className="w-full">{busy ? "Memproses…" : mode === "masuk" ? "Masuk" : "Daftar"}</Btn>
        </form>
        <div className="space-y-2 border-t pt-4">
          <Btn variant="outline" className="w-full" onClick={() => social("google")}>Lanjutkan dengan Google</Btn>
          <button type="button" className="lovable-auth-button w-full" onClick={() => social("lovable")}>Continue with Lovable</button>
        </div>
        <button className="text-sm text-primary underline" onClick={() => { setMode(mode === "masuk" ? "daftar" : "masuk"); setErr(""); setInfo(""); }}>
          {mode === "masuk" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
        </button>
      </Card>
    </div>
  );
}
