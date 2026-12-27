
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import "./style.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);
const API = `${supabaseUrl}/functions/v1/reveillon-api`;

async function request(action, data = {}, token = "") {
  const response = await fetch(API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ action, ...data }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Ocorreu um erro.");
  return result;
}

function App() {
  const [page, setPage] = useState("home");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [choice, setChoice] = useState("inimigo");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [modality, setModality] = useState("inimigo");
  const [result, setResult] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState("");
  const [participants, setParticipants] = useState([]);

  function go(next) {
    setNotice("");
    setResult("");
    setPage(next);
  }

  async function register(e) {
    e.preventDefault();
    setLoading(true);
    setNotice("");
    try {
      const data = await request("register", { name, pin, choice });
      setNotice(data.message || "Inscrição realizada com sucesso!");
      setName("");
      setPin("");
    } catch (err) {
      setNotice(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function lookup(e) {
    e.preventDefault();
    setLoading(true);
    setNotice("");
    setResult("");
    try {
      const data = await request("lookup", { name, pin, modality });
      setResult(data.result);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function login(e) {
    e.preventDefault();
    setLoading(true);
    setNotice("");
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      setSession(data.session.access_token);
      setPage("admin");
      await loadParticipants(data.session.access_token);
    } catch (err) {
      setNotice(err.message || "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }

  async function loadParticipants(token = session) {
    try {
      const data = await request("admin_list", {}, token);
      setParticipants(data.participants || []);
    } catch (err) {
      setNotice(err.message);
    }
  }

  async function adminAction(action, selected) {
    setLoading(true);
    setNotice("");
    try {
      const data = await request(action, { modality: selected }, session);
      setNotice(data.message || "Ação realizada com sucesso!");
      await loadParticipants();
    } catch (err) {
      setNotice(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setSession("");
    setParticipants([]);
    go("home");
  }

  return (
    <div className="app-shell">
      <div className="orb orb-one" />
      <div className="orb orb-two" />
      <div className="orb orb-three" />

      <header className="topbar">
        <button className="brand" onClick={() => go("home")}>
          Réveillon <i>na Eliane</i>
        </button>
        <button className="admin-link" onClick={() => go("admin-login")}>
          Administração
        </button>
      </header>

      <main className="content">
        {page === "home" && (
          <section className="glass hero">
            <div className="eyebrow">NOSSA BRINCADEIRA DE FIM DE ANO</div>
            <h1>Réveillon<br /><em>na Eliane</em></h1>
            <p className="intro">Prepare-se para descobrir quem você tirou!</p>
            <div className="date-pill">O sorteio será realizado no dia 27</div>
            <div className="actions">
              <button className="primary" onClick={() => go("choose")}>
                Fazer inscrição
              </button>
              <button className="secondary" onClick={() => go("lookup")}>
                Ver meu amigo sorteado
              </button>
            </div>
            <p className="hint">Disponível a partir do dia 27</p>
          </section>
        )}

        {page === "choose" && (
          <section className="glass panel">
            <button className="back" onClick={() => go("home")}>← Voltar</button>
            <div className="eyebrow">ESCOLHA SUA BRINCADEIRA</div>
            <h2>Como quer participar?</h2>
            <p className="muted">Você pode entrar em uma ou nas duas brincadeiras.</p>
            <div className="choice-list">
              <button onClick={() => { setChoice("inimigo"); go("register"); }}>
                <b>Apenas Inimigo Oculto</b>
                <span>Participe desta brincadeira.</span>
              </button>
              <button onClick={() => { setChoice("alcoolatra"); go("register"); }}>
                <b>Apenas Alcoólatra Oculto</b>
                <span>Participe desta brincadeira.</span>
              </button>
              <button onClick={() => { setChoice("both"); go("register"); }}>
                <b>Participar dos dois</b>
                <span>Uma inscrição para as duas brincadeiras.</span>
              </button>
            </div>
          </section>
        )}

        {page === "register" && (
          <section className="glass panel">
            <button className="back" onClick={() => go("choose")}>← Voltar</button>
            <div className="eyebrow">SUA INSCRIÇÃO</div>
            <h2>Entre na brincadeira</h2>
            <form onSubmit={register}>
              <label>Seu nome
                <input value={name} onChange={e => setName(e.target.value)} required maxLength="80" placeholder="Digite seu nome" />
              </label>
              <label>Crie seu código secreto de 4 números
                <input value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" pattern="[0-9]{4}" required placeholder="Ex.: 1234" />
              </label>
              <div className="pin-explain">
                Crie um código de 4 números e guarde-o! Você precisará dele para descobrir quem tirou no sorteio. Sem esse código, não conseguirá consultar seu resultado.
              </div>
              <button className="primary full" disabled={loading}>
                {loading ? "Enviando..." : "Confirmar inscrição"}
              </button>
            </form>
            {notice && <p className="notice">{notice}</p>}
          </section>
        )}

        {page === "lookup" && (
          <section className="glass panel">
            <button className="back" onClick={() => go("home")}>← Voltar</button>
            <div className="eyebrow">CONSULTA INDIVIDUAL</div>
            <h2>Quem você tirou?</h2>
            <form onSubmit={lookup}>
              <label>Escolha a brincadeira
                <select value={modality} onChange={e => setModality(e.target.value)}>
                  <option value="inimigo">Inimigo Oculto</option>
                  <option value="alcoolatra">Alcoólatra Oculto</option>
                </select>
              </label>
              <label>Seu nome
                <input value={name} onChange={e => setName(e.target.value)} required />
              </label>
              <label>Seu código secreto
                <input value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" pattern="[0-9]{4}" required />
              </label>
              <button className="primary full" disabled={loading}>
                {loading ? "Consultando..." : "Ver meu resultado"}
              </button>
            </form>
            {result && <div className="notice result">Você tirou: {result}</div>}
            {notice && <p className="notice">{notice}</p>}
          </section>
        )}

        {page === "admin-login" && (
          <section className="glass panel">
            <button className="back" onClick={() => go("home")}>← Voltar</button>
            <div className="eyebrow">ÁREA RESTRITA</div>
            <h2>Administração</h2>
            <form onSubmit={login}>
              <label>E-mail
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
              </label>
              <label>Senha
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
              </label>
              <button className="primary full" disabled={loading}>
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
            {notice && <p className="notice">{notice}</p>}
          </section>
        )}

        {page === "admin" && session && (
          <section className="glass panel admin-panel">
            <div className="admin-head">
              <div><div className="eyebrow">PAINEL RESTRITO</div><h2>Gerenciar brincadeiras</h2></div>
              <button className="secondary small" onClick={logout}>Sair</button>
            </div>
            <button className="secondary full refresh" onClick={() => loadParticipants()}>
              Atualizar participantes
            </button>
            <div className="admin-actions">
              {["inimigo", "alcoolatra"].map(m => (
                <div key={m}>
                  <h3>{m === "inimigo" ? "Inimigo Oculto" : "Alcoólatra Oculto"}</h3>
                  <button className="secondary full" disabled={loading} onClick={() => adminAction("close", m)}>Encerrar inscrições</button>
                  <button className="primary full" disabled={loading} onClick={() => adminAction("draw", m)}>Realizar sorteio</button>
                  <button className="secondary full" disabled={loading} onClick={() => adminAction("release", m)}>Liberar consulta</button>
                </div>
              ))}
            </div>
            <div className="participant-list">
              <h3>Participantes inscritos</h3>
              {participants.length === 0 ? <p className="muted">Nenhum participante listado.</p> :
                participants.map((p, i) => (
                  <div className="participant" key={i}>
                    <span>{p.participant_name}</span>
                    <small>{p.modality === "inimigo" ? "Inimigo Oculto" : "Alcoólatra Oculto"}</small>
                  </div>
                ))}
            </div>
            {notice && <p className="notice">{notice}</p>}
          </section>
        )}
      </main>

      <footer>Uma noite especial, uma brincadeira entre amigos.</footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
