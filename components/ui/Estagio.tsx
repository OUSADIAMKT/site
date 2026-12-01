/**
 * Etiqueta de estágio (copy 5.0, régua de voz, regra 4): o estágio vai numa
 * palavra ao lado da coisa, em vez de um parágrafo de ressalva depois dela.
 */

export type EstagioTipo = "operacao" | "teste" | "planejado" | "construcao";

const ESTAGIOS: Record<EstagioTipo, { label: string; cor: string }> = {
  operacao: { label: "Em operação", cor: "border-floresta/50 text-floresta" },
  teste: { label: "Em teste", cor: "border-rio/50 text-rio" },
  construcao: { label: "Em construção", cor: "border-amarelo/50 text-amarelo" },
  planejado: { label: "Planejado", cor: "border-white/25 text-cinza-ink" },
};

export function Estagio({
  tipo,
  className = "",
}: {
  tipo: EstagioTipo;
  className?: string;
}) {
  const e = ESTAGIOS[tipo];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[0.62rem] font-semibold uppercase tracking-wider ${e.cor} ${className}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {e.label}
    </span>
  );
}
