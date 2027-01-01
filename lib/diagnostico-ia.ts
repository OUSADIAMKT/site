/**
 * Diagnóstico de IA da Ousadia (`/diagnostico/ia`).
 *
 * Versão 3 (01/01/2027), pedida pelo usuário para o curso presencial
 * "Primeiros Passos de IA para Empreendedores" (sábado 30 e domingo
 * 31/01/2027, das 9h ao meio-dia, mais 4h online):
 * - 12 perguntas. 3 sem ponto sobre o negócio (se tem negócio e o tamanho,
 *   o segmento e o que mais quer resolver hoje), 8 com ponto em 4
 *   competências e 1 sem ponto sobre a dificuldade.
 * - A competência "Produtividade" deu lugar a "Processos do negócio": as
 *   perguntas medem se as tarefas têm passo a passo escrito (POP, processo
 *   operacional padrão) e se o atendimento tem respostas prontas. IA acelera
 *   processo, não cria processo.
 * - Negócio e segmento viram colunas próprias (`negocio`, `segmento`) na
 *   planilha e no CRM, pra montar a turma. O que a pessoa quer resolver segue
 *   na coluna `objetivo`.
 * - O resultado leva todos os níveis ao curso presencial. O plano deixou de
 *   ser de 4 semanas: é o caminho no curso (antes, sábado, domingo, online).
 *   O Estrategista ganha um segundo botão pra conversar sobre consultoria.
 *
 * Conteúdo amarrado à página do curso (`app/escola/ia-para-iniciantes`) e ao
 * PPC (`lib/PPC/PPC - IA Para Iniciantes.md`): o exemplo da LGPD é o da aula
 * 1.2 e o pedido da açaiteria segue o Método RECEITA.
 *
 * Planilha: `docs/apps-script/diagnostico-ia-google-sheets.gs` (versão 4,
 * grava numa aba nova, "IA 2027", com as colunas novas).
 */
import type { DiagnosticoArea } from "@/lib/diagnostico-area";
import { SHEET_ENDPOINT_DIAGNOSTICO_IA } from "@/lib/site";

const CURSO = "/escola/ia-para-iniciantes";

const SEM_NEGOCIO =
  "O curso usa o seu negócio como exemplo em cada exercício. Se você ainda não tem um, leve o negócio onde trabalha, o de alguém da família ou a ideia que você quer tirar do papel.";

