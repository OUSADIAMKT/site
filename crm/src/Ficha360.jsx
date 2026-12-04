import { useState, useEffect, useRef } from "react";
import { chamar } from "./api.js";
import { ROTULO_TIPO, FILTROS_DA_LINHA, descreverEvento, hora } from "./linhaDoTempo.js";

// A ficha 360: o que a Ousadia sabe sobre a relação com a pessoa depois do
// primeiro contato. Mora dentro da gaveta do contato (Contatos.jsx), logo
// abaixo da ficha comercial.
//
// Valor que a pessoa já trouxe (LTV), o que ela é hoje para a empresa (lead,
// aluno, ex-aluno, cliente, parceiro), o que ela autorizou, o que comprou, onde
// estuda, o que achou do curso e quem ela indicou. Tudo vem de uma chamada só
// (`ver=ltv`) e as ações (consentimento, matrícula, NPS, mescla, anonimização)
// passam pelas funções do banco, que guardam quem fez e quando.
//
// Esta parte pode falhar sozinha (por exemplo num banco que ainda não recebeu o
// 05-ltv.sql): a ficha comercial acima continua funcionando.

export const NOME_PAPEL = {
  parceiro: "parceiro", cliente: "cliente", aluno: "aluno", ex_aluno: "ex-aluno", lead: "lead",
};

const NOME_FINALIDADE = {
  marketing_whatsapp: "Mensagens de marketing por WhatsApp",
  marketing_email: "E-mails de marketing",
  depoimento_publico: "Usar o depoimento em público",
  uso_imagem: "Usar imagem e voz",
  perfilamento_ia: "Memória da IA sobre a pessoa",
};

const NOME_BASE = {
  consentimento: "consentimento",
  execucao_contrato: "execução de contrato",
  legitimo_interesse: "legítimo interesse",
  obrigacao_legal: "obrigação legal",
};

const NOME_MATRICULA = { ativa: "cursando", concluida: "concluiu", desistente: "desistiu", cancelada: "cancelada" };
const NOME_PEDIDO = { aberto: "aberto", pago: "pago", parcial: "parcial", cancelado: "cancelado", reembolsado: "reembolsado" };
const NOME_INDICACAO = { recebida: "recebida", em_negociacao: "em negociação", convertida: "virou venda", perdida: "perdida" };

