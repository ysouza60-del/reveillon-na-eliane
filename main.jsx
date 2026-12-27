import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import "./style.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const configured = Boolean(supabaseUrl && anonKey && !supabaseUrl.includes("SEU-PROJETO") && !anonKey.includes("SUA_CHAVE"));
const supabase = configured ? createClient(supabaseUrl, anonKey) : null;
const apiUrl = configured ? `${supabaseUrl}/functions/v1/reveillon-api` : "";

async function api(action, payload = {}, token = "") {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: anonKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ action, ...payload })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) throw new Error(data.error || "Não foi possível concluir. Tente novamente.");
  return data;
}

function App() {
  const [page, setPage] = useState("home");
  const [choice, setChoice] = useState("");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [modality, setModality] = useState("inimigo");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [session, setSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [adminBusy, setAdminBusy] = useState(false);

  function go(next) { setNotice(""); setPage(next); }
  function startChoice(value) { setChoice(value); setName(""); setPin(""); go("register"); }

  async function submitRegister(e) {
    e.preventDefault(); setNotice(""); setBusy(true);
    try {
      await api("register", { name: name.trim(), pin, choice });
      setNotice("Inscrição realizada com sucesso! Guarde seu código secreto.");
      setName(""); setPin("");
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }

  async function submitLookup(e) {
    e.preventDefault(); setNotice(""); setBusy(true);
    try {
      const data = await api("lookup", { name: name.trim(), pin, modality });
      setNotice(`Você tirou: ${data.result}`);
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }

  async function loginAdmin(e) {
    e.preventDefault(); setNotice(""); setAdminBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: adminEmail, password: adminPassword });
      if (error) throw error;
      setSession(data.session); await loadParticipants(data.session.access_token); go("admin");
    } catch (err) { setNotice(err.message || "Não foi possível entrar."); }
    finally { setAdminBusy(false); }
  }

  async function loadParticipants(token = session?.access_token) {
    if (!token) return;
    try {
      const data = await api("admin_list", {}, token);
      setParticipants(data.participants || []);
    } catch (err) { setNotice(err.message); }
  }

  async function adminAction(action, mod) {
    setNotice(""); setAdminBusy(true);
    try {
      await api(action, { modality: mod }, session.access_token);
      setNotice(action === "draw" ? "Sorteio realizado!" : action === "release" ? "Resultados liberados!" : "Inscrições encerradas!");
      await loadParticipants();
    } catch (err) { setNotice(err.message); }
    finally { setAdminBusy(false); }
  }

  async function logout() {
    await supabase.auth.signOut(); setSession(null); setParticipants([]); go("home");
  }

  if (!configured) return <main className="setup"><div className="glass setup-card"><span className="eyebrow">RÉVEILLON NA ELIANE</span><h1>Falta conectar o Supabase</h1><p>O site está pronto, mas precisa das duas variáveis públicas do seu projeto para funcionar.</p><p>Na Vercel, adicione <b>VITE_SUPABASE_URL</b> e <b>VITE_SUPABASE_ANON_KEY</b> em Settings → Environment Variables.</p><small>Use somente a chave anon/public. Nunca use a service_role no site.</small></div></main>;

  return <main className="app-shell">
    <div className="orb orb-one"></div><div className="orb orb-two"></div><div className="orb orb-three"></div>
    <header className="topbar"><button className="brand" onClick={() => go("home")}>Réveillon <i>na Eliane</i></button><button className="admin-link" onClick={() => go(session ? "admin" : "admin-login")}>Área da organização</button></header>
    <section className="content">
      {page === "home" && <div className="hero glass">
        <span className="eyebrow">UMA NOITE, DUAS BRINCADEIRAS</span>
        <h1>Réveillon<br/><em>na Eliane</em></h1>
        <p className="intro">Prepare-se para a diversão.</p>
        <div className="date-pill">O sorteio será realizado no dia 27</div>
        <div className="actions"><button className="primary" onClick={() => go("choice")}>Fazer inscrição</button><button className="secondary" onClick={() => { setName(""); setPin(""); go("lookup"); }}>Ver meu amigo sorteado</button></div>
        <p className="hint">Disponível a partir do dia 27</p>
      </div>}

      {page === "choice" && <div className="panel glass"><button className="back" onClick={() => go("home")}>← Voltar</button><span className="eyebrow">SUA PARTICIPAÇÃO</span><h2>Escolha sua participação</h2><div className="choice-list">
        <button onClick={() => startChoice("inimigo")}><b>Apenas Inimigo Oculto</b><span>Uma brincadeira cheia de surpresas.</span></button>
        <button onClick={() => startChoice("alcoolatra")}><b>Apenas Alcoólatra Oculto</b><span>Entre nessa rodada também.</span></button>
        <button onClick={() => startChoice("both")}><b>Participar dos dois</b><span>Faça uma inscrição para as duas brincadeiras.</span></button>
      </div></div>}

      {page === "register" && <div className="panel glass"><button className="back" onClick={() => go("choice")}>← Voltar</button><span className="eyebrow">FAZER INSCRIÇÃO</span><h2>Seus dados</h2><p className="muted">Preencha com atenção para garantir sua participação.</p><form onSubmit={submitRegister}>
        <label>Seu nome<input value={name} onChange={e=>setName(e.target.value)} placeholder="Digite seu nome" maxLength="80" required /></label>
        <div className="pin-explain">Crie um código de 4 números e guarde-o! Você precisará dele para descobrir quem tirou no sorteio. Sem esse código, não conseguirá consultar seu resultado.</div>
        <label>Código secreto<input inputMode="numeric" pattern="[0-9]{4}" maxLength="4" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,"").slice(0,4))} placeholder="••••" required /></label>
        <button className="primary full" disabled={busy}>{busy ? "Salvando..." : "Salvar minha inscrição"}</button>
      </form>{notice && <p className="notice">{notice}</p>}</div>}

      {page === "lookup" && <div className="panel glass"><button className="back" onClick={() => go("home")}>← Voltar</button><span className="eyebrow">CONSULTA INDIVIDUAL</span><h2>Quem você tirou?</h2><form onSubmit={submitLookup}>
        <label>Escolha a brincadeira<select value={modality} onChange={e=>setModality(e.target.value)}><option value="inimigo">Inimigo Oculto</option><option value="alcoolatra">Alcoólatra Oculto</option></select></label>
        <label>Seu nome<input value={name} onChange={e=>setName(e.target.value)} placeholder="Digite seu nome" required /></label>
        <label>Seu código secreto<input inputMode="numeric" pattern="[0-9]{4}" maxLength="4" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,"").slice(0,4))} placeholder="4 números" required /></label>
        <button className="primary full" disabled={busy}>{busy ? "Consultando..." : "Ver meu resultado"}</button>
      </form>{notice && <p className="notice result">{notice}</p>}</div>}

      {page === "admin-login" && <div className="panel glass"><button className="back" onClick={() => go("home")}>← Voltar</button><span className="eyebrow">ACESSO RESTRITO</span><h2>Área da organização</h2><form onSubmit={loginAdmin}>
        <label>E-mail<input type="email" value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} required /></label>
        <label>Senha<input type="password" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} required /></label>
        <button className="primary full" disabled={adminBusy}>{adminBusy ? "Entrando..." : "Entrar"}</button>
      </form>{notice && <p className="notice">{notice}</p>}</div>}

      {page === "admin" && session && <div className="panel glass admin-panel"><div className="admin-head"><div><span className="eyebrow">PAINEL PRIVADO</span><h2>Organização</h2></div><button className="secondary small" onClick={logout}>Sair</button></div>
        <p className="muted">Gerencie cada brincadeira separadamente. Os pares sorteados não são exibidos aqui.</p>
        <button className="secondary full refresh" onClick={()=>loadParticipants()}>Atualizar participantes</button>
        <div className="participant-list"><h3>Inscrições recebidas</h3>{participants.length ? participants.map((p,i)=><div className="participant" key={`${p.participant_name}-${p.modality}-${i}`}><span>{p.participant_name}</span><small>{p.modality === "inimigo" ? "Inimigo Oculto" : "Alcoólatra Oculto"}</small></div>) : <p className="muted">Nenhuma inscrição encontrada.</p>}</div>
        {["inimigo","alcoolatra"].map(mod=><div className="admin-actions" key={mod}><h3>{mod === "inimigo" ? "Inimigo Oculto" : "Alcoólatra Oculto"}</h3><button className="secondary full" disabled={adminBusy} onClick={()=>adminAction("close",mod)}>Encerrar inscrições</button><button className="secondary full" disabled={adminBusy} onClick={()=>adminAction("draw",mod)}>Realizar sorteio</button><button className="primary full" disabled={adminBusy} onClick={()=>adminAction("release",mod)}>Liberar resultados</button></div>)}
        {notice && <p className="notice">{notice}</p>}
      </div>}
    </section>
    <footer>Feito para celebrar juntos <span>✦</span></footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
