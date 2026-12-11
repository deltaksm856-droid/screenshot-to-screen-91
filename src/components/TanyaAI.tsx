import { useState, type FormEvent } from "react";
import { Textarea } from "@/components/ui/textarea";

type Sumber = {
  id: string;
  judul: string;
};

type TanyaResponse = {
  jawaban?: unknown;
  error?: unknown;
  sumber?: unknown;
};

const SERVER_ERROR = "Server AI belum jalan? Cek terminal npm run server.";

type TanyaAIProps = {
  endpoint?: string;
};

export function TanyaAI({ endpoint = "/api/tanya-rag" }: TanyaAIProps) {
  const [pertanyaan, setPertanyaan] = useState("");
  const [jawaban, setJawaban] = useState("");
  const [sumber, setSumber] = useState<Sumber[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pertanyaan.trim() || loading) return;

    setLoading(true);
    setJawaban("");
    setSumber([]);
    setError("");

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pertanyaan }),
      });

      let data: TanyaResponse;
      try {
        data = await response.json();
      } catch {
        setError(SERVER_ERROR);
        return;
      }

      if (!response.ok) {
        setError(
          typeof data.error === "string" ? data.error : `Permintaan gagal (${response.status}).`,
        );
        return;
      }

      setJawaban(typeof data.jawaban === "string" ? data.jawaban : "");
      if (Array.isArray(data.sumber)) {
        setSumber(
          data.sumber.filter(
            (item): item is Sumber =>
              typeof item === "object" &&
              item !== null &&
              "id" in item &&
              typeof item.id === "string" &&
              "judul" in item &&
              typeof item.judul === "string",
          ),
        );
      }
    } catch {
      setError(SERVER_ERROR);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border bg-card p-5 text-card-foreground shadow-sm">
      <h2 className="mb-3 text-xl font-semibold">Tanya AI</h2>
      <form className="space-y-3" onSubmit={handleSubmit}>
        <Textarea
          aria-label="Pertanyaan"
          maxLength={500}
          onChange={(event) => setPertanyaan(event.target.value)}
          placeholder="Contoh: Beras Pandan Wangi asli aromanya gimana?"
          value={pertanyaan}
        />
        <button
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!pertanyaan.trim() || loading}
          type="submit"
        >
          {loading ? "Mikir dulu..." : "Tanya"}
        </button>
      </form>
      {error && (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {(jawaban || sumber.length > 0) && (
        <div className="mt-4">
          {jawaban && <p className="break-words whitespace-pre-wrap">{jawaban}</p>}
          {sumber.length > 0 && (
            <p className="mt-3 break-words text-sm text-muted-foreground">
              Sumber: {sumber.map(({ id, judul }) => `${id} ${judul}`).join(", ")}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
