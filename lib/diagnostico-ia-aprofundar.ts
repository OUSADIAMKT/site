/**
 * Resultado aprofundado do Diagnóstico de IA (pedido de 01/01/2027: "entregar
 * valor antes de querer vender").
 *
 * Tudo aqui é conteúdo fixo, montado a partir das respostas, sem chamar
 * nenhuma IA:
 * - raio-x: o que a nota de cada competência significa pro negócio;
 * - segurança: um cuidado específico pra quem errou as perguntas de dados;
 * - ação de 15 minutos pra hoje, conforme o que a pessoa quer resolver;
 * - 3 prompts prontos, montados com a área do negócio (pergunta 2) e o que
 *   ela quer resolver (pergunta 3);
 * - modelo de POP da tarefa que mais se repete na área, pra quem ainda não
 *   tem passo a passo escrito (pergunta 10).
 *
 * As chaves das perguntas (`segmento`, `objetivo`, `o1`, `k1`, `k2`) e a ordem
 * das opções vêm de `lib/diagnostico-ia.ts`: mudou lá, confira aqui.
 */
import type { Aprofundamento, RespostasPorChave } from "@/lib/diagnostico-area";

/* ------------------------------------------------------------------ *
 * Área do negócio (pergunta "segmento", na ordem das opções)
 * ------------------------------------------------------------------ */

type Segmento = {
  /** O negócio na voz de quem escreve o prompt, com a preposição. */
  de: string;
  pra: string;
  em: string;
  /** Exemplo pra encaixar no prompt. */
  exemplo: string;
  cliente: string;
  produto: string;
  duvidas: string;
  pop: { tarefa: string; quem: string; quando: string; material: string; passos: string[]; conferir: string };
};

