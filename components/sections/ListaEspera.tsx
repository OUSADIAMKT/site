import type { ReactNode } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { ListaEsperaForm } from "@/components/forms/ListaEsperaForm";
import { SHEET_ENDPOINT_LISTA_ESPERA, waListaEspera } from "@/lib/site";

/** Âncora usada pelos botões e pelo aviso de "encerrado". */
export const ID_LISTA_ESPERA = "lista-de-espera";

/**
 * Faixa curta, logo abaixo do menu, avisando que a turma/evento já passou e
 * levando à lista de espera. Use nas páginas de venda com data vencida.
 */
export function AvisoEncerrado({
  children,
  label = "Entrar na lista de espera",
}: {
  children: ReactNode;
  label?: string;
}) {
  return (
    <div data-no-print className="border-b border-amarelo/40 bg-ink-void">
      <div className="container-site flex flex-col items-center justify-center gap-2 py-3 text-center sm:flex-row sm:gap-4">
        <p className="font-mono text-xs uppercase tracking-wider text-amarelo sm:text-sm">
          {children}
        </p>
        <a
          href={`#${ID_LISTA_ESPERA}`}
          className="font-mono text-xs font-semibold uppercase tracking-wider underline underline-offset-4 hover:text-amarelo sm:text-sm"
        >
          {label} →
        </a>
      </div>
    </div>
  );
}

/**
 * Seção de lista de espera. Sempre tem o botão do WhatsApp (funciona hoje);
 * o formulário aparece sozinho quando `SHEET_ENDPOINT_LISTA_ESPERA` existir.
 */
export function ListaEspera({
  produto,
  titulo,
  texto,
  waProduto = produto,
}: {
  /** Nome do produto, como entra na planilha e na mensagem do WhatsApp. */
  produto: string;
  titulo?: ReactNode;
  texto?: ReactNode;
  /** Texto do produto na mensagem do WhatsApp, se diferente de `produto`. */
  waProduto?: string;
}) {
  return (
    <section
      id={ID_LISTA_ESPERA}
      className="relative scroll-mt-20 overflow-hidden bg-ink section-padding"
    >
      <div className="container-site relative max-w-3xl">
        <Reveal>
          <p className="eyebrow mb-4">Lista de espera</p>
          <h2 className="headline-section">
            {titulo ?? (
              <>
                A próxima turma <span className="text-amarelo">abre em breve</span>.
              </>
            )}
          </h2>
          <p className="text-body mt-5 max-w-xl">
            {texto ??
              "Esta turma já encerrou. Deixe seu contato e você é a primeira pessoa a saber quando abrir a próxima, com condição de quem estava na lista."}
          </p>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            <a
              href={waListaEspera(waProduto)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              Entrar pela lista no WhatsApp <ArrowRight size={16} />
            </a>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-cinza-ink">
              <MessageCircle size={14} /> Atendimento humano, sem robô.
            </span>
          </div>

          {SHEET_ENDPOINT_LISTA_ESPERA && (
            <div className="card-surface mt-10 p-6 sm:p-8">
              <p className="font-display text-lg">Prefere deixar o contato aqui?</p>
              <ListaEsperaForm produto={produto} className="mt-5" />
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
