/**
 * Prévia de site "rolando sozinha" dentro de uma moldura de navegador — usada
 * quando não dá pra embutir o site real (iframe bloqueado / vídeos quebrados
 * na origem) mas a página precisa mostrar o portfólio inteiro em movimento,
 * não uma imagem parada. A imagem fica fixa e anima via CSS (translateY),
 * sem JS, pra funcionar no export estático.
 */
export function AutoScrollPreview({
  src,
  width,
  height,
  frameHeight = 640,
  alt,
  duration = 42,
}: {
  src: string;
  /** Largura e altura reais do arquivo de imagem (pra calcular o curso da rolagem). */
  width: number;
  height: number;
  /** Altura da "janela" visível, em px. */
  frameHeight?: number;
  alt: string;
  /** Duração de um ciclo completo de rolagem, em segundos. */
  duration?: number;
}) {
  const scrollRange = height - frameHeight;

  return (
    <div
      className="relative overflow-hidden rounded-2xl border-2 border-amarelo bg-ink shadow-[0_28px_70px_rgba(0,0,0,.45)]"
      style={{ height: frameHeight }}
    >
      <div className="flex h-8 items-center gap-1.5 border-b border-white/10 bg-black/20 px-3.5">
        <span className="size-2 rounded-full bg-[#e05a4e]" />
        <span className="size-2 rounded-full bg-[#e0b64e]" />
        <span className="size-2 rounded-full bg-[#2fb076]" />
      </div>
      <div
        className="absolute left-0 right-0 top-8 overflow-hidden"
        style={{ bottom: 0 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- imagem muito alta, servida como está; next/image força um único tamanho fixo. */}
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          className="absolute left-0 top-0 w-full"
          style={{
            // @ts-expect-error -- custom properties lidas pelo @keyframes abaixo
            "--scroll-range": `${scrollRange}px`,
            animationDuration: `${duration}s`,
          }}
          data-autoscroll
        />
      </div>
    </div>
  );
}
