/**
 * Motor comum dos diagnósticos por área do submenu Diagnóstico (pedido de
 * 18/10/2026): IA (`/diagnostico/ia`) e Social Media
 * (`/diagnostico/social-media`). Cada área só define o conteúdo num arquivo
 * próprio; a tela é `components/diagnostico-area/QuizArea.tsx`.
 *
 * Como mede (revisão de 18/10/2026, a partir da proposta do usuário):
 * - 8 perguntas que contam ponto (0 a 3), 2 por competência. Parte delas é de
 *   situação ("qual destes pedidos funciona melhor?"), pra medir o que a
 *   pessoa sabe e não só o que ela acha que sabe.
 * - 2 perguntas que NÃO contam ponto (`pontua: false`): a dificuldade e o
 *   objetivo. Elas só personalizam o resultado.
 * - A ordem das opções é sorteada para cada pessoa, e as opções têm tamanhos
 *   parecidos, pra a mais completa não se destacar.
 * - O nível mais alto pode exigir nota mínima em perguntas-chave (`exige`).
 *
 * Tipos de pergunta (pedido de 01/01/2027 para o Diagnóstico de IA):
 * `tipo: "unica"` (padrão, uma opção), `"varias"` (caixas de seleção, com
 * `maxEscolhas` opcional; os pontos das opções marcadas somam até `teto`) e
 * `"aberta"` (caixa de texto, sem ponto). O Social Media usa só "unica".
 *
 * Antes do resultado o teste pede nome, e-mail, WhatsApp, profissão e faixa
 * etária e grava tudo na planilha DO PRÓPRIO TESTE (`endpoint` de cada config,
 * um Apps Script por planilha, com aba Painel). As planilhas são separadas
 * porque quem recebe os leads muda: a de Social Media é compartilhada com a
 * mentora do curso. Quem marca "Menos de 18" vê o resultado, mas nada é
 * gravado (LGPD, art. 14).
 */

import { enviarAoCrm } from "@/lib/crm";
import { POLITICA_VERSAO } from "@/lib/site";

export type OpcaoArea = {
  lab: string;
  /** Pontos (0 a 3). Ausente nas perguntas que não pontuam. */
  pts?: number;
  /** Só nas perguntas de dificuldade: como o resultado lê essa escolha. */
  leitura?: string;
  /** Só nas perguntas de objetivo: o que a pessoa ganha e o comando pronto. */
  oportunidades?: string[];
  comando?: string;
  /** Só nas perguntas de objetivo: em que parte do curso isso se resolve. */
  noCurso?: string;
  /** Recado que aparece no próximo passo quando esta opção é escolhida. */
  aviso?: string;
  /** Identificador estável (o resultado aprofundado usa pra escolher conteúdo). */
  id?: string;
  /** Nas perguntas "varias": marcar esta desmarca as outras (ex.: "Nenhuma"). */
  exclusiva?: boolean;
};

/** unica: índice da opção · varias: índices marcados · aberta: o texto. */
export type RespostaArea = number | number[] | string;

export type PerguntaArea = {
  key: string;
  /** Competência que a pergunta mede. Vazio quando `pontua: false`. */
  dim?: string;
  tema: string;
  titulo: string;
  dica?: string;
  /** Caixa de texto acima das opções (a "resposta da IA", o vídeo etc.). */
  contexto?: { rotulo: string; texto: string };
  /** false = não entra na pontuação (dificuldade, objetivo). */
  pontua?: boolean;
  /** "dificuldade" ou "objetivo": de onde o resultado tira cada bloco. */
  papel?: "dificuldade" | "objetivo";
  /**
   * Pergunta sem ponto que vira coluna própria na planilha e no CRM (ex.:
   * "negocio", "segmento") e aparece no resumo do resultado com `rotuloResumo`.
   */
  campo?: string;
  rotuloResumo?: string;
  /** Mantém a ordem das opções (não sorteia). */
  fixa?: boolean;
  /** "unica" (padrão), "varias" (caixas de seleção) ou "aberta" (texto). */
  tipo?: "unica" | "varias" | "aberta";
  /** Só nas "varias": quantas a pessoa pode marcar, no máximo. */
  maxEscolhas?: number;
  /** Só nas "varias" que pontuam: teto da soma dos pontos (padrão 3). */
  teto?: number;
  /** Pode avançar sem responder (só nas "aberta"). */
  opcional?: boolean;
  /** Texto de exemplo da caixa (só nas "aberta"). */
  placeholder?: string;
  /** Grava na planilha, mas não aparece no resumo do resultado. */
  ocultarNoResumo?: boolean;
  /** Vazio nas perguntas "aberta". */
  opcoes: OpcaoArea[];
};

