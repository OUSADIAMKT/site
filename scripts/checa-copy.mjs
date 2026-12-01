#!/usr/bin/env node
/**
 * Checagem da régua de voz da copy 5.0, rodada à mão antes de cada merge:
 *
 *   node scripts/checa-copy.mjs app/page.tsx app/agencia/page.tsx
 *
 * Sem argumentos, olha as páginas já reescritas na versão 5.0 (lista abaixo).
 * Procura palavras banidas, verbos proibidos como verbo principal e números
 * suspensos. É um alerta, não uma trava: cada ocorrência precisa de olho
 * humano (ex.: "pode" numa resposta de FAQ "Pode." é aceitável).
 * Sai com código 1 se achar número suspenso, que nunca é aceitável.
 */
import { readFileSync } from "node:fs";

const PADRAO = [
  "app/page.tsx",
  "app/creators-da-amazonia/page.tsx",
];

const BANIDAS = [
  /\becossistema\b/i,
  /\bjornada\b/i,
  /\bpotencializ\w*/i,
  /\brobust[oa]s?\b/i,
  /\bsinergia\b/i,
  /\bprotagonismo\b/i,
  /\bdar voz\b/i,
  /\bsalvar a amaz[oô]nia\b/i,
  /\bparceria estrat[eé]gica\b/i,
];
const VERBOS = [/\bpode(m|ria|riam)?\b/i, /\bbusca(m)?\b/i, /\bpretende(m)?\b/i, /\bvisa(m)?\b/i, /\balmeja(m)?\b/i, /\bprop[õo]e-se\b/i];
const SUSPENSOS = [/["'>\s]500["'<\s]/, /\b70%\s*(d[aeo]s|mulheres)/i, /\+1000|\b1\.000 pessoas/i, /\+50 alunos|mais de 50 j[aá]/i, /\b12\+/];

const arquivos = process.argv.slice(2).length ? process.argv.slice(2) : PADRAO;
let suspensos = 0;
let avisos = 0;

for (const arq of arquivos) {
  let linhas;
  try {
    linhas = readFileSync(arq, "utf8").split(/\r?\n/);
  } catch {
    console.log(`(pulando ${arq}: não existe)`);
    continue;
  }
  linhas.forEach((linha, i) => {
    // Ignora imports, comentários de linha e nomes de componente.
    const t = linha.trim();
    if (t.startsWith("import ") || t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) return;
    const onde = `${arq}:${i + 1}`;
    for (const re of SUSPENSOS) if (re.test(linha)) { console.log(`NÚMERO SUSPENSO  ${onde}  ${t.slice(0, 100)}`); suspensos++; }
    for (const re of BANIDAS) if (re.test(linha.replace(/Ecossistema[A-Z]\w*/g, ""))) { console.log(`palavra banida   ${onde}  ${t.slice(0, 100)}`); avisos++; }
    for (const re of VERBOS) if (re.test(linha)) { console.log(`verbo a conferir ${onde}  ${t.slice(0, 100)}`); avisos++; }
  });
}

console.log(`\n${suspensos} número(s) suspenso(s), ${avisos} aviso(s) para conferir.`);
process.exit(suspensos ? 1 : 0);
