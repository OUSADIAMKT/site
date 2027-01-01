import { useState, useEffect } from "react";
import { chamar } from "./api.js";
import CabecalhoPagina from "./CabecalhoPagina.jsx";

// Rank dos jogos do site (/jogos). O filtro de nomes barra o grosso, mas não
// tudo, e o placar vem do celular: aqui se tira quem não deveria estar na lista.

function quando(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("pt-BR", { timeZone: "America/Belem", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export default function RankJogos() {
  const [dados, setDados] = useState(null);
  const [jogo, setJogo] = useState("");
  const [erro, setErro] = useState("");

  async function carregar() {
    try { setDados(await chamar("painel-jogos")); setErro(""); } catch (e) { setErro(e.message); }
  }
  useEffect(() => { carregar(); }, []);

  async function tirar(l) {
    if (!confirm(`Tirar "${l.nome}" (${l.cidade}, ${l.pontos} pontos) do rank? Sai da lista geral e da semana.`)) return;
    try { await chamar("painel-jogos", { method: "POST", body: { jogo: l.jogo, chave: l.chave } }); carregar(); } catch (e) { setErro(e.message); }
  }

  const linhas = (dados?.linhas || []).filter((l) => !jogo || l.jogo === jogo);
  return (
    <>
      <CabecalhoPagina titulo="Rank dos jogos" resumo={dados ? `${linhas.length} no rank` : null}>
        Quem aparece nos ranks dos jogos do site, do mais recente para o mais antigo.
        Tire daqui nome feio ou placar que não parece de verdade.
      </CabecalhoPagina>

      {erro && <div className="aviso erro" role="alert">{erro}</div>}

      {dados && (
        <div style={{ marginBottom: 12 }}>
          <select value={jogo} onChange={(e) => setJogo(e.target.value)} aria-label="Jogo">
            <option value="">Todos os jogos</option>
            {Object.entries(dados.jogos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      )}

      {dados === null ? (
        <div className="vazio">Carregando…</div>
      ) : linhas.length === 0 ? (
        <div className="vazio">Ninguém no rank ainda.</div>
      ) : (
        <div className="cartao">
          <table>
            <thead>
              <tr><th>Nome</th><th>Cidade</th><th>Pontos</th><th>Jogo</th><th>Quando</th><th></th></tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.jogo + l.chave}>
                  <td>{l.nome}</td>
                  <td>{l.cidade}</td>
                  <td>{l.pontos}</td>
                  <td>{dados.jogos[l.jogo]}</td>
                  <td>{quando(l.atingido_em)}</td>
                  <td style={{ textAlign: "right" }}><button className="btn perigo pequeno" onClick={() => tirar(l)}>Tirar do rank</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
