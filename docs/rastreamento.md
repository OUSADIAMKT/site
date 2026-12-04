# Rastreamento: de onde vêm os clientes

Estado em 03/12/2026. Nada aqui tem senha: o ID do pixel é público; o token da
API de Conversões, quando existir, fica só no servidor.

## O que está instalado

- **Pixel da Meta** (conjunto de dados "SITE OUSADIA", conta OUSADIA 01,
  ID `4703112423305737`), em `lib/tracking/config.ts`.
- **Google Analytics 4**: pronto, mas desligado. Liga quando existir a variável
  `NEXT_PUBLIC_GA4_ID` (`G-XXXXXXXXXX`). É o GA4 que mostra de onde vem o tráfego
  orgânico (Instagram, Google, YouTube); o pixel enxerga bem só o que vem de
  anúncio da Meta.
- **Aviso de cookies** (`components/tracking/ConsentBanner.tsx`). Sem o aceite
  nada carrega e nada é guardado. A pessoa muda de ideia em "Preferências de
  cookies", no rodapé. A política de privacidade foi atualizada (versão
  2026-12-03).
- **Um único componente** (`components/tracking/Tracking.tsx`), montado no
  layout raiz: vale para todas as páginas. Não se instala página por página.

## Como os botões são marcados

**Automático, sem editar página.** Um ouvinte de cliques reconhece o destino do
link:

| Link para | Evento na Meta | No GA4 |
|---|---|---|
| `wa.me` (qualquer botão de WhatsApp, inclusive o flutuante) | `Contact` (canal `whatsapp`) | `clique_contato` |
| `chat.whatsapp.com` (grupos) | `Contact` (canal `grupo-whatsapp`) | `clique_contato` |
| `pay.herospark.com` (checkout) | `InitiateCheckout` | `begin_checkout` |
| `comunidade.ousadiamarketing.com.br` | `CliquePlataforma` (personalizado) | `clique_plataforma` |
| Envio de formulário, lista de espera, diagnóstico, newsletter | `Lead` (`content_name` = qual formulário) | `generate_lead` |
| Qualquer página | `PageView` | `page_view` |
| Páginas de produto (`/escola/*`, `/mapa-do-ugc`, `/mentoria*`...) | `ViewContent` | `view_item` |

Todo evento leva: `pagina`, `botao` (o texto do botão), `secao` (menu, rodapé,
botão flutuante ou o título da seção) e a origem (`origem_fonte`, `origem_meio`,
`origem_campanha`).

**Nome manual (opcional).** Para distinguir dois botões com o mesmo texto,
coloque `data-track="nome-curto"` no link. Ele vira o `botao` do evento.

**Checkout e plataforma recebem as UTMs.** No clique, o link da HeroSpark e o
da comunidade ganham `utm_source`, `utm_medium`, `utm_campaign` e `utm_content`
da última origem do visitante (só com aceite e só se ela não for "direto").

**WhatsApp leva a origem na mensagem.** O texto que a pessoa envia ganha uma
linha no fim, por exemplo:
`(via site · /escola/oficina-destrave/ · botão: Quero minha vaga · instagram/bio)`.
Sem aceite de cookies vai só a página; a origem (fonte/meio) exige aceite.

## Como marcar os links que vocês divulgam

A origem só é conhecida se o link tiver UTM. **Todo link que vocês postam, com
destino no site, precisa de UTM.** Regras: tudo minúsculo, sem espaço nem
acento, um nome fixo por campanha.

Modelo: `https://ousadiamarketing.com.br/PAGINA/?utm_source=FONTE&utm_medium=MEIO&utm_campaign=CAMPANHA&utm_content=DETALHE`

| Onde o link está | utm_source | utm_medium | Exemplo de campanha / conteúdo |
|---|---|---|---|
| Bio do Instagram | `instagram` | `bio` | campanha `perfil` |
| Stories (link ou botão) | `instagram` | `stories` | campanha `oficina-destrave` |
| Reels / legenda | `instagram` | `reels` | campanha e `utm_content` com o nome do vídeo |
| Anúncio na Meta | `meta` | `paid` | `utm_campaign={{campaign.name}}` e `utm_content={{ad.name}}` |
| Bio do TikTok | `tiktok` | `bio` | `perfil` |
| Descrição do YouTube | `youtube` | `descricao` | `utm_content` com o nome do vídeo |
| E-mail / newsletter | `email` | `newsletter` | campanha com a data (`2026-12-aulao`) |
| Grupo ou lista de transmissão do WhatsApp | `whatsapp` | `grupo` | campanha |
| QR Code impresso | `impresso` | `qr` | local (`feira-altamira`) |
| Parceiro, patrocinador, imprensa | nome do parceiro | `parceria` | campanha |

Dois atalhos já funcionam sem UTM: clique em anúncio da Meta (o `fbclid`) vira
`meta/fbclid`, e quem chega pelo Google vira `google/organic`. Mesmo assim,
prefira UTM nos anúncios para saber qual criativo vendeu.

Primeiro toque × último toque: o site guarda por 90 dias a **primeira** origem
(quem descobriu a Ousadia) e a **última** (quem trouxe de volta para comprar).
Os dois vão junto de cada lead.

## Onde ver os resultados

- **Meta, Gerenciador de Eventos → Visão geral**: contagem de `Contact`,
  `InitiateCheckout` e `Lead`, com a quebra por `origem_fonte`, `origem_meio` e
  `origem_campanha`. Para testar: Testar eventos, abrindo o site em outra aba.
- **GA4** (quando o ID existir): Relatórios → Aquisição → Aquisição de tráfego.
- **Planilha da lista de espera**: coluna `atribuicao`
  (`1º: instagram/bio/perfil | último: ... | entrada: /pagina/`). As planilhas
  dos diagnósticos, da newsletter e da mentoria já recebem o campo, mas só
  mostram a coluna depois que o script delas for atualizado (colar o código de
  novo e "Nova versão").
- **WhatsApp**: a própria conversa mostra a linha `(via site · ...)`.

## O que ainda falta

1. **Purchase (a venda de verdade) acontece na HeroSpark**, fora do nosso site.
   Colocar o mesmo pixel nas configurações de cada produto lá. Sem isso, a Meta
   conta o clique no checkout, mas não a compra.
2. **API de Conversões** (envio pelo servidor, protege contra bloqueador de
   anúncio e iOS). Fase 2: precisa do token, gerado em Gerenciador de Eventos →
   Configurações → API de Conversões. O token nunca entra no repositório. Os
   eventos já saem com `eventID`, pronto para deduplicar.
3. **GA4**: criar a propriedade e passar o ID.
4. **Projeto da comunidade** (outro repositório, também na VPS): precisa do
   mesmo aviso de cookies e do mesmo pixel, senão a jornada some na hora de
   cadastrar. O pixel grava `_fbp` no domínio principal, então os dois sites
   enxergam o mesmo visitante.
5. **CRM com IA**: quando tiver tabelas, os leads passam a ir para ele. Hoje
   vão para planilhas.

## Limites conhecidos

- Quem recusa os cookies não entra na conta do pixel nem do GA4. É o esperado
  e o que a LGPD pede.
- Em link que abre na mesma aba (como o checkout), o navegador pode cortar o
  envio do clique antes de terminar. A HeroSpark em aba nova perde menos.
- Navegador com bloqueador de anúncio não carrega o pixel.
