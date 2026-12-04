import { useState, useEffect } from "react";
import { chamar } from "./api.js";
import Gaveta from "./Gaveta.jsx";
import CabecalhoPagina from "./CabecalhoPagina.jsx";

// Turmas: onde as matrículas acontecem.
//
// Venda de curso entra no LTV sozinha, mas só vira matrícula se o produto tem
// uma turma aberta (api/_ltv.js). Sem turma cadastrada a pessoa compra e não
// aparece em turma nenhuma. É aqui que a turma nasce, que se vê quem está nela
// e como foi o NPS, e que se conclui no fim: concluir passa os alunos que ainda
// cursavam para ex-aluno de uma vez.
//
// Turma não se apaga: matrícula, nota e pedido já apontam para ela. O caminho
// é cancelar (se ninguém estuda nela) ou concluir.

const NOME_STATUS = {
  planejada: "planejada", em_andamento: "em andamento", concluida: "concluída", cancelada: "cancelada",
};
const NOME_MATRICULA = { ativa: "cursando", concluida: "concluiu", desistente: "desistiu", cancelada: "cancelada" };

// Colunas `date` chegam como "2026-05-01". `new Date()` leria isso como meia-noite
// UTC e, no Brasil, mostraria o dia anterior; por isso a conta é no texto.
function dia(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : "";
}

function periodo(t) {
  if (!t.inicio && !t.fim) return "sem datas";
  if (t.inicio && t.fim) return `${dia(t.inicio)} a ${dia(t.fim)}`;
  return t.inicio ? `começa em ${dia(t.inicio)}` : `termina em ${dia(t.fim)}`;
}

function telefoneLegivel(e164) {
  const n = String(e164 || "").replace(/\D/g, "");
  if (n.length < 12) return e164 || "";
  const resto = n.slice(4);
  const meio = resto.length === 9 ? `${resto.slice(0, 5)}-${resto.slice(5)}` : `${resto.slice(0, 4)}-${resto.slice(4)}`;
  return `+55 ${n.slice(2, 4)} ${meio}`;
}

const aberta = (t) => t.status === "planejada" || t.status === "em_andamento";

function Nps({ t }) {
  if (!t.respostas_nps) return <span style={{ color: "var(--apagado)" }}>sem notas</span>;
  return (
    <>
      <span className={`etiqueta ${t.nps >= 50 ? "humano" : t.nps < 0 ? "quente" : ""}`}>NPS {t.nps}</span>
      <div className="dica" style={{ margin: 0 }}>{t.respostas_nps} {t.respostas_nps === 1 ? "nota" : "notas"} · média {String(t.nota_media).replace(".", ",")}</div>
    </>
  );
}