export type DestinoArea =
  | {
      tipo: "curso";
      titulo: string;
      texto: string;
      botao: string;
      href: string;
      /** Segundo botão: mensagem pronta pro WhatsApp do Diagnóstico. */
      extraWhatsapp?: { botao: string; mensagem: string };
    }
  | {
      tipo: "whatsapp";
      titulo: string;
      texto: string;
      botao: string;
      /** Mensagem pronta; vai pro WhatsApp do Diagnóstico. */
      mensagem: string;
      /** Link secundário (por exemplo, a página da mentoria). */
      extra?: { botao: string; href: string };
    };

/**
 * Resposta de cada pergunta, pela `key`. `idx`, `lab` e `pts` são da primeira
 * opção marcada; `idxs`, `labs` e `ids` trazem todas; `texto` é a resposta
 * aberta. `pts` é a soma já com o teto.
 */
export type RespostasPorChave = Record<
  string,
  { idx: number; lab: string; pts?: number; idxs: number[]; labs: string[]; ids: string[]; texto?: string }
>;

/**
 * Resultado aprofundado (hoje só no Diagnóstico de IA): conteúdo fixo,
 * montado a partir das respostas, que entrega valor antes do convite ao curso.
 */
export type Aprofundamento = {
  /** O que a nota de cada competência significa pro negócio. */
  raiox: { titulo: string; nota: string; nivel: string; texto: string }[];
  /** Cuidado específico pra quem errou as perguntas de dados. */
  seguranca?: { titulo: string; texto: string; passos: string[] };
  /** Ação curta pra fazer hoje. */
  acao: { titulo: string; passos: string[] };
  /** Prompts prontos pra copiar. */
  prompts: { titulo: string; texto: string }[];
  /** O mesmo pedido escrito como no Google e escrito completo. */
  comparacao?: { titulo: string; texto: string; antes: string; depois: string };
  /** Modelo de POP, pra quem ainda não tem passo a passo escrito. */
  pop?: {
    titulo: string;
    intro: string;
    linhas: { rotulo: string; texto: string }[];
    passos: string[];
    conferir: string;
    comando: string;
  };
};

export type NivelArea = {
  id: string;
  nome: string;
  /** Pontuação mínima (soma das perguntas que pontuam). */
  min: number;
  /**
   * Para chegar aqui, cada condição precisa valer: toda pergunta listada com
   * pelo menos `min` pontos. Se falhar, a pessoa desce um nível.
   */
  exige?: { perguntas: string[]; min: number }[];
  /** Frase de identificação, entre aspas, na voz da pessoa. */
  frase: string;
  descricao: string;
  mensagem: string;
  missao: string;
  /** Plano de 4 semanas, ligado aos módulos do curso. */
  plano: { semana: string; foco: string; onde: string }[];
  destino: DestinoArea;
  /** Cor do nível nos gráficos. */
  cor: string;
};

export type DimensaoArea = {
  key: string;
  nome: string;
  /** Curto, pros rótulos do gráfico. */
  curto: string;
  /** O que fazer quando esta é a competência mais fraca. */
  prioridade: string;
};

