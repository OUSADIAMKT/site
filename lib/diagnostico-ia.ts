/**
 * Diagnóstico de IA da Ousadia (`/diagnostico/ia`).
 *
 * Versão 5 (01/01/2027), pedida pelo usuário para alinhar a imersão
 * "Primeiros Passos de IA para Empreendedores" (encontro 0 online, sábado 30
 * e domingo 31/01/2027 das 9h ao meio-dia, e dois encontros online):
 * - 10 perguntas, sem "certo ou errado": se tem negócio, a área, se o negócio
 *   anda sem a pessoa (POP), como ela usa IA hoje (frequência, quais IAs, como
 *   conversa, o que já fez, que tipo de pedido já montou), o que precisa sair
 *   sabendo no domingo (até 3) e, com as palavras dela, o que faria os dois
 *   dias valerem a pena.
 * - Caixas de seleção (`tipo: "varias"`) e uma pergunta aberta obrigatória.
 * - O nível sai de 5 perguntas (3, 4, 6, 7 e 8) em 3 competências.
 * - Cada resposta vira uma coluna própria (`campo`) na planilha, no e-mail de
 *   aviso e no CRM. O cadastro pede escolaridade (obrigatória) e o nome é
 *   opcional.
 * - O curso não promete mais conteúdo pra redes: sábado é a IA como consultora
 *   (documento-base, diagnóstico, o problema que vale resolver primeiro) e
 *   domingo é atendimento, orçamento e a tarefa que mais se repete.
 *
 * Planilha: `docs/apps-script/diagnostico-ia-google-sheets.gs` (versão 5,
 * grava na aba "Diagnóstico IA 2027").
 */
import type { DiagnosticoArea, NivelArea } from "@/lib/diagnostico-area";
import { SHEET_ENDPOINT_DIAGNOSTICO_IA } from "@/lib/site";

const CURSO = "/escola/ia-para-iniciantes";

const SEM_NEGOCIO =
  "O curso usa o seu negócio como exemplo em cada exercício. Se você ainda não tem um, leve o negócio onde trabalha, o de alguém da família ou a ideia que você quer tirar do papel.";

const ONDE = {
  antes: "Online · 1h, antes do sábado",
  sab: "Presencial · 9h ao meio-dia",
  dom: "Presencial · 9h ao meio-dia",
  online: "Online · 3h em 2 encontros",
};

const plano = (antes: string, sab: string, dom: string, online: string): NivelArea["plano"] => [
  { semana: "Preparação", foco: antes, onde: ONDE.antes },
  { semana: "Sábado 30/01", foco: sab, onde: ONDE.sab },
  { semana: "Domingo 31/01", foco: dom, onde: ONDE.dom },
  { semana: "Depois", foco: online, onde: ONDE.online },
];

