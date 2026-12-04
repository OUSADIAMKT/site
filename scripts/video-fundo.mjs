#!/usr/bin/env node
/**
 * Gera os arquivos leves do vídeo de fundo da seção "Por que a gente existe"
 * a partir do vídeo original. Precisa do ffmpeg instalado.
 *
 *   node scripts/video-fundo.mjs <original> [--inicio=0:05] [--duracao=12] [--corta-base=12]
 *
 *   --inicio       de onde começa o trecho (padrão 0:00)
 *   --duracao      tamanho do loop em segundos (padrão 12; 8 a 15 é o ideal)
 *   --corta-base   % da altura a cortar embaixo, pra tirar legenda queimada (padrão 0)
 *
 * Saída em public/video/ (o site passa a usar sozinho no próximo build):
 *   ponte-fundo.mp4          computador/tablet (720p, ~1,5 a 2,5 MB)
 *   ponte-fundo-celular.mp4  celular (480p, ~0,5 a 1 MB)
 *   ponte-fundo-poster.jpg   capa (primeiro quadro)
 *
 * Sem áudio, com fade de entrada e saída (o loop não dá "pulo"), e
 * `+faststart` (começa a tocar antes de baixar inteiro).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const entrada = args.find((a) => !a.startsWith("--"));
const opt = (nome, padrao) => {
  const a = args.find((x) => x.startsWith(`--${nome}=`));
  return a ? a.split("=")[1] : padrao;
};

if (!entrada) {
  console.error("Uso: node scripts/video-fundo.mjs <original> [--inicio=0:05] [--duracao=12] [--corta-base=12]");
  process.exit(1);
}

/** "1:05", "0:01:05" ou "65" -> segundos. */
function segundos(t) {
  return String(t).split(":").reduce((soma, p) => soma * 60 + Number(p), 0);
}

const inicio = opt("inicio", "0");
const duracao = Number(opt("duracao", "12"));
const cortaBase = Number(opt("corta-base", "0"));
if (!(duracao > 0 && duracao <= 30)) {
  console.error("--duracao deve ficar entre 1 e 30 segundos");
  process.exit(1);
}
if (!(cortaBase >= 0 && cortaBase < 40)) {
  console.error("--corta-base deve ficar entre 0 e 40 (%)");
  process.exit(1);
}

const saida = path.join(process.cwd(), "public", "video");
mkdirSync(saida, { recursive: true });

const fade = 0.8;
function filtro(largura, fps) {
  const partes = [];
  if (cortaBase > 0) partes.push(`crop=iw:trunc(ih*${(100 - cortaBase) / 100}/2)*2:0:0`);
  partes.push(
    `scale=${largura}:-2:flags=lanczos`,
    `fps=${fps}`,
    `fade=t=in:st=0:d=${fade}`,
    `fade=t=out:st=${Math.max(duracao - fade, 0)}:d=${fade}`,
  );
  return partes.join(",");
}

function ffmpeg(...a) {
  try {
    execFileSync("ffmpeg", ["-y", "-v", "error", ...a], { stdio: "inherit" });
  } catch {
    console.error("\nffmpeg falhou. Ele está instalado e no PATH? (winget install Gyan.FFmpeg)");
    process.exit(1);
  }
}

function mp4(arquivo, largura, fps, crf) {
  const destino = path.join(saida, arquivo);
  ffmpeg(
    "-ss", inicio, "-t", String(duracao), "-i", entrada,
    "-an", "-vf", filtro(largura, fps),
    "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p",
    "-crf", String(crf), "-preset", "slow", "-movflags", "+faststart",
    destino,
  );
  const mb = statSync(destino).size / 1024 / 1024;
  console.log(`${arquivo}: ${mb.toFixed(2)} MB`);
}

mp4("ponte-fundo.mp4", 1280, 24, 30);
mp4("ponte-fundo-celular.mp4", 854, 20, 33);

// Capa: um quadro do meio do trecho (o mais representativo do loop).
const capa = path.join(saida, "ponte-fundo-poster.jpg");
const filtroCapa = [
  cortaBase > 0 ? `crop=iw:trunc(ih*${(100 - cortaBase) / 100}/2)*2:0:0` : null,
  "scale=1280:-2:flags=lanczos",
].filter(Boolean).join(",");
ffmpeg(
  "-ss", String(segundos(inicio) + duracao / 2),
  "-i", entrada, "-vframes", "1", "-vf", filtroCapa, "-q:v", "4", capa,
);
console.log(`ponte-fundo-poster.jpg: ${(statSync(capa).size / 1024).toFixed(0)} KB`);
console.log("\nPronto. Rode o build; a seção passa a usar esses arquivos sozinha.");
