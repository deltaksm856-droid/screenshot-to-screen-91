import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const pengetahuanPath = fileURLToPath(new URL("./data/pengetahuan-lokal.json", import.meta.url));
const catatanLokal = JSON.parse(readFileSync(pengetahuanPath, "utf8"));
const kataUmum = new Set([
  "yang",
  "dan",
  "dari",
  "ini",
  "itu",
  "apa",
  "apakah",
  "gimana",
  "bagaimana",
  "dengan",
  "untuk",
  "atau",
  "nggak",
  "tidak",
  "kalau",
  "ada",
  "adalah",
  "saya",
  "aku",
  "kamu",
  "bisa",
  "produk",
  "beras",
  "masih",
]);

function pecahKata(teks) {
  return teks
    .toLowerCase()
    .replace(/[\p{P}\p{S}]/gu, " ")
    .split(/\s+/)
    .filter((kata) => kata.length >= 3 && !kataUmum.has(kata));
}

function cocok(kataA, kataB) {
  return (
    kataA === kataB ||
    (kataA.length >= 4 && kataB.startsWith(kataA)) ||
    (kataB.length >= 4 && kataA.startsWith(kataB))
  );
}

export function cariCatatan(pertanyaan, maks = 3) {
  const kataPertanyaan = pecahKata(pertanyaan);

  return catatanLokal
    .map((catatan, urutan) => {
      const teksCatatan = [
        catatan.judul,
        ...(Array.isArray(catatan.kata_kunci) ? catatan.kata_kunci : [catatan.kata_kunci]),
        catatan.isi,
      ]
        .filter((teks) => typeof teks === "string")
        .join(" ");
      const kataCatatan = pecahKata(teksCatatan);
      const skor = kataPertanyaan.reduce(
        (total, kata) =>
          total + (kataCatatan.some((kataCatatan) => cocok(kata, kataCatatan)) ? 1 : 0),
        0,
      );

      return { catatan, urutan, skor };
    })
    .filter(({ skor }) => skor > 0)
    .sort((a, b) => b.skor - a.skor || a.urutan - b.urutan)
    .slice(0, maks)
    .map(({ catatan }) => catatan);
}

export function susunKonteks(daftar) {
  return daftar
    .map(
      ({ id, judul, jenis, sumber, isi }) =>
        `[${id}] ${judul} (${jenis}; sumber: ${sumber})\n${isi}`,
    )
    .join("\n\n");
}