function data(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

function dinheiro(v) {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function telefoneLegivel(e164) {
  if (/^anonimizado/.test(String(e164 || ""))) return "telefone apagado";
  const n = String(e164 || "").replace(/\D/g, "");
  if (n.length < 12) return e164 || "";
  const resto = n.slice(4);
  const meio = resto.length === 9 ? `${resto.slice(0, 5)}-${resto.slice(5)}` : `${resto.slice(0, 4)}-${resto.slice(4)}`;
  return `+55 ${n.slice(2, 4)} ${meio}`;
}

/** Os papéis de uma pessoa, em etiquetas. Usado também na lista de contatos. */
export function Papeis({ papeis }) {
  return (papeis || []).map((p) => (
    <span key={p} className={`etiqueta ${p === "parceiro" || p === "cliente" ? "humano" : ""}`}>
      {NOME_PAPEL[p] || p}
    </span>
  ));
}

function Secao({ titulo, children, dica }) {
  return (
    <div>
      <h2 style={{ fontSize: 14, margin: "0 0 8px" }}>{titulo}</h2>
      {dica && <p className="dica" style={{ margin: "0 0 8px" }}>{dica}</p>}
      {children}
    </div>
  );
}

export default function FichaLtv({ cliente, contatoId, aoMudar, aoTrocar }) {
  const [f, setF] = useState(null);
  const [erro, setErro] = useState("");
  const [falhou, setFalhou] = useState("");
  const [ok, setOk] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const base = `painel-contatos?cliente=${cliente.id}`;

  async function carregar() {
    try {
      setF(await chamar(`${base}&contato=${contatoId}&ver=ltv`));
      setFalhou("");
    } catch (e) {
      setFalhou(e.message);
    }
  }

  useEffect(() => { setF(null); setFalhou(""); setErro(""); setOk(""); carregar(); }, [contatoId]);

  /** Uma ação sobre a ficha. Devolve true se deu certo, para o formulário saber se fecha. */
  async function agir(corpo, aviso) {
    setOcupado(true); setErro(""); setOk("");
    try {
      const r = await chamar(base, { method: "POST", body: corpo });
      await carregar();
      aoMudar?.();
      if (aviso) setOk(aviso);
      return r || true;
    } catch (e) {
      setErro(e.message);
      return false;
    } finally {
      setOcupado(false);
    }
  }

  if (falhou) {
    return (
      <div className="aviso atencao" role="alert">
        A ficha de relacionamento (valor, matrículas, consentimentos) não carregou: {falhou}
      </div>
    );
  }
  if (!f) return <div className="vazio">Carregando a ficha de relacionamento…</div>;

  const c = f.contato;
  const viva = !c.anonimizado_em && !c.mesclado_em_id;

  return (
    <div className="ficha-360">
      <h2 style={{ fontSize: 15, margin: 0 }}>Relacionamento</h2>

      {c.anonimizado_em && (
        <div className="aviso">
          Ficha anonimizada em {data(c.anonimizado_em)}. Nome, telefone e e-mail foram apagados. Ficam só os
          números (pedidos, matrículas, notas) e o registro do que a pessoa autorizou.
        </div>
      )}

      {f.mesclado_em && (
        <div className="aviso atencao">
          Esta ficha foi juntada a outra e não recebe mais nada.
          <div className="acoes" style={{ marginTop: 8 }}>
            <button className="btn pequeno" onClick={() => aoTrocar?.({ id: f.mesclado_em.id, nome: f.mesclado_em.nome, telefone_e164: f.mesclado_em.telefone_e164 })}>
              Abrir {f.mesclado_em.nome || telefoneLegivel(f.mesclado_em.telefone_e164) || "a ficha que ficou"}
            </button>
          </div>
        </div>
      )}

      {erro && <div className="aviso erro" role="alert">{erro}</div>}
      {ok && <div className="aviso ok" role="status">{ok}</div>}

      <Resumo f={f} />

      <Consentimentos f={f} viva={viva} ocupado={ocupado}
        registrar={(d) => agir({ acao: "consentimento", contato_id: contatoId, ...d },
          d.concedido ? "Consentimento registrado." : "Retirada de consentimento registrada.")} />

      <Pedidos pedidos={f.pedidos} />

      <Matriculas f={f} viva={viva} ocupado={ocupado}
        matricular={(turmaId) => agir({ acao: "matricular", contato_id: contatoId, turma_id: turmaId }, "Matrícula feita.")}
        mudar={(m, status) => agir({ acao: "matricula-status", matricula_id: m.id, status }, "Matrícula atualizada.")}
        darNota={(m, nota, comentario) => agir({ acao: "nps", contato_id: contatoId, turma_id: m.turma_id, nota, comentario }, "Nota registrada.")} />

      <Nps nps={f.nps} />

      <Indicacoes f={f} aoTrocar={aoTrocar} />

      {f.jornada.length > 0 && (
        <details>
          <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 600 }}>
            Jornada ({f.jornada.length})
          </summary>
          <div className="cartao" style={{ padding: 0, marginTop: 8 }}>
            <table>
              <tbody>
                {f.jornada.map((j, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 400 }}>{NOME_PAPEL[j.etapa] || j.etapa}</td>
                    <td style={{ color: "var(--texto-2)", fontWeight: 400 }}>{String(j.motivo || "").replaceAll("_", " ")}</td>
                    <td className="num" style={{ color: "var(--apagado)" }}>{data(j.ocorreu_em)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      <LinhaDoTempo cliente={cliente} contatoId={contatoId} />

      {viva && (
        <Cuidados
          key={contatoId} cliente={cliente} atual={c} ocupado={ocupado}
          mesclar={async (fichas, fica) => {
            for (const outra of fichas.filter((x) => x.id !== fica)) {
              const r = await agir({ acao: "mesclar", origem: outra.id, destino: fica });
              if (!r) return false;
            }
            setOk("Fichas juntadas.");
            if (fica !== contatoId) aoTrocar?.(fichas.find((x) => x.id === fica));
            return true;
          }}
          anonimizar={() => agir({ acao: "anonimizar", contato_id: contatoId, confirmar: true }, "Ficha anonimizada.")}
        />
      )}
    </div>
  );
}

function Resumo({ f }) {
  const l = f.ltv;
  const c = f.contato;
  return (
    <div className="ltv-resumo">
      <div className="ltv-numero">
        <span>Valor da pessoa (LTV)</span>
        <strong>{dinheiro(l.liquido)}</strong>
        <small>
          {l.pedidos_pagos === 0
            ? "ainda sem compra paga"
            : `${l.pedidos_pagos} ${l.pedidos_pagos === 1 ? "pedido pago" : "pedidos pagos"}${l.bruto !== l.liquido ? ` · bruto ${dinheiro(l.bruto)}` : ""}`}
        </small>
      </div>
      <div className="ltv-numero">
        <span>Primeira compra</span>
        <strong>{l.primeira_compra ? data(l.primeira_compra) : "—"}</strong>
        <small>{l.ultima_compra && l.ultima_compra !== l.primeira_compra ? `última em ${data(l.ultima_compra)}` : ""}</small>
      </div>
      <div className="ltv-numero">
        <span>O que ela é para nós</span>
        <p style={{ margin: "4px 0 0" }}>
          {f.papeis.length ? <Papeis papeis={f.papeis} /> : <span className="dica" style={{ margin: 0 }}>ninguém ainda</span>}
        </p>
        <small>{[c.cidade && `${c.cidade}${c.uf ? `/${c.uf}` : ""}`, c.objetivo && `quer: ${c.objetivo}`, c.dor && `dor: ${c.dor}`].filter(Boolean).join(" · ")}</small>
      </div>
    </div>
  );
}

function Consentimentos({ f, viva, ocupado, registrar }) {
  const [form, setForm] = useState(null);

  function abrir(item, concedido) {
    setForm({ finalidade: item.finalidade, concedido, base_legal: "consentimento", evidencia: "" });
  }

  async function enviar() {
    const r = await registrar({
      finalidade: form.finalidade, concedido: form.concedido, base_legal: form.base_legal,
      evidencia: form.evidencia.trim() || null,
    });
    if (r) setForm(null);
  }

  return (
    <Secao titulo="O que a pessoa autorizou"
           dica="Cada finalidade tem o seu consentimento. Retirar o de WhatsApp tira a pessoa de todo disparo.">
      <div className="cartao" style={{ padding: 0 }}>
        <table>
          <tbody>
            {f.consentimentos.map((x) => (
              <tr key={x.finalidade}>
                <td style={{ fontWeight: 400 }}>{NOME_FINALIDADE[x.finalidade] || x.finalidade}</td>
                <td>
                  {x.concedido === true && <span className="etiqueta humano">autorizou</span>}
                  {x.concedido === false && <span className="etiqueta quente">retirou</span>}
                  {x.concedido === null && <span className="etiqueta">nunca registrado</span>}
                  {x.desde && <span className="dica" style={{ margin: "0 0 0 6px" }}>desde {data(x.desde)}</span>}
                </td>
                <td className="num">
                  {viva && (
                    x.concedido === true
                      ? <button className="btn secundario pequeno" disabled={ocupado} onClick={() => abrir(x, false)}>Registrar retirada</button>
                      : <button className="btn secundario pequeno" disabled={ocupado} onClick={() => abrir(x, true)}>Registrar autorização</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="cartao" style={{ marginTop: 8 }}>
          <strong style={{ fontSize: 13.5 }}>
            {form.concedido ? "Registrar autorização" : "Registrar retirada"}: {NOME_FINALIDADE[form.finalidade]}
          </strong>
          <div className="ficha-grade">
            <label>
              <span>Base legal</span>
              <select value={form.base_legal} onChange={(e) => setForm({ ...form, base_legal: e.target.value })}>
                {Object.entries(NOME_BASE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="largo">
              <span>Como ficou combinado (opcional)</span>
              <input type="text" value={form.evidencia} maxLength={500}
                     onChange={(e) => setForm({ ...form, evidencia: e.target.value })}
                     placeholder="ex.: aceitou por áudio no WhatsApp em 10/05" />
            </label>
          </div>
          <p className="dica" style={{ margin: 0 }}>
            O registro não se apaga nem se edita: uma mudança de ideia entra como uma nova linha.
          </p>
          <div className="acoes">
            <button className="btn" disabled={ocupado} onClick={enviar}>Registrar</button>
            <button className="btn secundario" disabled={ocupado} onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </div>
      )}

      {f.consentimentos_historico.length > 0 && (
        <details style={{ marginTop: 8 }}>
          <summary style={{ cursor: "pointer", fontSize: 13 }}>
            Histórico de autorizações ({f.consentimentos_historico.length})
          </summary>
          <div className="cartao" style={{ padding: 0, marginTop: 8 }}>
            <table>
              <tbody>
                {f.consentimentos_historico.map((h) => (
                  <tr key={h.id}>
                    <td style={{ fontWeight: 400 }}>{NOME_FINALIDADE[h.finalidade] || h.finalidade}</td>
                    <td>{h.concedido ? "autorizou" : "retirou"}</td>
                    <td style={{ color: "var(--texto-2)", fontWeight: 400 }}>
                      {NOME_BASE[h.base_legal] || h.base_legal}
                      {h.fonte ? ` · ${h.fonte}` : ""}{h.registrado_por ? ` · ${h.registrado_por}` : ""}
                      {h.evidencia ? ` · “${h.evidencia}”` : ""}
                    </td>
                    <td className="num" style={{ color: "var(--apagado)" }}>{data(h.registrado_em)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </Secao>
  );
}

function Pedidos({ pedidos }) {
  return (
    <Secao titulo="Compras">
      {pedidos.length === 0 ? (
        <p className="quadro-vazio">Nenhuma compra registrada.</p>
      ) : (
        <div className="cartao" style={{ padding: 0 }}>
          <table>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 400 }}>
                    {p.itens.length
                      ? p.itens.map((i, k) => (
                        <div key={k}>{i.produto || "Produto não cadastrado"}{i.turma ? ` · ${i.turma}` : ""}</div>
                      ))
                      : <span style={{ color: "var(--apagado)" }}>Produto não cadastrado</span>}
                    <div className="dica" style={{ margin: "2px 0 0" }}>
                      {p.plataforma || "manual"}{p.id_externo ? ` · ${p.id_externo}` : ""}
                      {p.pagamentos.map((g, k) => (
                        <span key={k}>
                          {" · "}{g.tipo === "pagamento" ? "pago" : g.tipo} {dinheiro(g.valor)}
                          {g.taxa > 0 ? ` (taxa ${dinheiro(g.taxa)})` : ""}{g.metodo ? ` ${g.metodo}` : ""}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span className={`etiqueta ${p.status === "pago" ? "humano" : p.status === "reembolsado" || p.status === "cancelado" ? "quente" : ""}`}>
                      {NOME_PEDIDO[p.status] || p.status}
                    </span>
                  </td>
                  <td className="num">{dinheiro(p.total)}</td>
                  <td className="num" style={{ color: "var(--apagado)" }}>{data(p.criado_em)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Secao>
  );
}

function Matriculas({ f, viva, ocupado, matricular, mudar, darNota }) {
  const [turma, setTurma] = useState("");
  const [nota, setNota] = useState(null); // { matricula, valor, comentario }

  async function enviarNota() {
    const r = await darNota(nota.matricula, nota.valor, nota.comentario.trim() || null);
    if (r) setNota(null);
  }

  return (
    <Secao titulo="Matrículas">
      {f.matriculas.length === 0 ? (
        <p className="quadro-vazio">Nunca esteve numa turma.</p>
      ) : (
        <div className="cartao" style={{ padding: 0 }}>
          <table>
            <tbody>
              {f.matriculas.map((m) => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 400 }}>
                    {m.produto || "Turma"}{m.turma ? ` · ${m.turma}` : ""}
                    <div className="dica" style={{ margin: "2px 0 0" }}>
                      {m.origem === "compra" ? "veio de uma compra" : "matrícula à mão"}
                      {" · desde "}{data(m.criado_em)}
                      {m.concluida_em ? ` · saiu em ${data(m.concluida_em)}` : ""}
                    </div>
                  </td>
                  <td className="num">{m.progresso === null ? "" : `${Math.round(m.progresso)}%`}</td>
                  <td>
                    {viva ? (
                      <select value={m.status} disabled={ocupado} aria-label="Estado da matrícula"
                              onChange={(e) => mudar(m, e.target.value)}>
                        {Object.entries(NOME_MATRICULA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    ) : NOME_MATRICULA[m.status] || m.status}
                  </td>
                  <td className="num">
                    {viva && m.sem_nps && (
                      <button className="btn secundario pequeno" disabled={ocupado}
                              onClick={() => setNota({ matricula: m, valor: null, comentario: "" })}>
                        Dar nota
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {nota && (
        <div className="cartao" style={{ marginTop: 8 }}>
          <strong style={{ fontSize: 13.5 }}>
            Nota de 0 a 10 para {nota.matricula.produto || "a turma"}{nota.matricula.turma ? ` · ${nota.matricula.turma}` : ""}
          </strong>
          <div className="acoes" role="radiogroup" aria-label="Nota de 0 a 10">
            {Array.from({ length: 11 }, (_, n) => (
              <button key={n} type="button" role="radio" aria-checked={nota.valor === n}
                      className={`btn pequeno ${nota.valor === n ? "" : "secundario"}`}
                      onClick={() => setNota({ ...nota, valor: n })}>
                {n}
              </button>
            ))}
          </div>
          <label className="campo">
            <span>O que a pessoa disse (opcional)</span>
            <input type="text" value={nota.comentario} maxLength={1000}
                   onChange={(e) => setNota({ ...nota, comentario: e.target.value })} />
          </label>
          <div className="acoes">
            <button className="btn" disabled={ocupado || nota.valor === null} onClick={enviarNota}>Registrar nota</button>
            <button className="btn secundario" disabled={ocupado} onClick={() => setNota(null)}>Cancelar</button>
          </div>
        </div>
      )}

      {viva && (
        <div className="acoes" style={{ marginTop: 8 }}>
          {f.turmas_abertas.length === 0 ? (
            <span className="dica" style={{ margin: 0 }}>
              Nenhuma turma aberta para matricular. A turma nasce na tela Turmas.
            </span>
          ) : (
            <>
              <select value={turma} onChange={(e) => setTurma(e.target.value)} aria-label="Turma para matricular">
                <option value="">Matricular em…</option>
                {f.turmas_abertas.map((t) => (
                  <option key={t.id} value={t.id}>{t.produto ? `${t.produto} · ` : ""}{t.nome}</option>
                ))}
              </select>
              <button className="btn secundario" disabled={ocupado || !turma}
                      onClick={async () => { if (await matricular(turma)) setTurma(""); }}>
                Matricular
              </button>
            </>
          )}
        </div>
      )}
    </Secao>
  );
}

function Nps({ nps }) {
  if (nps.length === 0) return null;
  return (
    <Secao titulo="Notas (NPS)">
      <div className="cartao" style={{ padding: 0 }}>
        <table>
          <tbody>
            {nps.map((n) => (
              <tr key={n.id}>
                <td className="num" style={{ textAlign: "left" }}>
                  <span className={`etiqueta ${n.nota >= 9 ? "humano" : n.nota <= 6 ? "quente" : ""}`}>{n.nota}</span>
                </td>
                <td style={{ fontWeight: 400 }}>
                  {n.turma || "Turma"}
                  {n.comentario && <div className="dica" style={{ margin: "2px 0 0" }}>“{n.comentario}”</div>}
                </td>
                <td className="num" style={{ color: "var(--apagado)" }}>{data(n.respondido_em)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Secao>
  );
}

function Indicacoes({ f, aoTrocar }) {
  if (!f.indicado_por && f.indicou.length === 0) return null;
  const abrir = (x) => aoTrocar?.({ id: x.id, nome: x.nome, telefone_e164: x.telefone_e164 });
  const nome = (x) => x.nome || telefoneLegivel(x.telefone_e164) || "sem nome";
  return (
    <Secao titulo="Indicações">
      <div className="cartao" style={{ padding: 0 }}>
        <table>
          <tbody>
            {f.indicado_por && (
              <tr className="clicavel" onClick={() => abrir(f.indicado_por)}>
                <td style={{ fontWeight: 400 }}>Foi indicada por {nome(f.indicado_por)}</td>
                <td className="num" />
              </tr>
            )}
            {f.indicou.map((x) => (
              <tr key={x.id} className="clicavel" onClick={() => abrir(x)}>
                <td style={{ fontWeight: 400 }}>Indicou {nome(x)}</td>
                <td className="num"><span className="etiqueta">{NOME_INDICACAO[x.status] || x.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Secao>
  );
}

/**
 * Juntar e anonimizar: as duas ações que não se desfazem pelo painel. Ficam
 * no fim, fechadas, e cada uma pede uma confirmação que diz o que vai acontecer.
 */
function Cuidados({ cliente, atual, ocupado, mesclar, anonimizar }) {
  const [aberto, setAberto] = useState("");
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState(null);
  const [outra, setOutra] = useState(null);
  const [erro, setErro] = useState("");
  const [palavra, setPalavra] = useState("");

  async function procurar() {
    setErro(""); setOutra(null);
    try {
      const r = await chamar(`painel-contatos?cliente=${cliente.id}&busca=${encodeURIComponent(busca.trim())}`);
      setAchados((r.contatos || []).filter((x) => x.id !== atual.id).slice(0, 8));
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <Secao titulo="Cuidados">
      <div className="acoes">
        <button className="btn secundario" aria-expanded={aberto === "mesclar"}
                onClick={() => setAberto(aberto === "mesclar" ? "" : "mesclar")}>
          Juntar com outra ficha
        </button>
        <button className="btn perigo" aria-expanded={aberto === "anonimizar"}
                onClick={() => setAberto(aberto === "anonimizar" ? "" : "anonimizar")}>
          Apagar os dados da pessoa (LGPD)
        </button>
      </div>

      {aberto === "mesclar" && (
        <div className="cartao" style={{ marginTop: 8 }}>
          <p className="dica" style={{ margin: 0 }}>
            Use quando a mesma pessoa foi cadastrada duas vezes (outro telefone, outro e-mail).
            Procure a outra ficha pelo nome, telefone ou e-mail.
          </p>
          <div className="acoes">
            <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)}
                   onKeyDown={(e) => { if (e.key === "Enter" && busca.trim().length >= 2) procurar(); }}
                   placeholder="nome, telefone ou e-mail" aria-label="Procurar a outra ficha" style={{ minWidth: 220 }} />
            <button className="btn secundario" disabled={busca.trim().length < 2} onClick={procurar}>Procurar</button>
          </div>
          {erro && <div className="aviso erro" role="alert">{erro}</div>}
          {achados && achados.length === 0 && <p className="quadro-vazio">Ninguém com esse nome, telefone ou e-mail.</p>}
          {achados && achados.length > 0 && !outra && (
            <div className="cartao" style={{ padding: 0 }}>
              <table>
                <tbody>
                  {achados.map((x) => (
                    <tr key={x.id} className="clicavel" onClick={() => setOutra(x)}>
                      <td>{x.nome || "Sem nome"}{x.email ? ` · ${x.email}` : ""}</td>
                      <td style={{ fontFamily: "var(--mono)", fontSize: 12.5 }}>{telefoneLegivel(x.telefone_e164)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {outra && (
            <ConfirmarMescla
              fichas={[atual, outra]} ocupado={ocupado}
              aoConfirmar={mesclar}
              aoCancelar={() => setOutra(null)}
            />
          )}
        </div>
      )}

      {aberto === "anonimizar" && (
        <div className="cartao" style={{ marginTop: 8 }}>
          <div className="aviso erro">
            Isso apaga nome, telefone, e-mail e o texto de conversas, anotações e tarefas desta pessoa
            (e de quem foi juntado a ela). Ficam só os números de compras e matrículas, sem identificar
            ninguém, e o registro do que ela autorizou. <strong>Não tem como desfazer.</strong>
          </div>
          <label className="campo">
            <span>Para confirmar, escreva ANONIMIZAR</span>
            <input type="text" value={palavra} onChange={(e) => setPalavra(e.target.value)} autoComplete="off" />
          </label>
          <div className="acoes">
            <button className="btn perigo" disabled={ocupado || palavra.trim().toUpperCase() !== "ANONIMIZAR"}
                    onClick={anonimizar}>
              Anonimizar esta pessoa
            </button>
          </div>
        </div>
      )}
    </Secao>
  );
}

/**
 * Decide qual ficha fica quando duas (ou mais) são da mesma pessoa.
 * `fichas` são objetos com id, nome e telefone_e164; `aoConfirmar(fichas, idQueFica)`
 * faz a mescla e devolve true se deu certo.
 */
export function ConfirmarMescla({ fichas, ocupado, aoConfirmar, aoCancelar }) {
  const [fica, setFica] = useState(fichas[0].id);
  const [fazendo, setFazendo] = useState(false);
  const nome = (x) => x.nome || "Sem nome";

  async function confirmar() {
    setFazendo(true);
    try {
      if (await aoConfirmar(fichas, fica)) aoCancelar?.();
    } finally {
      setFazendo(false);
    }
  }

  return (
    <div className="mescla">
      <strong style={{ fontSize: 13.5 }}>Qual ficha fica?</strong>
      {fichas.map((x) => (
        <label key={x.id} className="mescla-opcao">
          <input type="radio" name="mescla-fica" checked={fica === x.id} onChange={() => setFica(x.id)} />
          <span>
            {nome(x)} <span style={{ fontFamily: "var(--mono)", fontSize: 12.5, color: "var(--apagado)" }}>
              {telefoneLegivel(x.telefone_e164)}{x.email ? ` · ${x.email}` : ""}
            </span>
          </span>
        </label>
      ))}
      <div className="aviso atencao">
        Tudo o que está na outra ficha (compras, matrículas, notas, autorizações, conversas, negócios e
        tarefas) passa para a que fica, e a outra some das listas. O telefone dela fica guardado como
        telefone extra. Se alguma das duas pediu para não receber disparo, a que fica também não recebe.
        <strong> O painel não tem botão para desfazer.</strong>
      </div>
      <div className="acoes">
        <button className="btn" disabled={ocupado || fazendo} onClick={confirmar}>
          {fazendo ? "Juntando…" : "Juntar as fichas"}
        </button>
        <button className="btn secundario" disabled={fazendo} onClick={aoCancelar}>Cancelar</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Linha do tempo: tudo o que aconteceu com a pessoa, num fluxo só.
// Carrega só quando abre (pode ser longa) e vai pedindo mais, página a página.

function LinhaDoTempo({ cliente, contatoId }) {
  const [aberta, setAberta] = useState(false);
  const [filtro, setFiltro] = useState("");
  const [eventos, setEventos] = useState(null);
  const [proximo, setProximo] = useState(null);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const eventosRef = useRef(null);
  eventosRef.current = eventos;

  useEffect(() => { setAberta(false); setFiltro(""); setEventos(null); setProximo(null); setAviso(""); setErro(""); }, [contatoId]);

  async function carregar({ depoisDe = null, tipos = filtro } = {}) {
    setCarregando(true); setErro("");
    try {
      const params = new URLSearchParams({ cliente: cliente.id, contato: contatoId, ver: "tempo", limite: "30" });
      if (depoisDe) params.set("antes", depoisDe);
      if (tipos) params.set("tipos", tipos);
      const r = await chamar(`painel-contatos?${params}`);
      const jaTinha = new Set((eventosRef.current || []).map((e) => `${e.tipo}-${e.ref_id}`));
      // A página seguinte começa NO instante em que a anterior terminou (para
      // não perder o resto de um grupo de eventos simultâneos): o que já está
      // na tela é descartado.
      setEventos((atuais) => {
        if (!depoisDe || !atuais) return r.eventos;
        const tenho = new Set(atuais.map((e) => `${e.tipo}-${e.ref_id}`));
        return [...atuais, ...r.eventos.filter((e) => !tenho.has(`${e.tipo}-${e.ref_id}`))];
      });
      // Página que não trouxe nada novo e aponta para o mesmo lugar: acabou
      // (evita um botão "Ver mais antigos" que nunca avança).
      setProximo(depoisDe && r.proximo === depoisDe && r.eventos.every((e) => jaTinha.has(`${e.tipo}-${e.ref_id}`)) ? null : r.proximo);
      setAviso(r.aviso || "");
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  function abrir(e) {
    const agora = e.currentTarget.open;
    setAberta(agora);
    if (agora && eventos === null) carregar();
  }

  function filtrar(tipos) {
    setFiltro(tipos);
    setEventos(null);
    carregar({ tipos });
  }

  return (
    <details open={aberta} onToggle={abrir}>
      <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 600 }}>Linha do tempo</summary>
      {aberta && (
        <div style={{ marginTop: 6 }}>
          <div className="tempo-filtros" role="group" aria-label="Filtrar a linha do tempo">
            {FILTROS_DA_LINHA.map(([valor, nome]) => (
              <button key={nome} type="button" className={`btn pequeno ${filtro === valor ? "" : "secundario"}`}
                aria-pressed={filtro === valor} disabled={carregando} onClick={() => filtrar(valor)}>
                {nome}
              </button>
            ))}
          </div>

          {erro && <div className="aviso erro" role="alert">{erro}</div>}
          {aviso && <div className="aviso atencao" role="status">{aviso}</div>}
          {eventos === null && !erro && <div className="vazio">Carregando…</div>}
          {eventos?.length === 0 && !erro && <div className="vazio">Nada por aqui ainda.</div>}

          {eventos?.length > 0 && (
            <ul className="tempo">
              {eventos.map((e) => (
                <li key={`${e.tipo}-${e.ref_id}`}>
                  <time dateTime={e.quando}>{hora(e.quando)}</time>
                  <div>
                    <span className="etiqueta">{ROTULO_TIPO[e.tipo] || e.tipo}</span>
                    {e.tipo === "mensagem" && <span className="tempo-autor">{e.titulo.toLowerCase()} </span>}
                    <span className="tempo-texto">{descreverEvento(e)}</span>
                    {e.autor && <span className="tempo-autor"> · {e.autor}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {proximo && (
            <div className="acoes" style={{ marginTop: 8 }}>
              <button type="button" className="btn pequeno secundario" disabled={carregando} onClick={() => carregar({ depoisDe: proximo })}>
                {carregando ? "Carregando…" : "Ver mais antigos"}
              </button>
            </div>
          )}
        </div>
      )}
    </details>
  );
}