const SEGMENTOS: Segmento[] = [
  {
    de: "da minha loja",
    pra: "pra minha loja",
    em: "na minha loja",
    exemplo: "uma loja de [roupas, calçados, variedades…]",
    cliente: "pessoas que passam na frente da loja e que chamam no WhatsApp",
    produto: "o produto que mais sai",
    duvidas: "preço, tamanho ou modelo, entrega e formas de pagamento",
    pop: {
      tarefa: "Atender o cliente no WhatsApp até fechar a venda",
      quem: "Quem estiver no atendimento",
      quando: "Toda mensagem nova, em até 15 minutos no horário da loja",
      material: "WhatsApp Business, respostas prontas, foto e preço dos produtos",
      passos: [
        "Cumprimentar pelo nome e perguntar o que a pessoa procura.",
        "Mandar foto, preço e o que tem disponível (tamanho, cor, modelo).",
        "Tirar a dúvida com a resposta pronta certa e oferecer um item que combina.",
        "Confirmar o pedido por escrito: item, valor, pagamento e entrega ou retirada.",
        "Receber o pagamento e mandar o comprovante de volta.",
        "Marcar a conversa com a etiqueta \"Pedido fechado\".",
      ],
      conferir: "Pedido confirmado por escrito, pagamento recebido e etiqueta aplicada.",
    },
  },
  {
    de: "do meu negócio de comida",
    pra: "pro meu negócio de comida",
    em: "no meu negócio de comida",
    exemplo: "uma [lanchonete, restaurante, açaiteria, delivery…]",
    cliente: "famílias e pessoas que pedem delivery",
    produto: "o prato mais pedido",
    duvidas: "cardápio, horário, taxa de entrega e tempo de preparo",
    pop: {
      tarefa: "Receber e despachar um pedido de delivery",
      quem: "Atendimento e cozinha",
      quando: "Todo pedido que chega pelo WhatsApp ou aplicativo",
      material: "Cardápio com preços, bloco ou planilha de pedidos, embalagens",
      passos: [
        "Confirmar o pedido com o cliente: itens, endereço, forma de pagamento e troco.",
        "Avisar o tempo de preparo e de entrega com a resposta pronta.",
        "Passar o pedido pra cozinha por escrito, com o horário.",
        "Conferir os itens e a embalagem antes de fechar o pacote.",
        "Chamar o entregador e mandar mensagem ao cliente: \"Seu pedido saiu\".",
        "Registrar o pedido como entregue no fim do dia.",
      ],
      conferir: "Itens conferidos na embalagem e cliente avisado da saída.",
    },
  },
  {
    de: "do meu salão ou estúdio",
    pra: "pro meu salão ou estúdio",
    em: "no meu salão ou estúdio",
    exemplo: "um [salão, barbearia, estúdio de unhas ou de estética…]",
    cliente: "pessoas que agendam pelo WhatsApp e pelo Instagram",
    produto: "o serviço mais procurado",
    duvidas: "preço, horários livres, quanto tempo leva e como remarcar",
    pop: {
      tarefa: "Confirmar os agendamentos do dia seguinte",
      quem: "Quem cuida da agenda",
      quando: "Todo dia, no fim da tarde",
      material: "Agenda, WhatsApp Business e a mensagem pronta de confirmação",
      passos: [
        "Abrir a agenda do dia seguinte e listar os horários marcados.",
        "Mandar a mensagem pronta de confirmação pra cada cliente.",
        "Quem não responder até as 20h recebe um lembrete curto.",
        "Quem desmarcar: oferecer dois horários livres na hora.",
        "Preencher os horários vagos com quem está na lista de espera.",
        "Atualizar a agenda e avisar a equipe.",
      ],
      conferir: "Todos os horários do dia seguinte confirmados, remarcados ou preenchidos.",
    },
  },
  {
    de: "do meu consultório ou espaço",
    pra: "pro meu consultório ou espaço",
    em: "no meu consultório ou espaço",
    exemplo: "um [consultório, clínica pequena, estúdio de pilates ou academia…]",
    cliente: "pacientes e alunos",
    produto: "o atendimento mais procurado",
    duvidas: "valores, convênio, horários e o preparo pro atendimento",
    pop: {
      tarefa: "Agendar e confirmar um atendimento",
      quem: "Recepção ou quem cuida da agenda",
      quando: "Todo pedido de agendamento",
      material: "Agenda, respostas prontas e a lista de preparo de cada atendimento",
      passos: [
        "Perguntar o tipo de atendimento e oferecer dois horários.",
        "Informar valor, forma de pagamento e se aceita convênio.",
        "Registrar nome e telefone na agenda (nada de informação de saúde no WhatsApp pessoal).",
        "Mandar a orientação de preparo, se houver.",
        "Confirmar na véspera com a mensagem pronta.",
        "No dia, marcar como atendido ou faltou.",
      ],
      conferir: "Horário confirmado na véspera e orientação de preparo enviada.",
    },
  },
  {
    de: "do meu serviço",
    pra: "pro meu serviço",
    em: "no meu serviço",
    exemplo: "um serviço de [reformas, consultoria, aulas, manutenção…]",
    cliente: "pessoas e empresas que pedem orçamento",
    produto: "o serviço que você mais vende",
    duvidas: "preço, prazo, o que está incluído e forma de pagamento",
    pop: {
      tarefa: "Fazer e enviar um orçamento",
      quem: "Quem atende o cliente",
      quando: "Todo pedido de orçamento, em até 24 horas",
      material: "Modelo de orçamento, tabela de preços e fotos de trabalhos anteriores",
      passos: [
        "Fazer as 5 perguntas-padrão: o que precisa, onde, tamanho, prazo e orçamento disponível.",
        "Pedir foto ou visitar, se o serviço exigir.",
        "Preencher o modelo: o que está incluído, o que não está, prazo e validade.",
        "Conferir o valor na tabela antes de mandar.",
        "Enviar com uma mensagem curta e uma foto de trabalho parecido.",
        "Se não houver resposta em 2 dias, mandar o lembrete pronto.",
      ],
      conferir: "Orçamento com valor conferido, prazo e validade, enviado em até 24 horas.",
    },
  },
  {
    de: "da minha produção",
    pra: "pra minha produção",
    em: "na minha produção",
    exemplo: "uma produção de [açaí, cacau, peixe, farinha, hortaliças…]",
    cliente: "compradores, feirantes e mercados da região",
    produto: "o produto da safra",
    duvidas: "preço por quilo ou saca, quantidade disponível, dia de entrega e frete",
    pop: {
      tarefa: "Registrar e entregar um pedido da produção",
      quem: "Quem vende e quem entrega",
      quando: "Todo pedido de comprador",
      material: "Caderno ou planilha de pedidos, balança e tabela de preços",
      passos: [
        "Anotar o pedido: comprador, produto, quantidade, preço e dia de entrega.",
        "Confirmar com o comprador por mensagem escrita.",
        "Separar e pesar o produto no dia combinado.",
        "Entregar e pedir que o comprador confira a quantidade.",
        "Receber o pagamento e anotar como pago.",
        "No fim da semana, somar o que foi vendido e o que ficou a receber.",
      ],
      conferir: "Pedido anotado, quantidade conferida na entrega e pagamento registrado.",
    },
  },
  {
    de: "do meu negócio",
    pra: "pro meu negócio",
    em: "no meu negócio",
    exemplo: "[descreva o seu negócio em uma frase]",
    cliente: "[descreva quem compra de você]",
    produto: "o que você mais vende",
    duvidas: "preço, prazo e forma de pagamento",
    pop: {
      tarefa: "Atender o cliente no WhatsApp até fechar a venda",
      quem: "Quem estiver no atendimento",
      quando: "Toda mensagem nova, em até 15 minutos no horário de funcionamento",
      material: "WhatsApp Business e respostas prontas",
      passos: [
        "Cumprimentar pelo nome e perguntar como pode ajudar.",
        "Responder a dúvida com a resposta pronta certa.",
        "Passar valor, prazo e forma de pagamento por escrito.",
        "Confirmar o pedido ou o agendamento.",
        "Receber o pagamento e mandar o comprovante.",
        "Marcar a conversa com a etiqueta certa.",
      ],
      conferir: "Pedido confirmado por escrito e etiqueta aplicada.",
    },
  },
];

