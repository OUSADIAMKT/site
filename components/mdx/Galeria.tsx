import Image from "next/image";

export type FotoGaleria = { src: string; alt: string };

/**
 * Grade de fotos de um post (até 5 colunas), mais larga que a coluna de texto.
 * As imagens ficam em `public/` e entram por caminho absoluto; clicar abre a
 * foto inteira numa aba nova.
 */
export function Galeria({
  fotos,
  legenda,
}: {
  fotos: FotoGaleria[];
  legenda?: string;
}) {
  return (
    <figure className="relative left-1/2 my-10 w-[min(1200px,94vw)] -translate-x-1/2">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {fotos.map((f) => (
          <li key={f.src}>
            <a
              href={f.src}
              target="_blank"
              rel="noopener"
              className="group relative block aspect-[3/4] overflow-hidden rounded-lg border border-border"
            >
              <Image
                src={f.src}
                alt={f.alt}
                fill
                sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </a>
          </li>
        ))}
      </ul>
      {legenda && (
        <figcaption className="mt-3 text-center font-mono text-xs text-cinza-ink">
          {legenda}
        </figcaption>
      )}
    </figure>
  );
}