export const DIAGNOSTICO_IA: DiagnosticoArea = {
  teste: "ia",
  endpoint: SHEET_ENDPOINT_DIAGNOSTICO_IA,
  nome: "Diagnóstico de IA da Ousadia",
  rotuloResultado: "o nível de IA do seu negócio",
  intro:
    "Responda 10 perguntas sobre o seu negócio e o seu jeito de usar IA hoje. Nas caixas de seleção, marque tudo o que vale pra você: não tem resposta certa nem errada.",
  dado: {
    texto:
      "Em 2025, 32% dos usuários de internet no Brasil, cerca de 50 milhões de pessoas, já tinham usado IA generativa.",
    fonte: "TIC Domicílios 2025, Cetic.br",
    href: "https://cetic.br/pt/noticia/50-milhoes-de-brasileiros-ja-usam-ia-mas-potenciais-beneficios-continuam-limitados-as-camadas-de-maior-renda-e-escolaridade/",
  },
  comoFunciona: [
    {
      k: "01",
      t: "10 perguntas",
      d: "Sobre o seu negócio, como você usa IA hoje e o que quer da imersão. Leva uns 3 minutos.",
    },
    {
      k: "02",
      t: "Seu painel",
      d: "Seu nível e um gráfico das 3 competências que o curso trabalha.",
    },
    {
      k: "03",
      t: "Seu caminho",
      d: "Uma ação pra hoje, prompts prontos pro seu negócio e o que resolver em cada encontro.",
    },
  ],
  textoBotaoInicio: "Quero fazer o diagnóstico",
  textoCaptura:
    "Com esses dados a gente entende quem está chegando na IA e prepara a imersão pro seu tipo de negócio. O resultado aparece aqui na hora.",
  textoConsentimento: "conteúdos sobre IA e sobre o curso",
  tituloResumo: "Seu ponto de partida no curso",
  tituloPlano: "Seu caminho no curso",
  tituloObjetivo: "O que você quer sair sabendo",
  aprofundamento: "ia",
  duracao: "~3 minutos",
  nomeOpcional: true,
  pedeEscolaridade: true,
  dimensoes: [
    {
      key: "experiencia",
      nome: "Experiência e uso",
      curto: "Experiência",
      prioridade:
        "Usar com frequência numa tarefa do seu negócio, de verdade, até a IA virar hábito.",
    },
    {
      key: "comunicacao",
      nome: "Comunicação com a IA",
      curto: "Comunicação",
      prioridade:
        "Aprender a pedir: dar contexto, objetivo, formato e um exemplo, e ajustar a resposta sem recomeçar.",
    },
    {
      key: "processos",
      nome: "Processos do negócio",
      curto: "Processos",
      prioridade:
        "Escrever o passo a passo (POP) das tarefas que mais se repetem antes de pedir pra IA automatizar qualquer coisa. IA acelera processo, não cria processo.",
    },
  ],
  perguntas: [
    /* ---------------- Você e o seu negócio ---------------- */
    {
      key: "negocio",
      pontua: false,
      campo: "negocio",
      rotuloResumo: "Seu negócio",
      fixa: true,
      tema: "Seu negócio",
      titulo: "Qual destas frases descreve você hoje?",
      dica: "As 2 primeiras perguntas não valem ponto: servem pra preparar o curso pro seu negócio.",
      opcoes: [
        { lab: "Tenho um negócio e trabalho sozinho(a)" },
        { lab: "Tenho um negócio com 2 a 5 pessoas" },
        { lab: "Tenho um negócio com mais de 5 pessoas" },
        { lab: "Estou abrindo um negócio agora" },
        { lab: "Trabalho pra alguém e não tenho negócio", aviso: SEM_NEGOCIO },
        { lab: "Estudo ou estou procurando trabalho", aviso: SEM_NEGOCIO },
      ],
    },
    {
      key: "segmento",
      pontua: false,
      campo: "segmento",
      rotuloResumo: "Segmento",
      fixa: true,
      tema: "Seu negócio",
      titulo: "Em que área é o seu negócio (ou o que você quer abrir)?",
      opcoes: [
        { lab: "Comércio ou loja" },
        { lab: "Comida e bebida" },
        { lab: "Beleza e estética" },
        { lab: "Saúde e bem-estar" },
        { lab: "Serviços (consultoria, reformas, aulas…)" },
        { lab: "Produção rural, pesca ou agroindústria" },
        { lab: "Outra área" },
      ],
    },
    {
      key: "semana",
      dim: "processos",
      campo: "semana_fora",
      rotuloResumo: "Uma semana sem você",
      ocultarNoResumo: true,
      fixa: true,
      tema: "Seu negócio",
      titulo: "Se você ficasse uma semana fora, o que aconteceria com o negócio?",
      opcoes: [
        { lab: "Pararia: quase tudo depende de mim", pts: 0 },
        { lab: "Alguém faria do jeito que lembra", pts: 1 },
        { lab: "Algumas tarefas têm passo a passo escrito", pts: 2 },
        { lab: "As principais tarefas têm POP escrito e atualizado", pts: 3 },
      ],
    },

    /* ---------------- Como você usa IA hoje ---------------- */
    {
      key: "frequencia",
      dim: "experiencia",
      campo: "frequencia",
      rotuloResumo: "Uso de IA",
      ocultarNoResumo: true,
      fixa: true,
      tema: "Seu uso de IA",
      titulo: "Com que frequência você usa IA?",
      opcoes: [
        { lab: "Nunca usei", pts: 0 },
        { lab: "Testei poucas vezes", pts: 0 },
        { lab: "Uso de vez em quando", pts: 1 },
        { lab: "Uso toda semana", pts: 2 },
        { lab: "Uso todo dia", pts: 3 },
      ],
    },
    {
      key: "ias",
      pontua: false,
      tipo: "varias",
      campo: "ias_usadas",
      rotuloResumo: "IAs que já usou",
      ocultarNoResumo: true,
      fixa: true,
      tema: "Seu uso de IA",
      titulo: "Quais IAs você já usou?",
      opcoes: [
        { lab: "ChatGPT" },
        { lab: "Gemini" },
        { lab: "Claude" },
        { lab: "Copilot" },
        { lab: "Meta AI (no WhatsApp ou no Instagram)" },
        { lab: "IA de imagem (Canva, Midjourney ou outra)" },
        { lab: "Outra" },
        { lab: "Nenhuma ainda", exclusiva: true },
      ],
    },
    {
      key: "conversa",
      dim: "comunicacao",
      tipo: "varias",
      teto: 3,
      campo: "como_conversa",
      rotuloResumo: "Como conversa com a IA",
      ocultarNoResumo: true,
      fixa: true,
      tema: "Seu uso de IA",
      titulo: "Como você costuma falar com a IA?",
      opcoes: [
        { id: "google", lab: "Como no Google: escrevo poucas palavras", pts: 0 },
        { id: "completo", lab: "Escrevo um pedido completo, explicando o contexto", pts: 1 },
        { id: "ajusta", lab: "Converso e vou ajustando até ficar bom", pts: 1 },
        { id: "audio", lab: "Mando áudio", pts: 1 },
        { id: "arquivo", lab: "Mando foto, print ou arquivo", pts: 1 },
        { id: "pronto", lab: "Uso prompt pronto que peguei na internet", pts: 0 },
        { id: "nunca", lab: "Ainda não converso com IA", pts: 0, exclusiva: true },
      ],
    },
    {
      key: "usos",
      dim: "experiencia",
      tipo: "varias",
      teto: 3,
      campo: "ja_fez",
      rotuloResumo: "O que já fez com IA",
      ocultarNoResumo: true,
      fixa: true,
      tema: "Seu uso de IA",
      titulo: "O que você já fez com IA?",
      opcoes: [
        { lab: "Textos e legendas", pts: 1 },
        { lab: "Ideias de post e de conteúdo", pts: 1 },
        { lab: "Respostas para clientes", pts: 1 },
        { lab: "Orçamento ou proposta", pts: 1 },
        { lab: "Imagens ou artes", pts: 1 },
        { lab: "Roteiro de vídeo", pts: 1 },
        { lab: "Planilhas e contas", pts: 1 },
        { lab: "Resumo de documentos, áudios ou reuniões", pts: 1 },
        { lab: "Estudar ou tirar dúvidas", pts: 1 },
        { lab: "Uma automação ou um assistente", pts: 2 },
        { lab: "Nada ainda", pts: 0, exclusiva: true },
      ],
    },
    {
      key: "prompt",
      dim: "comunicacao",
      tipo: "varias",
      teto: 3,
      campo: "tipo_prompt",
      rotuloResumo: "Pedidos que já montou",
      ocultarNoResumo: true,
      fixa: true,
      tema: "Seu uso de IA",
      titulo: "Que tipo de pedido (prompt) você já montou?",
      opcoes: [
        { lab: "Só perguntas soltas", pts: 0 },
        { lab: "Dei um papel pra IA (\"aja como…\")", pts: 1 },
        { lab: "Expliquei quem é meu cliente e meu negócio", pts: 1 },
        { lab: "Mostrei um exemplo do que eu queria", pts: 1 },
        { lab: "Pedi um formato (lista, tabela, tamanho)", pts: 1 },
        { lab: "Tenho prompts salvos que uso de novo", pts: 1 },
        { lab: "Criei um assistente ou GPT personalizado", pts: 2 },
        { lab: "Nunca montei um prompt", pts: 0, exclusiva: true },
      ],
    },

    /* ---------------- A imersão ---------------- */
    {
      key: "objetivo",
      pontua: false,
      papel: "objetivo",
      tipo: "varias",
      maxEscolhas: 3,
      campo: "sair_sabendo",
      rotuloResumo: "Sair sabendo",
      ocultarNoResumo: true,
      fixa: true,
      tema: "A imersão",
      titulo: "No domingo (31/01), no fim da imersão, o que você precisa saber fazer pra ter valido a pena?",
      opcoes: [
        {
          id: "consultor",
          lab: "Fazer o diagnóstico do meu negócio com a IA e saber o que resolver primeiro",
          noCurso:
            "No sábado (30/01) a IA entrevista você, monta o documento-base do negócio, faz o diagnóstico e ajuda a escolher o problema que vale resolver primeiro.",
        },
        {
          id: "pedidos",
          lab: "Escrever pedidos que dão resposta boa de primeira",
          noCurso:
            "No sábado (30/01) você aprende o Método RECEITA com um exemplo real do seu negócio.",
        },
        {
          id: "atendimento",
          lab: "Responder clientes no WhatsApp com respostas prontas",
          noCurso:
            "No domingo (31/01) você escreve as respostas pro que o cliente mais pergunta e um roteiro de atendimento.",
        },
        {
          id: "orcamento",
          lab: "Fazer orçamento e proposta com a IA",
          noCurso:
            "No domingo (31/01) você monta o seu modelo de orçamento a partir do documento-base.",
        },
        {
          id: "tarefa",
          lab: "Tirar do improviso a tarefa que mais se repete",
          noCurso:
            "No domingo (31/01) você mede quanto tempo a tarefa leva hoje e monta o passo a passo dela com a IA.",
        },
        {
          id: "assistente",
          lab: "Ter um assistente do negócio funcionando",
          noCurso:
            "Nos encontros online você monta o assistente do negócio, carregado com o documento-base e testado com perguntas reais.",
        },
        {
          id: "automacao",
          lab: "Criar uma automação simples, sem código",
          noCurso:
            "Nos encontros online você monta uma automação simples, como um formulário que cai numa planilha.",
        },
        {
          id: "seguranca",
          lab: "Usar IA com segurança, sem expor dados",
          noCurso:
            "No sábado (30/01) você aprende o que nunca colar na IA e a conferir o que ela diz antes de mandar pro cliente.",
        },
        {
          id: "celular",
          lab: "Usar a IA no celular, no dia a dia",
          noCurso:
            "O curso inteiro é feito no celular, com os aplicativos gratuitos das IAs.",
        },
        {
          id: "equipe",
          lab: "Ensinar minha equipe a usar",
          noCurso:
            "Nos encontros online você escreve a rotina de uso: quando usar, quem revisa e onde guardar os modelos.",
        },
      ],
    },
    {
      key: "valeu",
      pontua: false,
      tipo: "aberta",
      campo: "valer_a_pena",
      rotuloResumo: "Pra valer a pena",
      tema: "A imersão",
      titulo: "Com suas palavras: o que precisa acontecer nesses dois dias pra você dizer \"valeu muito a pena\"?",
      placeholder: "Ex.: sair com as respostas do WhatsApp prontas e saber usar sozinho em casa",
      opcoes: [],
    },
  ],
  niveis: [
    {
      id: "descobridor",
      nome: "Descobridor",
      min: 0,
      cor: "#f5c518",
      frase: "Eu sei que a IA é importante, mas não sei por onde começar.",
      descricao:
        "Você usou pouco ou nunca usou IA no seu negócio. E tudo bem: a distância entre o que você imagina que precisa saber e o que precisa pra começar é bem menor do que parece. Não é preciso dominar tecnologia nem pagar ferramenta.",
      mensagem:
        "Seu próximo passo é transformar uma ferramenta desconhecida numa aliada do seu negócio, começando por uma tarefa pequena e sua.",
      missao:
        "Abra uma IA no celular (ChatGPT, Gemini, Claude ou Copilot), cole o primeiro prompt abaixo e peça pelo menos um ajuste na resposta.",
      plano: plano(
        "Conta criada, aplicativo da IA no celular e um exemplo real do seu negócio",
        "O básico das IAs, o Método RECEITA e o documento-base do seu negócio",
        "Respostas do WhatsApp e modelo de orçamento do seu negócio, revisados",
        "O assistente do negócio e a sua rotina de uso, com revisão do Jackson",
      ),
      destino: {
        tipo: "curso",
        titulo: "Primeiros Passos de IA para Empreendedores",
        texto:
          "O curso foi feito pra quem está exatamente onde você está: começa num encontro online de preparação, segue em duas manhãs presenciais, sábado 30 e domingo 31/01, das 9h ao meio-dia, e fecha com dois encontros online. Sem programação, só no celular e com planos gratuitos.",
        botao: "Conhecer o curso",
        href: CURSO,
      },
    },
    {
      id: "explorador",
      nome: "Explorador",
      min: 4,
      cor: "#f08a24",
      frase: "Eu já uso IA, mas sinto que poderia aproveitar muito mais.",
      descricao:
        "Você usa IA, mas de forma solta: perguntas simples, textos rápidos, respostas que às vezes saem genéricas. Usar com frequência não é o mesmo que usar bem, e o que falta agora é método aplicado ao seu negócio.",
      mensagem:
        "Você já abriu a porta. Agora é aprender a conduzir a IA pra ter respostas melhores e resultados que se repetem no seu negócio.",
      missao:
        "Pegue uma tarefa real desta semana e reescreva o seu pedido com contexto, objetivo, formato e um exemplo. Compare com a resposta que você teria do jeito antigo.",
      plano: plano(
        "Guardar os 3 pedidos que você mais faz pra IA e trazer um exemplo real",
        "Método RECEITA nos seus pedidos e o diagnóstico do negócio com a IA",
        "Atendimento, orçamento e a tarefa que mais se repete: o seu ponto de virada",
        "O assistente do negócio e uma automação simples, sem código",
      ),
      destino: {
        tipo: "curso",
        titulo: "Primeiros Passos de IA para Empreendedores",
        texto:
          "No curso, o seu ponto de virada está no Método RECEITA e no diagnóstico do negócio, no sábado 30/01, e no atendimento, orçamento e tarefa que mais se repete, no domingo 31/01. São duas manhãs presenciais, das 9h ao meio-dia, mais os encontros online.",
        botao: "Conhecer o curso",
        href: CURSO,
      },
    },
    {
      id: "praticante",
      nome: "Praticante",
      min: 8,
      cor: "#3fa7d6",
      frase: "Eu uso IA no negócio, mas quero transformar isso em resultado.",
      descricao:
        "Você já aplica IA em tarefas reais e sabe pedir. O desafio agora é sair das tarefas soltas e montar processos: um jeito fixo de fazer, ligado ao atendimento, ao orçamento e à rotina do negócio, com medida de tempo e qualidade.",
      mensagem:
        "Seu próximo salto é transformar habilidade em processo organizado, com resultado que dá pra medir.",
      missao:
        "Faça a mesma tarefa duas vezes esta semana, uma sem IA e outra com. Anote o tempo e a qualidade das duas, contando a revisão.",
      plano: plano(
        "Medir quanto tempo leva a tarefa que mais se repete, feita sem IA",
        "Documento-base, diagnóstico e o problema que vale resolver primeiro",
        "Atendimento e orçamento padronizados, com revisão em dupla",
        "O assistente carregado com o documento-base e uma automação",
      ),
      destino: {
        tipo: "curso",
        titulo: "Primeiros Passos de IA para Empreendedores",
        texto:
          "Pra você, o curso rende mais no diagnóstico do sábado 30/01, que define o problema a resolver, no domingo 31/01 (atendimento, orçamento e a tarefa que se repete) e nos encontros online (assistente e automação).",
        botao: "Conhecer o curso",
        href: CURSO,
      },
    },
    {
      id: "estrategista",
      nome: "Estrategista",
      min: 12,
      exige: [{ perguntas: ["semana", "prompt"], min: 2 }],
      cor: "#b48cf2",
      frase: "Eu já uso IA com eficiência. Agora quero criar soluções e mudar processos.",
      descricao:
        "Você usa IA em tarefas variadas, sabe montar um bom pedido e tem processos escritos. Pra você, o próximo passo é aplicar IA nos processos do negócio, com assistentes e automações que a equipe inteira usa.",
      mensagem:
        "Seu desafio é transformar a IA numa capacidade do seu negócio: soluções próprias, decisões melhores e resultado que aparece no caixa.",
      missao:
        "Escolha um processo que se repete no seu negócio e desenhe uma solução com IA: o gatilho, os passos, os dados envolvidos, quem confere e como você vai medir.",
      plano: plano(
        "Escolher o processo com mais ganho e menos risco",
        "Diagnóstico com a IA como advogada do diabo e plano de 30 dias",
        "Atendimento e orçamento padronizados, com checklist de revisão",
        "Assistente e automação com ponto de conferência humana",
      ),
      destino: {
        tipo: "curso",
        titulo: "O curso presencial e, depois, consultoria",
        texto:
          "No curso você sai com o documento-base, o diagnóstico e as aplicações do seu negócio revisadas, e monta o assistente e a automação nos encontros online. Se quiser levar IA pra todos os processos da empresa, a gente também conversa sobre consultoria.",
        botao: "Conhecer o curso",
        href: CURSO,
        extraWhatsapp: {
          botao: "Falar sobre consultoria",
          mensagem:
            "Oi! Fiz o Diagnóstico de IA da Ousadia, meu resultado foi Estrategista e quero conversar sobre consultoria de IA pro meu negócio.",
        },
      },
    },
  ],
};