/* ------------------------------------------------------------------ *
 * O que quer resolver (pergunta "objetivo", na ordem das opções)
 * ------------------------------------------------------------------ */

type Dor = {
  acao: string[];
  prompts: (s: Segmento) => { titulo: string; texto: string }[];
};

const DORES: Dor[] = [
  // Postar com frequência sem perder horas
  {
    acao: [
      "Minutos 0 a 5: cole o primeiro prompt abaixo numa IA gratuita.",
      "Minutos 5 a 10: escolha as 5 ideias que têm a cara do seu negócio.",
      "Minutos 10 a 15: peça a legenda da primeira e poste hoje.",
    ],
    prompts: (s) => [
      {
        titulo: "30 ideias de post",
        texto: `Tenho ${s.exemplo} em [sua cidade]. Meus clientes são ${s.cliente}. Dê 30 ideias de post pro Instagram: 10 que ensinam algo, 10 de bastidores e 10 divertidas. Evite ideias que serviriam pra qualquer negócio.`,
      },
      {
        titulo: "Calendário do mês",
        texto: `Com estas 5 ideias: [cole as ideias], monte um calendário de 4 semanas ${s.pra}, com 3 posts por semana. Em tabela: dia, formato (foto, carrossel ou vídeo curto), ideia e chamada pro WhatsApp.`,
      },
      {
        titulo: "Roteiro de vídeo curto",
        texto: `Escreva um roteiro de vídeo de 30 segundos sobre ${s.produto} ${s.de}. Comece com uma frase que prenda nos 3 primeiros segundos, mostre isso na prática e termine convidando pra chamar no WhatsApp. Diga o que aparece na tela em cada parte.`,
      },
    ],
  },
  // Responder clientes no WhatsApp mais rápido
  {
    acao: [
      "Minutos 0 a 5: olhe o WhatsApp e anote as 5 perguntas que mais chegam.",
      "Minutos 5 a 10: cole o primeiro prompt abaixo com essas perguntas.",
      "Minutos 10 a 15: salve as respostas como respostas rápidas no WhatsApp Business.",
    ],
    prompts: (s) => [
      {
        titulo: "Respostas prontas",
        texto: `Tenho ${s.exemplo}. As perguntas que mais recebo são sobre ${s.duvidas}. Escreva uma resposta pronta de até 3 linhas pra cada uma, em tom cordial e próximo. Onde houver preço, prazo ou garantia, escreva [preencher] em vez de inventar.`,
      },
      {
        titulo: "Mensagem de boas-vindas",
        texto: `Escreva 3 versões de mensagem automática de boas-vindas pro WhatsApp Business ${s.de}, com até 2 linhas cada, que já perguntem o que a pessoa procura e digam o horário de atendimento: [seu horário].`,
      },
      {
        titulo: "Roteiro de atendimento",
        texto: `Monte um roteiro de atendimento no WhatsApp ${s.pra}, do primeiro "oi" até o pedido fechado, em 6 passos numerados. Pra cada passo, diga o que falar e o que não esquecer de perguntar.`,
      },
    ],
  },
  // Fazer orçamento e proposta em minutos
  {
    acao: [
      "Minutos 0 a 5: pegue o último orçamento que você mandou.",
      "Minutos 5 a 10: cole o primeiro prompt abaixo e monte o seu modelo.",
      "Minutos 10 a 15: preencha os valores e salve o modelo nas notas do celular.",
    ],
    prompts: (s) => [
      {
        titulo: "Modelo de orçamento",
        texto: `Tenho ${s.exemplo}. Monte um modelo de orçamento pro WhatsApp com: o que está incluído, o que não está, prazo, forma de pagamento e validade de 7 dias. Deixe [preço] e [prazo] pra eu preencher e não invente valores.`,
      },
      {
        titulo: "Perguntas antes do orçamento",
        texto: `Quais são as 5 perguntas que eu devo fazer ao cliente antes de passar o preço ${s.em}? Quero mensagens curtas, pra mandar no WhatsApp.`,
      },
      {
        titulo: "Resposta ao \"tá caro\"",
        texto: `Um cliente ${s.de} disse que o orçamento ficou caro. Escreva 3 respostas curtas e educadas que expliquem o valor sem dar desconto de cara, e uma opção mais simples pra oferecer. Não invente números.`,
      },
    ],
  },
  // Organizar a rotina e as tarefas da semana
  {
    acao: [
      "Minutos 0 a 5: escreva tudo o que está pendente, sem ordem.",
      "Minutos 5 a 10: cole a lista no primeiro prompt abaixo.",
      "Minutos 10 a 15: passe os 3 blocos de amanhã pra agenda do celular.",
    ],
    prompts: (s) => [
      {
        titulo: "Prioridades da semana",
        texto: `Esta é a lista de pendências ${s.de}: [cole a lista]. Classifique em urgente e importante, em tabela, e distribua o que é importante nos meus horários livres: [seus horários]. No máximo 3 blocos por dia.`,
      },
      {
        titulo: "Rotina fixa",
        texto: `Monte uma rotina semanal pra quem toca ${s.exemplo}: atendimento, compras ou estoque, conteúdo, financeiro e descanso. Em tabela, de segunda a sábado, com blocos de no máximo 2 horas.`,
      },
      {
        titulo: "Mensagem difícil",
        texto: `Preciso mandar esta mensagem pra [um cliente, fornecedor ou alguém da equipe] ${s.de}: [o que você quer dizer]. Escreva 2 versões, uma mais direta e uma mais gentil, com até 5 linhas cada.`,
      },
    ],
  },
  // Colocar no papel o passo a passo da equipe (POP)
  {
    acao: [
      "Minutos 0 a 5: escolha a tarefa que mais se repete no seu negócio.",
      "Minutos 5 a 10: grave um áudio explicando como você faz e transcreva, ou escreva do seu jeito.",
      "Minutos 10 a 15: cole no primeiro prompt abaixo e imprima o POP que sair.",
    ],
    prompts: (s) => [
      {
        titulo: "POP a partir da sua explicação",
        texto: `Vou explicar como fazemos [a tarefa] ${s.em}: [explique do seu jeito]. Transforme isso num POP (procedimento operacional padrão) com objetivo, quem faz, quando, material, passo a passo numerado e o que conferir no fim. Onde faltar informação, escreva [preencher].`,
      },
      {
        titulo: "Lista das tarefas que pedem POP",
        texto: `Liste as 10 tarefas que mais se repetem em ${s.exemplo} e diga quais 3 deveriam ter POP primeiro, pensando em quais erros custam mais caro ou irritam mais o cliente.`,
      },
      {
        titulo: "Lista de conferência",
        texto: `Com este POP: [cole o POP], crie uma lista de conferência de no máximo 8 itens pra equipe ${s.de} marcar no dia a dia, com linguagem simples.`,
      },
    ],
  },
  // Vender mais e atrair clientes novos
  {
    acao: [
      "Minutos 0 a 5: liste 5 clientes que compraram e sumiram.",
      "Minutos 5 a 10: cole o segundo prompt abaixo e escolha a melhor mensagem.",
      "Minutos 10 a 15: mande pros 5 hoje, do seu WhatsApp.",
    ],
    prompts: (s) => [
      {
        titulo: "Campanha de 2 semanas",
        texto: `Tenho ${s.exemplo} em [sua cidade]. Meus clientes são ${s.cliente}. Planeje uma campanha de 2 semanas pra vender mais, começando por ${s.produto}: o que postar, o que mandar no WhatsApp e como eu vou saber se funcionou. Sem gastar com anúncio.`,
      },
      {
        titulo: "Chamar de volta quem sumiu",
        texto: `Escreva 3 mensagens curtas pra chamar de volta clientes ${s.de} que compraram há mais de 2 meses e não voltaram. Tom próximo, sem parecer cobrança, com um motivo pra voltar esta semana.`,
      },
      {
        titulo: "O que o cliente pergunta antes de comprar",
        texto: `Quais são as 10 dúvidas e medos mais comuns de ${s.cliente} antes de comprar ${s.produto}? Pra cada uma, sugira um post curto que responda.`,
      },
    ],
  },
  // Criar uma automação ou um assistente
  {
    acao: [
      "Minutos 0 a 5: anote 5 tarefas repetitivas do seu dia.",
      "Minutos 5 a 10: cole o primeiro prompt abaixo e escolha a melhor candidata.",
      "Minutos 10 a 15: escreva o passo a passo dela antes de pensar em ferramenta.",
    ],
    prompts: (s) => [
      {
        titulo: "O que dá pra automatizar",
        texto: `Estas são tarefas repetitivas ${s.de}: [lista]. Pra cada uma, avalie se é frequente, se segue os mesmos passos, se os dados já são digitais e se o erro é barato. Sugira como automatizar as 2 melhores com ferramentas gratuitas e sem código.`,
      },
      {
        titulo: "Instruções de um assistente",
        texto: `Escreva as instruções fixas de um assistente de IA que atende os clientes ${s.de}. Ele deve responder sobre ${s.duvidas}, nunca inventar preço (escrever [consultar]) e passar pra um humano quando o cliente reclamar.`,
      },
      {
        titulo: "Desenho do fluxo",
        texto: `Quero automatizar [a tarefa] ${s.em}. Desenhe o fluxo em passos: o que dispara, o que acontece em cada etapa, que dados entram, quem confere e o que fazer quando der erro.`,
      },
    ],
  },
];