export const DIAGNOSTICO_IA: DiagnosticoArea = {
  teste: "ia",
  endpoint: SHEET_ENDPOINT_DIAGNOSTICO_IA,
  nome: "Diagnóstico de IA da Ousadia",
  rotuloResultado: "o nível de IA do seu negócio",
  intro:
    "Responda 12 perguntas e descubra como a Inteligência Artificial pode trabalhar no seu negócio: o que você já faz, o quanto seus processos estão prontos pra IA e por onde começar. Algumas perguntas são situações do dia a dia: não tem pegadinha, responda o que você faria.",
  dado: {
    texto:
      "Em 2025, 32% dos usuários de internet no Brasil, cerca de 50 milhões de pessoas, já tinham usado IA generativa.",
    fonte: "TIC Domicílios 2025, Cetic.br",
    href: "https://cetic.br/pt/noticia/50-milhoes-de-brasileiros-ja-usam-ia-mas-potenciais-beneficios-continuam-limitados-as-camadas-de-maior-renda-e-escolaridade/",
  },
  comoFunciona: [
    {
      k: "01",
      t: "12 perguntas",
      d: "Sobre o seu negócio, o seu uso de IA e algumas situações práticas. Leva uns 5 minutos.",
    },
    {
      k: "02",
      t: "Seu painel",
      d: "Seu nível, um gráfico das 4 competências e o que mais trava o seu negócio.",
    },
    {
      k: "03",
      t: "Seu caminho",
      d: "Uma missão pra fazer hoje e o que resolver em cada encontro do curso.",
    },
  ],
  textoBotaoInicio: "Quero fazer o diagnóstico",
  textoCaptura:
    "Com esses dados a gente entende quem está chegando na IA e prepara o curso pro seu tipo de negócio. O resultado aparece aqui na hora.",
  textoConsentimento: "conteúdos sobre IA e sobre o curso",
  tituloResumo: "Seu ponto de partida no curso",
  tituloPlano: "Seu caminho no curso",
  aprofundamento: "ia",
  duracao: "~5 minutos",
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
      key: "critico",
      nome: "Senso crítico e segurança",
      curto: "Senso crítico",
      prioridade:
        "Conferir fatos, números e leis na fonte original e nunca colar dados pessoais seus ou de clientes.",
    },
    {
      key: "processos",
      nome: "Processos do negócio",
      curto: "Processos",
      prioridade:
        "Escrever o passo a passo (POP) das 3 tarefas que mais se repetem antes de pedir pra IA automatizar qualquer coisa. IA acelera processo, não cria processo.",
    },
  ],
  perguntas: [
    /* ---------------- Seu negócio (sem ponto) ---------------- */
    {
      key: "negocio",
      pontua: false,
      campo: "negocio",
      rotuloResumo: "Seu negócio",
      fixa: true,
      tema: "Seu negócio",
      titulo: "Qual destas frases descreve você hoje?",
      dica: "As 3 primeiras perguntas não valem ponto: servem pra preparar o curso pro seu negócio.",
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
      key: "objetivo",
      pontua: false,
      papel: "objetivo",
      fixa: true,
      tema: "O que resolver",
      titulo: "Se a IA pudesse resolver uma coisa no seu negócio hoje, qual seria?",
      dica: "Escolha a que mais pesa no seu dia a dia.",
      opcoes: [
        {
          lab: "Postar com frequência sem perder horas",
          noCurso:
            "O curso não é de criação de conteúdo, mas no sábado (30/01) você monta o documento-base do seu negócio, que deixa qualquer pedido de post no jeito do seu negócio.",
          oportunidades: [
            "Ter 30 ideias de conteúdo e escolher as 5 que têm a cara do seu negócio.",
            "Transformar uma história real do negócio em roteiro de vídeo curto.",
            "Planejar o mês inteiro numa tarde.",
          ],
          comando:
            "Tenho [seu negócio] em [sua cidade], pra [seu público]. Dê 30 ideias de conteúdo pro Instagram: 10 informativas, 10 de bastidores e 10 divertidas. Evite ideias que serviriam pra qualquer negócio.",
        },
        {
          lab: "Responder clientes no WhatsApp mais rápido",
          noCurso:
            "No domingo (31/01) você escreve as respostas prontas pro que o cliente mais pergunta e um roteiro de atendimento.",
          oportunidades: [
            "Respostas prontas pras 10 perguntas que você mais recebe.",
            "Um roteiro de atendimento que qualquer pessoa da equipe consegue seguir.",
            "Etiquetas e respostas rápidas no WhatsApp Business.",
          ],
          comando:
            "Estas são as perguntas que mais recebo no meu negócio: [lista]. Escreva respostas de até 3 linhas pro WhatsApp, em tom cordial. Onde houver preço, prazo ou garantia, escreva [preencher] em vez de inventar.",
        },
        {
          lab: "Fazer orçamento e proposta em minutos",
          noCurso:
            "No domingo (31/01) você monta o seu modelo de orçamento e proposta com a IA e testa com um pedido real.",
          oportunidades: [
            "Um modelo de orçamento com o que entra, o que fica de fora e o prazo.",
            "Propostas claras, com valor e prazo conferidos por você.",
            "Respostas prontas pras objeções de preço.",
          ],
          comando:
            "Tenho [seu negócio]. Monte um modelo de orçamento pro WhatsApp com: o que está incluído, o que não está, prazo, forma de pagamento e validade. Deixe [preço] e [prazo] pra eu preencher e não invente valores.",
        },
        {
          lab: "Organizar a rotina e as tarefas da semana",
          noCurso:
            "No domingo (31/01) você sai com o plano da semana do seu negócio numa página só.",
          oportunidades: [
            "Transformar a lista de pendências numa agenda com prioridades.",
            "Escrever mensagens difíceis em minutos, no tom certo.",
            "Resumir documentos longos pra quem tem pressa.",
          ],
          comando:
            "Esta é a minha lista de pendências da semana: [cole a lista]. Classifique em urgente e importante, em tabela, e distribua o que é importante nos meus horários livres: [seus horários]. No máximo 3 blocos por dia.",
        },
        {
          lab: "Colocar no papel o passo a passo da equipe (POP)",
          noCurso:
            "No sábado (30/01), com o Método RECEITA, você pode usar um dos seus prompts pra escrever o primeiro POP do seu negócio.",
          oportunidades: [
            "Escrever o POP das 3 tarefas que mais se repetem.",
            "Transformar um áudio explicando a tarefa num passo a passo organizado.",
            "Fazer uma lista de conferência pra equipe seguir no dia a dia.",
          ],
          comando:
            "Vou explicar como fazemos [tarefa] no meu negócio: [explique do seu jeito]. Transforme isso num POP (procedimento operacional padrão) com objetivo, quem faz, material, passo a passo numerado e o que conferir no fim. Onde faltar informação, escreva [preencher].",
        },
        {
          lab: "Vender mais e atrair clientes novos",
          noCurso:
            "No sábado (30/01) a IA faz o diagnóstico do seu negócio com você, e no domingo (31/01) você leva a IA pro atendimento e pro orçamento.",
          oportunidades: [
            "Entender o que o seu cliente pergunta antes de comprar.",
            "Planejar uma campanha de 2 semanas com objetivo e forma de medir.",
            "Chamar de volta quem pediu orçamento e sumiu.",
          ],
          comando:
            "Tenho [seu negócio] em [sua cidade]. Planeje uma campanha de 2 semanas pra [objetivo, ex.: vender mais no fim de semana], com o que postar, o que mandar no WhatsApp e como eu vou saber se funcionou.",
        },
        {
          lab: "Criar uma automação ou um assistente",
          noCurso:
            "Na parte online você monta uma automação simples ou um assistente personalizado, sem código.",
          oportunidades: [
            "Criar um assistente com instruções fixas pra uma tarefa só.",
            "Ligar um formulário a uma planilha e a um aviso por e-mail, sem programar.",
            "Desenhar o fluxo antes: gatilho, passos, dados e quem confere.",
          ],
          comando:
            "Estas são tarefas repetitivas do meu negócio: [lista]. Para cada uma, avalie se é frequente, se segue os mesmos passos, se os dados já são digitais e se o erro é barato. Sugira como automatizar as 2 melhores com ferramentas gratuitas e sem código.",
        },
      ],
    },

    /* ---------------- Experiência e uso ---------------- */
    {
      key: "e1",
      dim: "experiencia",
      tema: "Experiência",
      titulo: "Qual destas frases descreve melhor a sua experiência com IA hoje?",
      opcoes: [
        { lab: "Nunca usei ou testei só uma vez", pts: 0 },
        { lab: "Uso de vez em quando, por curiosidade", pts: 1 },
        { lab: "Uso toda semana pra estudar ou trabalhar", pts: 2 },
        { lab: "Uso todo dia, em tarefas bem diferentes", pts: 3 },
      ],
    },
    {
      key: "e2",
      dim: "experiencia",
      tema: "Experiência",
      titulo: "Como a IA entra na rotina do seu negócio ou trabalho?",
      opcoes: [
        { lab: "Ainda não faz parte da minha rotina", pts: 0 },
        { lab: "Uso quando lembro ou quando aperta o prazo", pts: 1 },
        { lab: "Uso nas tarefas que repito toda semana", pts: 2 },
        { lab: "Tenho um jeito fixo de usar e reviso tudo", pts: 3 },
      ],
    },

    /* ---------------- Comunicação com a IA ---------------- */
    {
      key: "c1",
      dim: "comunicacao",
      tema: "Comunicação",
      titulo:
        "Você quer ideias de post pra uma açaiteria. Qual destes pedidos dá a melhor resposta?",
      dica: "Leia os quatro com calma. Não precisa ter usado IA pra responder.",
      opcoes: [
        {
          lab: "“Você é o maior gênio do marketing do mundo. Crie posts incríveis e virais de açaí que façam todo mundo comprar.”",
          pts: 1,
        },
        {
          lab: "“Faça vários posts sobre açaí pro Instagram da minha loja, bem criativos, modernos, bonitos e chamativos, por favor.”",
          pts: 0,
        },
        {
          lab: "“Tenho uma açaiteria em Altamira (PA). Crie 5 ideias de post pro Instagram que façam famílias pedirem no fim de semana.”",
          pts: 2,
        },
        {
          lab: "“Tenho uma açaiteria em Altamira (PA). Quero 5 ideias de post pra atrair famílias, em tabela: ideia, legenda e foto.”",
          pts: 3,
        },
      ],
    },
    {
      key: "c2",
      dim: "comunicacao",
      tema: "Comunicação",
      titulo:
        "A resposta da IA veio genérica e comprida demais. Qual destes pedidos de ajuste funciona melhor?",
      opcoes: [
        { lab: "“Não ficou bom. Melhore a resposta e tente de novo.”", pts: 0 },
        { lab: "“Faça outra vez, mais criativo e mais profissional.”", pts: 1 },
        { lab: "“Deixe mais curto e use uma linguagem mais simples.”", pts: 2 },
        { lab: "“Corte pra 3 linhas, tire o tom formal e cite o bairro.”", pts: 3 },
      ],
    },

    /* ---------------- Senso crítico e segurança ---------------- */
    {
      key: "k1",
      dim: "critico",
      tema: "Senso crítico",
      titulo: "Você perguntou sobre proteção de dados e a IA respondeu isto. O que você faz?",
      contexto: {
        rotulo: "Resposta da IA",
        texto:
          "“A LGPD foi aprovada em 2005, e quem fiscaliza o cumprimento dela no Brasil é o Procon.”",
      },
      opcoes: [
        { lab: "Uso a informação: ela veio clara e segura", pts: 0 },
        { lab: "Pergunto pra própria IA se ela tem certeza", pts: 1 },
        { lab: "Confiro num site oficial antes de usar", pts: 2 },
        { lab: "Desconfio: a lei é de 2018 e quem fiscaliza é a ANPD", pts: 3 },
      ],
    },
    {
      key: "k2",
      dim: "critico",
      tema: "Segurança",
      titulo: "Qual destes você colaria numa IA gratuita pra pedir um resumo?",
      opcoes: [
        { lab: "A lista de clientes da loja, com nome e telefone", pts: 0 },
        { lab: "A ficha de saúde de um cliente, pra entender melhor", pts: 0 },
        { lab: "O e-mail de um cliente, apagando só o telefone", pts: 1 },
        { lab: "Um edital público baixado do site da prefeitura", pts: 3 },
      ],
    },

    /* ---------------- Processos do negócio ---------------- */
    {
      key: "o1",
      dim: "processos",
      tema: "Processos",
      titulo: "Se você ficasse uma semana fora, como as tarefas do dia a dia seriam feitas?",
      dica: "Pense em atender cliente, fazer pedido, fechar o caixa, postar.",
      opcoes: [
        { lab: "Parariam: quase tudo depende de mim", pts: 0 },
        { lab: "Alguém faria do jeito que lembra", pts: 1 },
        { lab: "Algumas tarefas têm passo a passo escrito", pts: 2 },
        { lab: "As principais têm POP escrito e atualizado", pts: 3 },
      ],
    },
    {
      key: "o2",
      dim: "processos",
      tema: "Processos",
      titulo: "Como você responde às perguntas que todo cliente faz?",
      opcoes: [
        { lab: "Respondo cada uma na hora, do zero", pts: 0 },
        { lab: "Copio de uma conversa antiga", pts: 1 },
        { lab: "Tenho respostas prontas salvas no celular", pts: 2 },
        { lab: "Tenho respostas prontas e um roteiro de atendimento", pts: 3 },
      ],
    },

    /* ---------------- Dificuldade (sem ponto) ---------------- */
    {
      key: "dificuldade",
      pontua: false,
      papel: "dificuldade",
      tema: "Sua dificuldade",
      titulo: "O que mais te atrapalha a usar IA no seu negócio hoje?",
      dica: "Esta não vale ponto: serve pra montar o seu resultado.",
      opcoes: [
        {
          lab: "Tenho medo de não conseguir aprender",
          leitura:
            "Esse medo é comum e quase nunca é falta de capacidade: é falta de um primeiro passo pequeno e bem guiado. Ninguém aqui precisa saber programar, e a primeira conversa com uma IA leva cinco minutos.",
        },
        {
          lab: "Não sei por onde começar",
          leitura:
            "Começar é escolher uma ferramenta só e uma tarefa do seu negócio, real. O resto vem na prática: é por isso que a sua missão abaixo é pra hoje.",
        },
        {
          lab: "Conheço ferramentas, mas uso mal",
          leitura:
            "O problema raramente é a ferramenta: é o pedido. Quando você dá contexto, objetivo e formato, a mesma IA entrega uma resposta muito melhor.",
        },
        {
          lab: "Não tenho tempo pra aprender",
          leitura:
            "É por isso que o curso cabe em duas manhãs: você aprende fazendo as tarefas do seu próprio negócio e volta pra casa com elas prontas.",
        },
        {
          lab: "Minha equipe não ia saber usar",
          leitura:
            "Equipe usa IA quando existe um jeito combinado de fazer. Por isso o passo a passo escrito (POP) vem antes: com ele, a IA vira ferramenta de todo mundo, não só sua.",
        },
        {
          lab: "Não sei se vale o investimento",
          leitura:
            "A conta é de tempo: escolha uma tarefa que se repete, meça quanto leva hoje e quanto leva com IA. Os planos gratuitos já bastam pra começar.",
        },
        {
          lab: "Nada me atrapalha no momento",
          leitura:
            "Ótimo momento pra evoluir com método: o seu painel mostra onde está a maior margem de crescimento.",
        },
      ],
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
        "Abra uma IA no celular (ChatGPT, Gemini, Claude ou Copilot), cole o comando abaixo e peça pelo menos um ajuste na resposta.",
      plano: [
        { semana: "Antes do curso", foco: "Fazer a missão de hoje e anotar 3 tarefas que se repetem no seu negócio", onde: "Em casa" },
        { semana: "Sábado 30/01", foco: "O que é IA, onde ela erra e como pedir com o Método RECEITA", onde: "Presencial 1 · 9h ao meio-dia" },
        { semana: "Domingo 31/01", foco: "Respostas do WhatsApp, orçamento e a tarefa que se repete no seu negócio", onde: "Presencial 2 · 9h ao meio-dia" },
        { semana: "Online", foco: "Revisar o seu kit com calma antes de usar com cliente", onde: "4h online" },
      ],
      destino: {
        tipo: "curso",
        titulo: "Primeiros Passos de IA para Empreendedores",
        texto:
          "O curso foi feito pra quem está exatamente onde você está: duas manhãs presenciais, sábado 30 e domingo 31/01, das 9h ao meio-dia, mais 4h online. Sem programação, só com planos gratuitos, começando do zero no sábado.",
        botao: "Conhecer o curso",
        href: CURSO,
      },
    },
    {
      id: "explorador",
      nome: "Explorador",
      min: 7,
      cor: "#f08a24",
      frase: "Eu já uso IA, mas sinto que poderia aproveitar muito mais.",
      descricao:
        "Você usa IA, mas de forma solta: perguntas simples, textos rápidos, respostas que às vezes saem genéricas. Usar com frequência não é o mesmo que usar bem, e o que falta agora é método aplicado ao seu negócio.",
      mensagem:
        "Você já abriu a porta. Agora é aprender a conduzir a IA pra ter respostas melhores e resultados que se repetem no seu negócio.",
      missao:
        "Pegue uma tarefa real desta semana e reescreva o seu pedido com contexto, objetivo, formato e um exemplo. Compare com a resposta que você teria do jeito antigo.",
      plano: [
        { semana: "Antes do curso", foco: "Guardar os 3 pedidos que você mais faz pra IA hoje", onde: "Em casa" },
        { semana: "Sábado 30/01", foco: "Os 7 ingredientes de um bom pedido (RECEITA) e 10 prompts testados no seu negócio", onde: "Presencial 1 · 9h ao meio-dia" },
        { semana: "Domingo 31/01", foco: "Atendimento, orçamento e a tarefa que se repete, com IA: o seu ponto de virada", onde: "Presencial 2 · 9h ao meio-dia" },
        { semana: "Online", foco: "Sua primeira automação simples, sem código", onde: "4h online" },
      ],
      destino: {
        tipo: "curso",
        titulo: "Primeiros Passos de IA para Empreendedores",
        texto:
          "No curso, o seu ponto de virada está no Método RECEITA e no diagnóstico do seu negócio, no sábado 30/01, e no atendimento e orçamento do domingo 31/01. São duas manhãs presenciais, das 9h ao meio-dia, mais 4h online.",
        botao: "Conhecer o curso",
        href: CURSO,
      },
    },
    {
      id: "praticante",
      nome: "Praticante",
      min: 13,
      cor: "#3fa7d6",
      frase: "Eu uso IA no negócio, mas quero transformar isso em resultado.",
      descricao:
        "Você já aplica IA em tarefas reais e sabe pedir. O desafio agora é sair das tarefas soltas e montar processos: um jeito fixo de fazer, ligado a conteúdo, vendas ou atendimento, com medida de tempo e qualidade.",
      mensagem:
        "Seu próximo salto é transformar habilidade em processo organizado, com resultado que dá pra medir.",
      missao:
        "Faça a mesma tarefa duas vezes esta semana, uma sem IA e outra com. Anote o tempo e a qualidade das duas, contando a revisão.",
      plano: [
        { semana: "Antes do curso", foco: "Medir o tempo de 2 tarefas que se repetem, sem IA", onde: "Em casa" },
        { semana: "Sábado 30/01", foco: "Revisão rápida do Método RECEITA e prompts fixos pro seu negócio", onde: "Presencial 1 · 9h ao meio-dia" },
        { semana: "Domingo 31/01", foco: "Atendimento, orçamento e a tarefa que se repete, com IA", onde: "Presencial 2 · 9h ao meio-dia" },
        { semana: "Online", foco: "Seu primeiro assistente ou automação sem código", onde: "4h online" },
      ],
      destino: {
        tipo: "curso",
        titulo: "Primeiros Passos de IA para Empreendedores",
        texto:
          "Pra você, o sábado 30/01 rende mais no diagnóstico do negócio com a IA como consultora; o domingo 31/01 leva a IA pro atendimento, pro orçamento e pra tarefa que se repete; e a parte online monta o seu assistente e a rotina de uso.",
        botao: "Conhecer o curso",
        href: CURSO,
      },
    },
    {
      id: "estrategista",
      nome: "Estrategista",
      min: 19,
      exige: [{ perguntas: ["k1", "k2", "o1", "o2"], min: 2 }],
      cor: "#b48cf2",
      frase: "Eu já uso IA com eficiência. Agora quero criar soluções e mudar processos.",
      descricao:
        "Você usa IA em tarefas complexas, confere o que ela entrega, protege dados e tem processos escritos. Pra você, o próximo passo é aplicar IA nos processos do negócio, com assistentes e automações que a equipe inteira usa.",
      mensagem:
        "Seu desafio é transformar a IA numa capacidade do seu negócio: soluções próprias, decisões melhores e resultado que aparece no caixa.",
      missao:
        "Escolha um processo que se repete no seu negócio e desenhe uma solução com IA: o gatilho, os passos, os dados envolvidos, quem confere e como você vai medir.",
      plano: [
        { semana: "Antes do curso", foco: "Escolher o processo com mais ganho e menos risco", onde: "Em casa" },
        { semana: "Sábado 30/01", foco: "Prompts fixos do negócio, documentados junto com os POPs", onde: "Presencial 1 · 9h ao meio-dia" },
        { semana: "Domingo 31/01", foco: "Atendimento e orçamento padronizados com IA", onde: "Presencial 2 · 9h ao meio-dia" },
        { semana: "Online", foco: "Assistente ou automação com ponto de conferência humana", onde: "4h online" },
      ],
      destino: {
        tipo: "curso",
        titulo: "O curso presencial e, depois, consultoria",
        texto:
          "No curso você sai com os assistentes e automações da parte online montados pro seu negócio, e troca com outros empreendedores da região. Se quiser levar IA pra todos os processos da empresa, a gente também conversa sobre consultoria.",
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
  alerta: {
    perguntas: ["k1", "k2"],
    titulo: "Atenção antes de tudo",
    destaque:
      "A IA pode inventar com toda a confiança, e o que você cola nela sai do seu controle.",
    texto:
      "Use o semáforo: pra criar e rascunhar, sinal verde. Fatos, números, leis e saúde, sinal amarelo: confira na fonte original. Decisões sobre pessoas e dados pessoais (CPF, telefone, lista de clientes, fichas de saúde), sinal vermelho: não delegue e não cole.",
  },
};