export type DiagnosticoArea = {
  /** Vai na planilha (campo "teste"): "ia", "social-media". */
  teste: string;
  /** URL do Apps Script da planilha deste teste. Vazio = não grava. */
  endpoint: string;
  /** Quem mais recebe os dados (aparece na caixa de consentimento). */
  compartilhaCom?: string;
  nome: string;
  rotuloResultado: string;
  comoFunciona: { k: string; t: string; d: string }[];
  intro: string;
  /** Um dado com fonte, na abertura (opcional). */
  dado?: { texto: string; fonte: string; href: string };
  textoBotaoInicio: string;
  textoCaptura: string;
  textoConsentimento: string;
  /** Ordem fixa: vira as colunas `<key>_pct` da planilha. */
  dimensoes: DimensaoArea[];
  perguntas: PerguntaArea[];
  /** Do menor `min` para o maior. */
  niveis: NivelArea[];
  /** Título do bloco do plano. Padrão: "Seu plano de 30 dias". */
  tituloPlano?: string;
  /** Título do resumo das perguntas com `campo`. Padrão: "Seu ponto de partida". */
  tituloResumo?: string;
  /**
   * Qual montador de resultado aprofundado usar (ver `APROFUNDAR` em
   * `components/diagnostico-area/QuizArea.tsx`). É um nome, não uma função,
   * porque a config vai da página (servidor) pro quiz (cliente). Sem ele, o
   * resultado fica no formato enxuto.
   */
  aprofundamento?: "ia";
  /** Selo de duração na abertura. Sem ele, "~4 minutos". */
  duracao?: string;
  /** Nome opcional no cadastro. */
  nomeOpcional?: boolean;
  /** Pede escolaridade (obrigatória) no cadastro. */
  pedeEscolaridade?: boolean;
  /** Título do bloco com as opções da pergunta de `papel: "objetivo"`. */
  tituloObjetivo?: string;
  /** Aviso extra se a pessoa tirar 0 numa destas perguntas. */
  alerta?: { perguntas: string[]; titulo: string; destaque: string; texto: string };
};

export type ResultadoArea = {
  total: number;
  max: number;
  nivel: NivelArea;
  /** Subiu de faixa, mas ficou abaixo por causa de `exige`. */
  barrado: boolean;
  dims: (DimensaoArea & { pts: number; teto: number; pct: number })[];
  forte: DimensaoArea & { pct: number };
  fraca: DimensaoArea & { pct: number };
  alerta: boolean;
  dificuldade?: OpcaoArea;
  objetivo?: OpcaoArea;
  /** Todas as opções marcadas na pergunta de objetivo (quando é "varias"). */
  objetivos: OpcaoArea[];
  /** Respostas das perguntas com `campo`, na ordem do teste. */
  campos: { campo: string; rotulo: string; resposta: string; resumo: boolean }[];
  /** Recados (`aviso`) das opções escolhidas. */
  avisos: string[];
  /** Cada resposta pela `key` da pergunta. */
  porChave: RespostasPorChave;
};

const tipo = (q: PerguntaArea) => q.tipo ?? "unica";
const pontua = (q: PerguntaArea) => q.pontua !== false && tipo(q) !== "aberta";
const teto = (q: PerguntaArea) =>
  tipo(q) === "varias" ? (q.teto ?? 3) : Math.max(0, ...q.opcoes.map((o) => o.pts ?? 0));

/** Índices marcados (na ordem original de `opcoes`). */
export function escolhidas(q: PerguntaArea, r: RespostaArea | undefined): number[] {
  if (tipo(q) === "varias") return Array.isArray(r) ? r.filter((k) => q.opcoes[k]) : [];
  if (tipo(q) === "aberta") return [];
  return typeof r === "number" && q.opcoes[r] ? [r] : [];
}

/** Texto da resposta aberta, já sem espaços nas pontas. */
const textoDe = (q: PerguntaArea, r: RespostaArea | undefined) =>
  tipo(q) === "aberta" && typeof r === "string" ? r.trim() : "";

/** Pode avançar: escolheu, marcou pelo menos uma ou escreveu (se for obrigatória). */
export function respondida(q: PerguntaArea, r: RespostaArea | undefined): boolean {
  if (tipo(q) === "aberta") return Boolean(q.opcional) || textoDe(q, r).length >= 2;
  return escolhidas(q, r).length > 0;
}

function pontosDe(q: PerguntaArea, r: RespostaArea | undefined): number {
  if (!pontua(q)) return 0;
  const soma = escolhidas(q, r).reduce((a, k) => a + (q.opcoes[k].pts ?? 0), 0);
  return Math.min(soma, teto(q));
}

/** Resposta pronta pra planilha: a opção, as opções separadas por "; " ou o texto. */
function respostaEmTexto(q: PerguntaArea, r: RespostaArea | undefined): string {
  if (tipo(q) === "aberta") return textoDe(q, r);
  return escolhidas(q, r).map((k) => q.opcoes[k].lab).join("; ");
}