/* ------------------------------------------------------------------ *
 * Raio-x por competência
 * ------------------------------------------------------------------ */

const RAIOX: Record<string, { nome: string; baixo: string; medio: string; alto: string }> = {
  experiencia: {
    nome: "Experiência e uso",
    baixo:
      "Hoje a IA quase não entra no seu negócio: todo texto, resposta e ideia ainda sai da sua cabeça, do zero. O primeiro ganho é pequeno e rápido: uma tarefa só, feita com IA toda semana.",
    medio:
      "Você já usa, mas de vez em quando, e o negócio ainda não sente a diferença porque o uso não é fixo. Escolha 1 ou 2 tarefas da semana e faça sempre com IA.",
    alto:
      "A IA já faz parte da sua rotina. O próximo ganho não está em usar mais, e sim em usar sempre do mesmo jeito: guardar os pedidos que funcionam e, se tiver equipe, ensinar o mesmo jeito a ela.",
  },
  comunicacao: {
    nome: "Comunicação com a IA",
    baixo:
      "Seus pedidos ainda saem vagos, e pedido genérico traz resposta genérica. Quem diz o negócio, a cidade, o cliente e o formato recebe um texto que dá pra usar.",
    medio:
      "Você já dá contexto, mas ajusta pouco. A resposta boa costuma vir na segunda mensagem: peça cortes, tom e exemplos do seu negócio.",
    alto:
      "Você sabe conduzir a IA. Guarde os seus melhores pedidos numa nota do celular: eles são um ativo do negócio.",
  },
  critico: {
    nome: "Senso crítico e segurança",
    baixo:
      "Aqui está o maior risco: a IA erra com toda a confiança, e dado de cliente colado numa IA gratuita sai do seu controle. Antes de usar mais, siga o cuidado de segurança abaixo.",
    medio:
      "Você desconfia, mas nem sempre confere onde devia. Número, lei e preço: sempre na fonte oficial antes de mandar pro cliente.",
    alto:
      "Você confere e protege dados. Se tiver equipe, vale escrever essa regra pra ela não depender só de você.",
  },
  processos: {
    nome: "Processos do negócio",
    baixo:
      "O negócio depende de você pra funcionar, e IA sem processo só acelera a bagunça. Primeiro vem o passo a passo das tarefas que se repetem: tem um modelo de POP pronto mais abaixo.",
    medio:
      "Parte das tarefas já tem um jeito combinado. Falta escrever as que ainda estão só na cabeça e guardar as respostas prontas num lugar que todo mundo acha.",
    alto:
      "Você tem processo escrito, o que é raro. É aí que a IA rende mais: com POP pronto, dá pra criar um assistente que segue o seu jeito de fazer.",
  },
};