export default function Turmas({ cliente }) {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState("");
  const [aberto, setAberto] = useState(null); // turma aberta na gaveta
  const [editando, setEditando] = useState(null); // {} = nova; turma = edição

  async function carregar() {
    try {
      setD(await chamar(`painel-turmas?cliente=${cliente.id}`));
      setErro("");
    } catch (e) {
      setErro(e.message);
    }
  }

  useEffect(() => { setD(null); setAberto(null); setEditando(null); carregar(); }, [cliente.id]);

  if (erro && !d) return <div className="aviso erro" role="alert">{erro}</div>;
  if (!d) return <div className="vazio">Carregando…</div>;

  const turmas = d.turmas;
  const semProduto = d.produtos.length === 0;

  return (
    <>
      <CabecalhoPagina titulo={<>Turmas de {cliente.nome}</>}>
        Uma venda de curso só vira matrícula quando o produto tem uma turma aberta. Crie a turma
        antes de abrir a venda, e conclua quando ela terminar: quem estava cursando passa a ex-aluno.
      </CabecalhoPagina>

      <div className="acoes">
        <button className="btn" disabled={semProduto} onClick={() => setEditando({})}>Nova turma</button>
        <span className="dica" style={{ margin: 0 }}>
          {turmas.length} {turmas.length === 1 ? "turma" : "turmas"}
          {semProduto && " · cadastre um produto em Configurações antes"}
        </span>
      </div>

      {erro && <div className="aviso erro" role="alert">{erro}</div>}

      {turmas.length === 0 ? (
        <div className="vazio">
          {semProduto
            ? "Nenhum produto cadastrado. Cadastre o curso em Configurações e volte aqui para abrir a primeira turma."
            : "Nenhuma turma ainda. Abra a primeira para as próximas vendas virarem matrícula."}
        </div>
      ) : (
        <div className="cartao">
          <table>
            <thead>
              <tr>
                <th>Turma</th>
                <th>Estado</th>
                <th className="num">Cursando</th>
                <th className="num">Concluíram</th>
                <th className="num">Saíram</th>
                <th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {turmas.map((t) => (
                <tr key={t.id} className="clicavel" onClick={() => setAberto(t)}>
                  <td>
                    {t.produto || "Produto"} · {t.nome}
                    <div className="dica" style={{ margin: 0 }}>{periodo(t)}</div>
                  </td>
                  <td>
                    <span className={`etiqueta ${t.status === "em_andamento" ? "humano" : t.status === "cancelada" ? "quente" : ""}`}>
                      {NOME_STATUS[t.status] || t.status}
                    </span>
                  </td>
                  <td className="num">{t.ativas}</td>
                  <td className="num">{t.concluidas}</td>
                  <td className="num">{t.saidas}</td>
                  <td><Nps t={t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editando && (
        <Gaveta titulo={editando.id ? `Editar ${editando.nome}` : "Nova turma"} aoFechar={() => setEditando(null)}>
          <Formulario
            cliente={cliente} turma={editando} produtos={d.produtos}
            aoSalvar={async () => { setEditando(null); setAberto(null); await carregar(); }}
          />
        </Gaveta>
      )}

      {aberto && !editando && (
        <Gaveta titulo={`${aberto.produto || "Produto"} · ${aberto.nome}`} aoFechar={() => setAberto(null)}>
          <Alunos
            cliente={cliente} turma={aberto}
            aoEditar={() => setEditando(aberto)}
            aoMudar={async () => { await carregar(); }}
          />
        </Gaveta>
      )}
    </>
  );
}

function Formulario({ cliente, turma, produtos, aoSalvar }) {
  const nova = !turma.id;
  const encerrada = !nova && !aberta(turma);
  const [f, setF] = useState(() => ({
    produto_id: turma.produto_id || "",
    nome: turma.nome || "",
    inicio: turma.inicio ? String(turma.inicio).slice(0, 10) : "",
    fim: turma.fim ? String(turma.fim).slice(0, 10) : "",
    status: turma.status || "planejada",
  }));
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const pega = (campo) => (e) => setF({ ...f, [campo]: e.target.value });

  async function salvar() {
    setSalvando(true); setErro("");
    try {
      const dados = {
        nome: f.nome, inicio: f.inicio || null, fim: f.fim || null,
        ...(nova ? { produto_id: f.produto_id } : { id: turma.id }),
        ...(encerrada ? {} : { status: f.status }),
      };
      await chamar(`painel-turmas?cliente=${cliente.id}`, { method: "POST", body: { acao: "salvar", dados } });
      await aoSalvar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="conversa-painel">
      {erro && <div className="aviso erro" role="alert">{erro}</div>}
      {encerrada && (
        <div className="aviso">
          Turma {NOME_STATUS[turma.status]}: dá para corrigir o nome e as datas, mas ela não reabre.
        </div>
      )}
      <div className="ficha-grade">
        <label className="largo">
          <span>Produto</span>
          <select value={f.produto_id} onChange={pega("produto_id")} disabled={!nova}>
            <option value="">Escolha o produto…</option>
            {produtos.filter((p) => p.ativo || p.id === f.produto_id).map((p) => (
              <option key={p.id} value={p.id}>{p.nome}</option>
            ))}
          </select>
        </label>
        <label className="largo">
          <span>Nome da turma</span>
          <input type="text" value={f.nome} onChange={pega("nome")} maxLength={120} placeholder="ex.: Turma 3, ou Maio/2027" />
        </label>
        <label>
          <span>Começa em</span>
          <input type="date" value={f.inicio} onChange={pega("inicio")} />
        </label>
        <label>
          <span>Termina em</span>
          <input type="date" value={f.fim} onChange={pega("fim")} />
        </label>
        {!encerrada && (
          <label className="largo">
            <span>Estado</span>
            <select value={f.status} onChange={pega("status")}>
              <option value="planejada">planejada (já recebe matrículas)</option>
              <option value="em_andamento">em andamento</option>
              {!nova && <option value="cancelada">cancelada</option>}
            </select>
          </label>
        )}
      </div>
      {nova && (
        <p className="dica" style={{ margin: 0 }}>
          O produto não muda depois: matrícula, pedido e nota já ficam presos a ele. O nome não pode
          repetir dentro do mesmo produto.
        </p>
      )}
      <div className="acoes">
        <button className="btn" disabled={salvando || !f.nome.trim() || (nova && !f.produto_id)} onClick={salvar}>
          {salvando ? "Salvando…" : nova ? "Criar turma" : "Salvar"}
        </button>
      </div>
    </div>
  );
}

function Alunos({ cliente, turma, aoEditar, aoMudar }) {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [feito, setFeito] = useState("");

  async function carregar() {
    try {
      setD(await chamar(`painel-turmas?cliente=${cliente.id}&turma=${turma.id}`));
    } catch (e) {
      setErro(e.message);
    }
  }

  useEffect(() => { setD(null); setErro(""); setFeito(""); setConfirmando(false); carregar(); }, [turma.id]);

  async function concluir() {
    setOcupado(true); setErro("");
    try {
      const r = await chamar(`painel-turmas?cliente=${cliente.id}`, { method: "POST", body: { acao: "concluir", id: turma.id } });
      setFeito(`Turma concluída. ${r.concluidos} ${r.concluidos === 1 ? "aluno concluiu" : "alunos concluíram"}.`);
      setConfirmando(false);
      await carregar();
      await aoMudar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  if (erro && !d) return <div className="aviso erro" role="alert">{erro}</div>;
  if (!d) return <div className="vazio">Carregando…</div>;

  const t = d.turma;
  const cursando = d.alunos.filter((a) => a.status === "ativa").length;

  return (
    <div className="conversa-painel">
      <p className="dica" style={{ margin: 0 }}>
        {NOME_STATUS[t.status] || t.status} · {periodo(t)}
      </p>

      {erro && <div className="aviso erro" role="alert">{erro}</div>}
      {feito && <div className="aviso ok" role="status">{feito}</div>}

      <div className="acoes">
        <button className="btn secundario" onClick={aoEditar}>Editar</button>
        {aberta(t) && !confirmando && (
          <button className="btn" onClick={() => setConfirmando(true)}>Concluir turma</button>
        )}
      </div>

      {confirmando && (
        <div className="aviso atencao">
          Concluir a turma passa {cursando} {cursando === 1 ? "aluno que ainda cursa" : "alunos que ainda cursam"} para
          ex-aluno e fecha a turma para novas matrículas. Se errar com alguém, dá para corrigir a matrícula
          dele na ficha.
          <div className="acoes" style={{ marginTop: 8 }}>
            <button className="btn" disabled={ocupado} onClick={concluir}>{ocupado ? "Concluindo…" : "Concluir"}</button>
            <button className="btn secundario" disabled={ocupado} onClick={() => setConfirmando(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {d.alunos.length === 0 ? (
        <p className="quadro-vazio">
          Ninguém matriculado ainda. Quando uma venda deste produto chegar, a pessoa entra aqui; também
          dá para matricular à mão pela ficha do contato.
        </p>
      ) : (
        <div className="cartao" style={{ padding: 0 }}>
          <table>
            <tbody>
              {d.alunos.map((a) => (
                <tr key={a.matricula_id}>
                  <td style={{ fontWeight: 400 }}>
                    {a.anonimizado ? <span style={{ color: "var(--apagado)" }}>pessoa anonimizada</span> : (a.nome || "Sem nome")}
                    {a.telefone_e164 && (
                      <div className="dica" style={{ margin: 0, fontFamily: "var(--mono)" }}>{telefoneLegivel(a.telefone_e164)}</div>
                    )}
                  </td>
                  <td>
                    <span className={`etiqueta ${a.status === "ativa" ? "humano" : a.status === "desistente" || a.status === "cancelada" ? "quente" : ""}`}>
                      {NOME_MATRICULA[a.status] || a.status}
                    </span>
                    <div className="dica" style={{ margin: 0 }}>{a.origem === "compra" ? "compra" : "à mão"}</div>
                  </td>
                  <td className="num">{a.progresso === null ? "" : `${Math.round(a.progresso)}%`}</td>
                  <td className="num">
                    {a.nps === null
                      ? <span style={{ color: "var(--apagado)" }}>sem nota</span>
                      : <span className={`etiqueta ${a.nps >= 9 ? "humano" : a.nps <= 6 ? "quente" : ""}`}>{a.nps}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