/** respostas: uma por pergunta, na ordem de `cfg.perguntas`. */
export function calcularArea(cfg: DiagnosticoArea, respostas: RespostaArea[]): ResultadoArea {
  const pts = cfg.perguntas.map((q, i) => pontosDe(q, respostas[i]));
  const ptsDe = (key: string) => {
    const i = cfg.perguntas.findIndex((q) => q.key === key);
    return i >= 0 ? pts[i] : 0;
  };
  const total = pts.reduce((a, b) => a + b, 0);
  const max = cfg.perguntas.filter(pontua).reduce((a, q) => a + teto(q), 0);

  const naFaixa =
    [...cfg.niveis].reverse().find((n) => total >= n.min) ?? cfg.niveis[0];
  const naoCumpre = (n: NivelArea) =>
    (n.exige ?? []).some((c) => c.perguntas.some((k) => ptsDe(k) < c.min));
  let idx = cfg.niveis.indexOf(naFaixa);
  while (idx > 0 && naoCumpre(cfg.niveis[idx])) idx--;
  const nivel = cfg.niveis[idx];

  const dims = cfg.dimensoes.map((d) => {
    const qs = cfg.perguntas
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => pontua(q) && q.dim === d.key);
    const soma = qs.reduce((a, { i }) => a + pts[i], 0);
    const t = qs.reduce((a, { q }) => a + teto(q), 0);
    return { ...d, pts: soma, teto: t, pct: t ? Math.round((soma / t) * 100) : 0 };
  });
  // Empate: fica a primeira da lista (ordem de `dimensoes`).
  const forte = dims.reduce((a, b) => (b.pct > a.pct ? b : a));
  const fraca = dims.reduce((a, b) => (b.pct < a.pct ? b : a));

  const alerta = Boolean(
    cfg.alerta?.perguntas.some((k) => {
      const i = cfg.perguntas.findIndex((q) => q.key === k);
      return i >= 0 && pts[i] === 0;
    }),
  );
  const marcadas = (papel: PerguntaArea["papel"]) => {
    const i = cfg.perguntas.findIndex((q) => q.papel === papel);
    return i >= 0 ? escolhidas(cfg.perguntas[i], respostas[i]).map((k) => cfg.perguntas[i].opcoes[k]) : [];
  };

  const campos = cfg.perguntas
    .map((q, i) => ({ q, resposta: respostaEmTexto(q, respostas[i]) }))
    .filter(({ q, resposta }) => q.campo && resposta)
    .map(({ q, resposta }) => ({
      campo: q.campo as string,
      rotulo: q.rotuloResumo ?? q.tema,
      resposta,
      resumo: !q.ocultarNoResumo,
    }));
  const avisos = cfg.perguntas
    .flatMap((q, i) => escolhidas(q, respostas[i]).map((k) => q.opcoes[k].aviso))
    .filter((a): a is string => Boolean(a));
  const porChave: RespostasPorChave = Object.fromEntries(
    cfg.perguntas
      .map((q, i) => [q, i] as const)
      .filter(([q, i]) => respondida(q, respostas[i]) && (tipo(q) !== "aberta" || textoDe(q, respostas[i])))
      .map(([q, i]) => {
        const ks = escolhidas(q, respostas[i]);
        const primeira = ks[0] ?? -1;
        return [
          q.key,
          {
            idx: primeira,
            lab: primeira >= 0 ? q.opcoes[primeira].lab : textoDe(q, respostas[i]),
            pts: pontua(q) ? pts[i] : undefined,
            idxs: ks,
            labs: ks.map((k) => q.opcoes[k].lab),
            ids: ks.map((k) => q.opcoes[k].id ?? ""),
            texto: textoDe(q, respostas[i]) || undefined,
          },
        ];
      }),
  );
  const objetivos = marcadas("objetivo");
  return {
    total,
    max,
    nivel,
    campos,
    porChave,
    avisos,
    barrado: nivel !== naFaixa,
    dims,
    forte,
    fraca,
    alerta,
    dificuldade: marcadas("dificuldade")[0],
    objetivo: objetivos[0],
    objetivos,
  };
}

/** Embaralha a ordem de exibição das opções (sorteada no clique, não no render). */
export function sortearOrdens(cfg: DiagnosticoArea): number[][] {
  return cfg.perguntas.map((q) => {
    const a = q.opcoes.map((_, i) => i);
    if (q.fixa) return a;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  });
}