function faixa(pct: number) {
  return pct < 34 ? "baixo" : pct < 67 ? "medio" : "alto";
}

/* ------------------------------------------------------------------ *
 * Montagem
 * ------------------------------------------------------------------ */

export function aprofundarIA(
  r: RespostasPorChave,
  dims: { key: string; pct: number }[],
): Aprofundamento {
  const seg = SEGMENTOS[r.segmento?.idx ?? SEGMENTOS.length - 1] ?? SEGMENTOS[SEGMENTOS.length - 1];
  const dor = DORES[r.objetivo?.idx ?? 0] ?? DORES[0];

  const raiox = dims
    .filter((d) => RAIOX[d.key])
    .map((d) => {
      const f = faixa(d.pct);
      return {
        titulo: RAIOX[d.key].nome,
        nota: `${d.pct}%`,
        nivel: f === "baixo" ? "Ponto de atenção" : f === "medio" ? "Em construção" : "Ponto forte",
        texto: RAIOX[d.key][f],
      };
    });

  // Segurança: específico pra quem errou as perguntas de dados.
  const colouDados = (r.k2?.pts ?? 3) <= 1;
  const confiouNaIA = (r.k1?.pts ?? 3) <= 1;
  let seguranca: Aprofundamento["seguranca"];
  if (colouDados || confiouNaIA) {
    const passos: string[] = [];
    if (colouDados) {
      passos.push(
        "Nunca cole nome, telefone, CPF, endereço ou informação de saúde de cliente numa IA gratuita. Troque por \"Cliente A\" antes de colar.",
        "Pela LGPD, o seu negócio responde pelos dados dos clientes que ele coleta e repassa, inclusive pra uma IA.",
      );
    }
    if (confiouNaIA) {
      passos.push(
        "Preço, lei, prazo e número: confira sempre num site oficial antes de mandar pro cliente. A IA escreve bem até quando está errada.",
      );
    }
    passos.push("Use a IA pra rascunhar. Quem decide e quem manda é você.");
    seguranca = {
      titulo: "Um cuidado antes de tudo",
      texto: colouDados
        ? "Na pergunta sobre dados, você colaria informação de cliente numa IA gratuita. Isso é o que mais expõe um negócio hoje."
        : "Na pergunta sobre a LGPD, você usaria a resposta da IA sem conferir. Ela estava errada de propósito: a lei é de 2018 e quem fiscaliza é a ANPD.",
      passos,
    };
  }

  // POP: pra quem ainda não tem passo a passo escrito (pergunta o1 com 0 ou 1 ponto).
  const semPOP = (r.o1?.pts ?? 3) <= 1;
  const pop: Aprofundamento["pop"] = semPOP
    ? {
        titulo: `POP: ${seg.pop.tarefa}`,
        intro:
          "Um POP (procedimento operacional padrão) é o passo a passo de uma tarefa, escrito de um jeito que qualquer pessoa da equipe consiga seguir. Este é um modelo pra você ajustar, imprimir e colar perto de quem faz a tarefa.",
        linhas: [
          { rotulo: "Objetivo", texto: `${seg.pop.tarefa} sempre do mesmo jeito, sem depender de você.` },
          { rotulo: "Quem faz", texto: seg.pop.quem },
          { rotulo: "Quando", texto: seg.pop.quando },
          { rotulo: "Material", texto: seg.pop.material },
        ],
        passos: seg.pop.passos,
        conferir: seg.pop.conferir,
        comando: `Este é o POP de "${seg.pop.tarefa}" ${seg.em}: [cole o POP]. Ajuste os passos pro jeito que a gente faz: [explique o que é diferente]. Mantenha no máximo 8 passos, em linguagem simples, e diga o que conferir no fim.`,
      }
    : undefined;

  return {
    raiox,
    seguranca,
    acao: { titulo: "Sua ação de 15 minutos pra hoje", passos: dor.acao },
    prompts: dor.prompts(seg),
    pop,
  };
}
