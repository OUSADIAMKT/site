import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { Caveat } from "next/font/google";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { KeneStrip } from "@/components/ui/graphics/Kene";
import { AudioPlayer } from "@/components/ui/AudioPlayer";
import { MdxContent } from "@/components/mdx/MdxContent";
import { wa, OG_IMAGEM, SITE } from "@/lib/site";
import { POSTS, getPost, relacionados, formatarData } from "@/lib/posts";

/** Letra de caderno, usada só no `<Caderno>` dos posts. */
const manuscrita = Caveat({
  variable: "--font-manuscrita",
  subsets: ["latin"],
});

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/conteudo/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const imagens = post.capa
    ? [
        {
          url: post.capa.src,
          width: post.capa.width,
          height: post.capa.height,
          alt: post.capaAlt ?? post.titulo,
        },
      ]
    : OG_IMAGEM;
  return {
    title: post.titulo,
    description: post.resumo,
    keywords: post.tags,
    authors: [{ name: post.autor, url: SITE.url }],
    alternates: { canonical: `/conteudo/${post.slug}` },
    ...(post.pendente ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: post.titulo,
      description: post.resumo,
      type: "article",
      url: `${SITE.url}/conteudo/${post.slug}/`,
      ...(post.data ? { publishedTime: post.data } : {}),
      ...(post.atualizado ? { modifiedTime: post.atualizado } : {}),
      authors: [post.autor],
      tags: post.tags,
      images: imagens,
    },
    // Sem isto o Twitter/X herda a imagem genérica do layout, não a capa.
    twitter: {
      card: "summary_large_image",
      title: post.titulo,
      description: post.resumo,
      images: imagens,
    },
  };
}

/** Caminho do site (`/conteudo/...`) vira URL completa; URL externa passa. */
const absoluta = (caminho: string) =>
  caminho.startsWith("/") ? `${SITE.url}${caminho}` : caminho;