/* ------------------------------------------------------------------ *
 * Média de quem já fez (aba Painel)
 * ------------------------------------------------------------------ */

/** Abaixo disso a média não aparece: poucos dados e risco de expor alguém. */
export const MINIMO_PARA_MEDIA = 10;

export type MediasArea = { n: number; dims: Record<string, number> };

/** GET `?medias=<teste>` no Apps Script. null = sem média ainda ou erro. */
export async function buscarMedias(cfg: DiagnosticoArea): Promise<MediasArea | null> {
  if (!cfg.endpoint) return null;
  try {
    const r = await fetch(`${cfg.endpoint}?medias=${encodeURIComponent(cfg.teste)}`);
    const j = (await r.json()) as { ok?: boolean; n?: number; dims?: Record<string, number> };
    if (!j.ok || !j.dims || (j.n ?? 0) < MINIMO_PARA_MEDIA) return null;
    // Planilha de uma versão antiga do teste (competências diferentes): sem média.
    if (cfg.dimensoes.some((d) => typeof j.dims?.[d.key] !== "number")) return null;
    return { n: j.n ?? 0, dims: j.dims };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ *
 * Cadastro e planilha
 * ------------------------------------------------------------------ */

export const MENOS_DE_18 = "Menos de 18";

export const FAIXAS_ETARIAS = [
  MENOS_DE_18,
  "18 a 24",
  "25 a 34",
  "35 a 44",
  "45 a 54",
  "55 a 64",
  "65 ou mais",
];

export const ESCOLARIDADES = [
  "Ensino fundamental incompleto",
  "Ensino fundamental completo",
  "Ensino médio incompleto",
  "Ensino médio completo",
  "Curso técnico",
  "Ensino superior incompleto",
  "Ensino superior completo",
  "Pós-graduação",
];

export type LeadArea = {
  nome: string;
  email: string;
  whatsapp: string;
  profissao: string;
  faixa: string;
  /** Só nos testes com `pedeEscolaridade`. */
  escolaridade?: string;
};

/** As chaves batem com as colunas do teste no `.gs`: chave diferente vira célula vazia. */
export function payloadPlanilhaArea(
  cfg: DiagnosticoArea,
  respostas: RespostaArea[],
  res: ResultadoArea,
  lead: LeadArea,
): Record<string, string> {
  const pcts = Object.fromEntries(res.dims.map((d) => [`${d.key}_pct`, String(d.pct)]));
  return {
    teste: cfg.teste,
    nome: lead.nome,
    email: lead.email,
    whatsapp: lead.whatsapp,
    profissao: lead.profissao,
    faixa_etaria: lead.faixa,
    ...(cfg.pedeEscolaridade ? { escolaridade: lead.escolaridade ?? "" } : {}),
    nivel: res.nivel.nome,
    pontos: String(res.total),
    ...pcts,
    ...Object.fromEntries(res.campos.map((c) => [c.campo, c.resposta])),
    dificuldade: res.dificuldade?.lab ?? "",
    objetivo: res.objetivos.map((o) => o.lab).join("; "),
    alerta: res.alerta ? "sim" : "",
    respostas: cfg.perguntas
      .filter(pontua)
      .map((q) => {
        const i = cfg.perguntas.indexOf(q);
        return `${q.key}: ${respondida(q, respostas[i]) ? pontosDe(q, respostas[i]) : ""}`;
      })
      .join(" | "),
    consentimento: "sim",
    politica: POLITICA_VERSAO,
  };
}

/**
 * Manda pra planilha sem esperar resposta (o Apps Script não devolve CORS no
 * POST e a resposta vem opaca; mesmo motivo do Momento UGC).
 */
export function salvarNaPlanilhaArea(
  endpoint: string,
  payload: Record<string, string>,
): boolean {
  enviarAoCrm(`diagnostico-${payload.teste || "area"}`, payload);
  if (!endpoint) return false;
  const corpo = JSON.stringify(payload);
  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([corpo], { type: "text/plain;charset=utf-8" });
      if (navigator.sendBeacon(endpoint, blob)) return true;
    }
  } catch {
    // cai no fetch abaixo
  }
  try {
    void fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: corpo,
    }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