export default async function PostPage({
  params,
}: PageProps<"/conteudo/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const outros = relacionados(post);
  const tempoLeitura = post.metadata.readingTime;

  /**
   * Dados estruturados do post, num só `@graph`: o artigo (com o podcast
   * como `audio`), a trilha de navegação e, se o texto tiver `<Duvida>`, as
   * perguntas frequentes. Autor e editora apontam para a organização definida
   * no layout pelo `@id`.
   */
  const url = `${SITE.url}/conteudo/${post.slug}/`;
  const organizacao = { "@id": `${SITE.url}/#organizacao` };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": post.tipo === "Podcast" ? "PodcastEpisode" : "Article",
        "@id": `${url}#artigo`,
        headline: post.titulo,
        description: post.resumo,
        url,
        mainEntityOfPage: url,
        inLanguage: "pt-BR",
        isAccessibleForFree: true,
        author:
          post.autor === SITE.name
            ? organizacao
            : { "@type": "Person", name: post.autor },
        publisher: organizacao,
        isPartOf: { "@id": `${SITE.url}/#site` },
        ...(post.tags.length ? { keywords: post.tags.join(", ") } : {}),
        articleSection: post.tipo,
        wordCount: post.metadata.wordCount,
        ...(post.data ? { datePublished: post.data } : {}),
        ...(post.atualizado || post.data
          ? { dateModified: post.atualizado ?? post.data }
          : {}),
        ...(post.capa
          ? {
              image: {
                "@type": "ImageObject",
                url: `${SITE.url}${post.capa.src}`,
                width: post.capa.width,
                height: post.capa.height,
              },
            }
          : {}),
        ...(post.audio
          ? {
              audio: {
                "@type": "AudioObject",
                name: post.audioTitulo ?? post.titulo,
                contentUrl: absoluta(post.audio),
                encodingFormat: "audio/mpeg",
                inLanguage: "pt-BR",
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: `${SITE.url}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: "Conteúdo",
            item: `${SITE.url}/conteudo/`,
          },
          { "@type": "ListItem", position: 3, name: post.titulo, item: url },
        ],
      },
      ...(post.faq.length
        ? [
            {
              "@type": "FAQPage",
              "@id": `${url}#duvidas`,
              mainEntity: post.faq.map((f) => ({
                "@type": "Question",
                name: f.pergunta,
                acceptedAnswer: { "@type": "Answer", text: f.resposta },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className={manuscrita.variable}>
        {/* Cabeçalho */}
        <header className="relative overflow-hidden">
          {post.capa ? (
            <>
              <Image
                src={post.capa.src}
                alt={post.capaAlt ?? ""}
                fill
                sizes="100vw"
                priority
                placeholder={post.capa.blurDataURL ? "blur" : undefined}
                blurDataURL={post.capa.blurDataURL}
                className="object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-ink-deep via-ink-deep/75 to-ink-deep/35"
                aria-hidden
              />
              {post.capaCredito && (
                <p className="absolute bottom-3 right-4 z-10 font-mono text-[0.65rem] text-white/70 md:right-6">
                  {post.capaCredito}
                </p>
              )}
            </>
          ) : (
            <div className="absolute inset-0 grid-lines opacity-50" aria-hidden />
          )}
          <div
            className={`container-site relative section-padding max-w-3xl ${post.capa ? "pt-40 md:pt-56" : ""}`}
          >
            <Reveal>
              <nav
                aria-label="Trilha de navegação"
                className="mb-6 font-mono text-xs text-cinza-ink"
              >
                <Link href="/conteudo" className="hover:text-amarelo">
                  Conteúdo
                </Link>
                <span className="mx-2">/</span>
                <span className="text-amarelo">{post.tipo}</span>
              </nav>
              <h1 className="font-display text-[clamp(1.9rem,4.5vw,3.25rem)] leading-[1.06]">
                {post.titulo}
              </h1>
              <p className="mt-5 font-mono text-xs uppercase tracking-wider text-cinza-ink">
                {post.data ? (
                  <time dateTime={post.data.slice(0, 10)}>
                    {formatarData(post.data)}
                  </time>
                ) : (
                  formatarData(post.data)
                )}{" "}
                · por {post.autor}
                {tempoLeitura > 0 ? ` · ${tempoLeitura} min de leitura` : ""}
              </p>
              {post.rascunho ? (
                <p className="mt-4 inline-block rounded border border-dashed border-amarelo px-3 py-1 font-mono text-[0.7rem] uppercase tracking-widest text-amarelo">
                  rascunho, visível só em desenvolvimento
                </p>
              ) : null}
            </Reveal>
          </div>
          <KeneStrip motif="iso" height={18} className="text-amarelo opacity-70" />
        </header>

        {post.audio ? (
          <section className="bg-ink-void py-6">
            <div className="container-site max-w-3xl">
              <AudioPlayer
                src={post.audio}
                titulo={post.audioTitulo ?? "Ouça este conteúdo"}
              />
            </div>
          </section>
        ) : null}

        {post.semFlutuante ? <span hidden data-sem-flutuante /> : null}

        {/* Corpo */}
        <section className="relative overflow-hidden bg-ink section-padding">
          <div className="container-site relative max-w-3xl">
            {post.toc.length > 1 && !post.semSumario ? (
              <Reveal delay={0.06}>
                <nav aria-label="Neste post" className="card-surface mt-10 p-6">
                  <p className="font-mono text-[0.7rem] uppercase tracking-widest text-amarelo">
                    Neste post
                  </p>
                  <ol className="mt-3 space-y-2">
                    {post.toc.map((item) => (
                      <li key={item.url}>
                        <a
                          href={item.url}
                          className="text-body text-sm transition-colors hover:text-amarelo"
                        >
                          {item.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              </Reveal>
            ) : null}

            <Reveal delay={0.08}>
              <p className="text-body mt-10 text-lg">{post.resumo}</p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-8">
                <MdxContent code={post.code} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* Relacionados e, embaixo deles, a newsletter */}
        <section className="relative overflow-hidden bg-ink-void section-padding">
          <div className="container-site relative max-w-3xl">
            {outros.length > 0 ? (
              <>
              <Reveal>
                <h2 className="font-mono text-xs uppercase tracking-widest text-amarelo">
                  Continue lendo · sugestões do tema
                </h2>
              </Reveal>
              <ul className="mt-6 divide-y divide-border border-y border-border">
                {outros.map((r, i) => (
                  <Reveal key={r.slug} delay={i * 0.05}>
                    <li>
                      <Link
                        href={`/conteudo/${r.slug}`}
                        className="group flex items-center justify-between gap-6 py-5"
                      >
                        {r.capa && (
                          <Image
                            src={r.capa.src}
                            alt=""
                            width={r.capa.width}
                            height={r.capa.height}
                            className="hidden h-16 w-28 shrink-0 rounded-md object-cover sm:block"
                          />
                        )}
                        <span className="flex-1">
                          <span className="font-mono text-[0.65rem] uppercase tracking-widest text-rio">
                            {r.tipo}
                          </span>
                          <span className="font-display text-lg mt-1 block leading-snug transition-colors group-hover:text-amarelo">
                            {r.titulo}
                          </span>
                        </span>
                        <ArrowRight
                          size={18}
                          className="shrink-0 text-cinza-ink transition-transform group-hover:translate-x-1 group-hover:text-amarelo"
                        />
                      </Link>
                    </li>
                  </Reveal>
                ))}
              </ul>
              </>
            ) : null}

            {/* Captura de e-mail (PRD 9.6) */}
            <Reveal delay={0.12}>
              <aside className={`card-surface p-7 ${outros.length > 0 ? "mt-14" : ""}`}>
                <h2 className="font-display text-xl">
                  Receba a Newsletter da Ousadia.
                </h2>
                <p className="text-body mt-2 text-sm">
                  Sem spam. Sem motivacional vazio. Só estratégia, bastidor e
                  provocação útil, toda terça.
                </p>
                <NewsletterForm className="mt-5 max-w-sm" />
              </aside>
            </Reveal>

            <Reveal delay={0.14}>
              <a href={wa("home")} className="btn btn-primary mt-8">
                Quero entrar pra Ousadia <ArrowRight size={16} />
              </a>
            </Reveal>
          </div>
        </section>
      </article>

      <CtaFinal
        waveColor="var(--ink-void)"
        title={
          <>
            Chega de postar no escuro.{" "}
            <span className="text-amarelo">Liga a luz.</span>
          </>
        }
        ctaLabel="Falar com a Ousadia"
        href={wa("home")}
      />
    </>
  );
}
