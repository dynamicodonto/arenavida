import { useState, useEffect, useRef } from "react";
import { createClient } from "@supabase/supabase-js";

// ─── SUPABASE CLIENT ───────────────────────────────────────────────────────────
const SUPA_URL  = "https://bqzyhslapqvapekhnpmb.supabase.co";
const SUPA_ANON = "sb_publishable_Ke5C9olnFadmw1PL14OHcA_gRRgw82G";
const sb = createClient(SUPA_URL, SUPA_ANON);

// ─── CONSTANTS ─────────────────────────────────────────────────────────────────
const SPORTS = [
  { id: "volei",   label: "Vôlei",        emoji: "🏐" },
  { id: "beach",   label: "Beach Tennis", emoji: "🎾" },
  { id: "futebol", label: "Futebol",      emoji: "⚽" },
];
const ID_OPTIONS = ["Pastor","Coordenador","Líder de Ministério","Líder de LGF"];
const START_H = 8, END_H = 22;

// ─── UTILS ─────────────────────────────────────────────────────────────────────
const maskPhone = (v) => {
  const d = v.replace(/\D/g,"").slice(0,11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 7) return `(${d.slice(0,2)}) ${d.slice(2)}`;
  return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;
};

const localDateStr = (date) =>
  `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;

const parseLocalDate = (str) => {
  const [y,m,d] = str.split("-").map(Number);
  return new Date(y, m-1, d);
};

const formatDisplayDate = (str) =>
  parseLocalDate(str).toLocaleDateString("pt-BR", { weekday:"long", day:"2-digit", month:"long", year:"numeric" });

const generateSlots = (slotMin) => {
  const slots = [];
  let cur = START_H * 60;
  while (cur + slotMin <= END_H * 60) {
    const h = Math.floor(cur/60), m = cur%60;
    slots.push(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
    cur += slotMin;
  }
  return slots;
};

const waLink = (phone, msg) => {
  const num = phone.replace(/\D/g,"");
  const full = num.length === 11 ? `55${num}` : num;
  return `https://wa.me/${full}?text=${encodeURIComponent(msg)}`;
};

// ─── SESSION (memory only — no localStorage) ───────────────────────────────────
let _session = null;
const getSession  = () => _session;
const setSession  = (s) => { _session = s; };
const clearSession= () => { _session = null; };

// ─── SHARED STYLES ─────────────────────────────────────────────────────────────
const INP = { width:"100%", padding:"12px 14px", borderRadius:10, border:"1px solid #1e3a5f",
  background:"#0f172a", color:"#e2e8f0", fontSize:14, outline:"none", boxSizing:"border-box" };
const BTN = { width:"100%", padding:"14px", borderRadius:12, border:"none", cursor:"pointer",
  fontWeight:700, fontSize:15, transition:"all 0.2s" };

// ─── LOADING SPINNER ───────────────────────────────────────────────────────────
const Spinner = () => (
  <div style={{ display:"flex", alignItems:"center", justifyContent:"center", padding:40 }}>
    <div style={{ width:32, height:32, borderRadius:"50%", border:"3px solid #1e3a5f",
      borderTop:"3px solid #0ea5e9", animation:"spin 0.8s linear infinite" }} />
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>
);

// ─── TOAST ─────────────────────────────────────────────────────────────────────
function Toast({ msg }) {
  if (!msg) return null;
  return (
    <div style={{ position:"fixed", top:16, left:"50%", transform:"translateX(-50%)",
      background:"#0ea5e9", color:"#fff", padding:"10px 22px", borderRadius:20,
      fontWeight:700, fontSize:14, zIndex:9999, boxShadow:"0 4px 20px #0ea5e940", whiteSpace:"nowrap" }}>
      {msg}
    </div>
  );
}

// ─── MINI BAR ──────────────────────────────────────────────────────────────────
function MiniBar({ label, value, max, color }) {
  return (
    <div style={{ marginBottom:8 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
        <span style={{ color:"#94a3b8", fontSize:12 }}>{label}</span>
        <span style={{ color:"#e2e8f0", fontSize:12, fontWeight:700 }}>{value}</span>
      </div>
      <div style={{ background:"#1e293b", borderRadius:4, height:6 }}>
        <div style={{ width:`${max>0?(value/max)*100:0}%`, background:color, borderRadius:4, height:6, transition:"width 0.5s" }} />
      </div>
    </div>
  );
}

// ─── CALENDAR ──────────────────────────────────────────────────────────────────
function Calendar({ selected, onSelect }) {
  const [viewDate, setViewDate] = useState(() => { const d=new Date(); d.setDate(1); return d; });
  const today = localDateStr(new Date());
  const year = viewDate.getFullYear(), month = viewDate.getMonth();
  const firstDay = new Date(year,month,1).getDay();
  const daysInMonth = new Date(year,month+1,0).getDate();
  const monthName = new Date(year,month).toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  const cells = [];
  for (let i=0;i<firstDay;i++) cells.push(null);
  for (let d=1;d<=daysInMonth;d++) cells.push(d);

  return (
    <div style={{ background:"#0f172a", borderRadius:16, padding:16, border:"1px solid #1e3a5f" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <button onClick={() => setViewDate(new Date(year,month-1,1))}
          style={{ background:"none", border:"none", color:"#38bdf8", fontSize:20, cursor:"pointer" }}>‹</button>
        <span style={{ color:"#e2e8f0", fontWeight:700, textTransform:"capitalize" }}>{monthName}</span>
        <button onClick={() => setViewDate(new Date(year,month+1,1))}
          style={{ background:"none", border:"none", color:"#38bdf8", fontSize:20, cursor:"pointer" }}>›</button>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4, marginBottom:4 }}>
        {["D","S","T","Q","Q","S","S"].map((d,i) =>
          <div key={i} style={{ textAlign:"center", color:"#64748b", fontSize:11, fontWeight:700 }}>{d}</div>)}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4 }}>
        {cells.map((d,i) => {
          if (!d) return <div key={i}/>;
          const ds = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
          const isPast = ds < today, isSel = ds===selected, isToday = ds===today;
          return (
            <button key={i} disabled={isPast} onClick={() => onSelect(ds)}
              style={{ padding:"8px 0", borderRadius:8, border:isToday?"2px solid #38bdf8":"none",
                background:isSel?"#0ea5e9":isPast?"#1e293b":"#1e3a5f",
                color:isSel?"#fff":isPast?"#334155":"#cbd5e1",
                cursor:isPast?"not-allowed":"pointer", fontWeight:isSel?700:400, fontSize:13, transition:"all 0.15s" }}>
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ROOT APP
// ══════════════════════════════════════════════════════════════════════════════
export default function ArenaVida() {
  // Determine initial view from URL param ?view=admin
  const initView = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("view") === "admin"
    ? "admin" : "user";
  const [view] = useState(initView);

  // Global shared state (lifted for real-time propagation)
  const [slot, setSlot] = useState(60);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  };

  // Load slot from Supabase on mount
  useEffect(() => {
    sb.from("configuracoes").select("valor").eq("chave","tempo_slot").single()
      .then(({ data }) => { if (data) setSlot(Number(data.valor)); });
  }, []);

  return (
    <div style={{ minHeight:"100vh", background:"#060e1a", fontFamily:"'DM Sans','Segoe UI',sans-serif", color:"#e2e8f0" }}>
      <Toast msg={toast} />
      {view === "user"
        ? <UserFlow slot={slot} showToast={showToast} />
        : <AdminFlow slot={slot} setSlot={setSlot} showToast={showToast} />
      }
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// USER FLOW
// ══════════════════════════════════════════════════════════════════════════════
function UserFlow({ slot, showToast }) {
  const [step, setStep]       = useState(1);
  const [sport, setSport]     = useState(null);
  const [date, setDate]       = useState(null);
  const [time, setTime]       = useState(null);
  const [occupied, setOccupied] = useState([]);
  const [form, setForm]       = useState({ name:"", email:"", phone:"", identifier:"" });
  const [error, setError]     = useState("");
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);

  // Fetch occupied slots when date + sport selected
  useEffect(() => {
    if (!date || !sport) return;
    setSlotsLoading(true);
    sb.from("agendamentos").select("hora").eq("data", date).eq("esporte", sport)
      .then(({ data }) => {
        setOccupied(data ? data.map(r => r.hora) : []);
        setSlotsLoading(false);
      });
  }, [date, sport]);

  const slots = generateSlots(slot);

  const handleSubmit = async () => {
    setError("");
    if (!form.name || !form.email || !form.phone || !form.identifier) {
      setError("Preencha todos os campos."); return;
    }
    setLoading(true);

    // Validate email in Supabase
    const { data: authData, error: authErr } = await sb
      .from("emails_autorizados").select("email")
      .ilike("email", form.email.trim()).single();

    if (authErr || !authData) {
      setError("Apenas Líderes podem agendar. Seu e-mail não está autorizado.");
      setLoading(false); return;
    }

    // Concurrency check (unique constraint also on DB, this avoids bad UX)
    const { data: dupData } = await sb.from("agendamentos").select("id")
      .eq("esporte", sport).eq("data", date).eq("hora", time).single();

    if (dupData) {
      setError("Este horário foi reservado agora mesmo. Escolha outro.");
      setLoading(false); return;
    }

    // Insert booking
    const { data: newB, error: insErr } = await sb.from("agendamentos").insert({
      nome: form.name, email: form.email.trim(), whatsapp: form.phone,
      identificador: form.identifier, esporte: sport, data: date, hora: time,
    }).select().single();

    if (insErr) {
      setError(insErr.code === "23505"
        ? "Este horário foi reservado simultaneamente. Escolha outro."
        : `Erro ao agendar: ${insErr.message}`);
      setLoading(false); return;
    }

    setBooking({ ...newB, sport, date, time });
    showToast("✅ Agendamento realizado!");
    setStep(4);
    setLoading(false);
  };

  const successMsg = booking
    ? `Confirmação de Agendamento - Arena Vida\nCliente: ${booking.nome} (${booking.identificador})\nData: ${formatDisplayDate(booking.data)}\nHora: ${booking.hora}\nEsporte: ${SPORTS.find(s=>s.id===booking.esporte)?.label}\nStatus: Agendamento Confirmado (Gratuito)\nPara agendar/alterar -> ${typeof window!=="undefined"?window.location.href:""}`
    : "";

  return (
    <div style={{ maxWidth:480, margin:"0 auto", padding:"20px 16px" }}>
      {/* Header */}
      <div style={{ textAlign:"center", marginBottom:28 }}>
        <div style={{ fontSize:36, marginBottom:4 }}>🏟️</div>
        <h1 style={{ margin:0, fontSize:26, fontWeight:900,
          background:"linear-gradient(135deg,#38bdf8,#818cf8)",
          WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Arena Vida</h1>
        <p style={{ margin:"4px 0 0", color:"#64748b", fontSize:13 }}>Agendamento gratuito de quadras esportivas</p>
      </div>

      {/* Stepper */}
      {step < 4 && (
        <div style={{ display:"flex", gap:6, marginBottom:24 }}>
          {[1,2,3].map(s => (
            <div key={s} style={{ flex:1, height:4, borderRadius:4,
              background:step>=s?"#0ea5e9":"#1e293b", transition:"background 0.3s" }} />
          ))}
        </div>
      )}

      {/* STEP 1 — Sport */}
      {step===1 && (
        <div>
          <h2 style={{ margin:"0 0 16px", fontSize:18, color:"#f1f5f9" }}>Escolha o esporte</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            {SPORTS.map(sp => (
              <button key={sp.id} onClick={() => { setSport(sp.id); setStep(2); }}
                style={{ padding:"18px 20px", borderRadius:14,
                  border:sport===sp.id?"2px solid #0ea5e9":"1px solid #1e3a5f",
                  background:sport===sp.id?"#0c2340":"#0f172a", cursor:"pointer",
                  display:"flex", alignItems:"center", gap:14, transition:"all 0.2s" }}>
                <span style={{ fontSize:32 }}>{sp.emoji}</span>
                <span style={{ color:"#f1f5f9", fontWeight:700, fontSize:16 }}>{sp.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2 — Date + Time */}
      {step===2 && (
        <div>
          <button onClick={() => setStep(1)}
            style={{ background:"none", border:"none", color:"#38bdf8", cursor:"pointer", marginBottom:12, fontSize:14 }}>
            ← Voltar
          </button>
          <h2 style={{ margin:"0 0 16px", fontSize:18, color:"#f1f5f9" }}>Escolha a data</h2>
          <Calendar selected={date} onSelect={(d) => { setDate(d); setTime(null); }} />

          {date && (
            <div style={{ marginTop:20 }}>
              <h3 style={{ color:"#94a3b8", fontSize:14, marginBottom:12 }}>Horários disponíveis</h3>
              {slotsLoading ? <Spinner /> : (
                <>
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
                    {slots.map(t => {
                      const occ = occupied.includes(t), sel = time===t;
                      return (
                        <button key={t} disabled={occ} onClick={() => setTime(t)}
                          style={{ padding:"10px 0", borderRadius:10,
                            border:sel?"2px solid #0ea5e9":"1px solid #1e3a5f",
                            background:sel?"#0ea5e9":occ?"#0f172a":"#1e3a5f",
                            color:sel?"#fff":occ?"#334155":"#cbd5e1",
                            opacity:occ?0.45:1, cursor:occ?"not-allowed":"pointer",
                            fontWeight:600, fontSize:13, transition:"all 0.15s" }}>
                          {t}
                        </button>
                      );
                    })}
                  </div>
                  {time && (
                    <button onClick={() => setStep(3)}
                      style={{ ...BTN, marginTop:20, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff" }}>
                      Continuar →
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 3 — Form */}
      {step===3 && (
        <div>
          <button onClick={() => setStep(2)}
            style={{ background:"none", border:"none", color:"#38bdf8", cursor:"pointer", marginBottom:12, fontSize:14 }}>
            ← Voltar
          </button>
          <h2 style={{ margin:"0 0 16px", fontSize:18, color:"#f1f5f9" }}>Seus dados</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input placeholder="Nome completo" value={form.name}
              onChange={e => setForm({...form,name:e.target.value})} style={INP} />
            <input placeholder="E-mail" type="email" value={form.email}
              onChange={e => setForm({...form,email:e.target.value})} style={INP} />
            <input placeholder="WhatsApp (XX) 9XXXX-XXXX" value={form.phone} inputMode="numeric"
              onChange={e => setForm({...form,phone:maskPhone(e.target.value)})} style={INP} />
            <select value={form.identifier} onChange={e => setForm({...form,identifier:e.target.value})}
              style={{ ...INP, color:form.identifier?"#e2e8f0":"#64748b" }}>
              <option value="">Identificador *</option>
              {ID_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          {error && (
            <div style={{ marginTop:14, padding:"12px 14px", borderRadius:10,
              background:"#450a0a", border:"1px solid #7f1d1d", color:"#fca5a5", fontSize:13 }}>
              ⚠️ {error}
            </div>
          )}
          <button onClick={handleSubmit} disabled={loading}
            style={{ ...BTN, marginTop:20, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff",
              opacity:loading?0.7:1 }}>
            {loading ? "Verificando..." : "Confirmar Agendamento"}
          </button>
        </div>
      )}

      {/* STEP 4 — Success */}
      {step===4 && booking && (
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:56, marginBottom:12 }}>🎉</div>
          <h2 style={{ color:"#4ade80", fontSize:22, margin:"0 0 8px" }}>Agendamento Confirmado!</h2>
          <p style={{ color:"#64748b", fontSize:13, margin:"0 0 24px" }}>100% gratuito</p>
          <div style={{ background:"#0f172a", borderRadius:14, padding:20, textAlign:"left",
            border:"1px solid #1e3a5f", marginBottom:20 }}>
            {[
              ["🏃 Esporte",      SPORTS.find(s=>s.id===booking.esporte)?.label],
              ["📅 Data",         formatDisplayDate(booking.data)],
              ["⏰ Hora",         booking.hora],
              ["👤 Nome",         booking.nome],
              ["🏷️ Identificador",booking.identificador],
            ].map(([k,v]) => (
              <div key={k} style={{ display:"flex", justifyContent:"space-between",
                padding:"8px 0", borderBottom:"1px solid #1e293b" }}>
                <span style={{ color:"#64748b", fontSize:13 }}>{k}</span>
                <span style={{ color:"#e2e8f0", fontWeight:600, fontSize:13 }}>{v}</span>
              </div>
            ))}
          </div>
          <a href={waLink(booking.whatsapp, successMsg)} target="_blank" rel="noopener noreferrer"
            style={{ display:"block", padding:"14px", borderRadius:12,
              background:"linear-gradient(135deg,#22c55e,#16a34a)", color:"#fff",
              fontWeight:700, fontSize:15, textDecoration:"none" }}>
            📲 Enviar Confirmação via WhatsApp
          </a>
          <button onClick={() => { setStep(1); setSport(null); setDate(null); setTime(null);
            setForm({name:"",email:"",phone:"",identifier:""}); setBooking(null); }}
            style={{ ...BTN, marginTop:12, background:"#1e293b", color:"#94a3b8" }}>
            Novo Agendamento
          </button>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ADMIN FLOW
// ══════════════════════════════════════════════════════════════════════════════
function AdminFlow({ slot, setSlot, showToast }) {
  const [screen, setScreen]     = useState(getSession() ? "dashboard" : "login");
  const [session, setLocalSession] = useState(getSession());
  const [loginData, setLoginData]  = useState({ email:"", password:"" });
  const [signupData, setSignupData]= useState({ name:"", email:"", role:"" });
  const [pwdData, setPwdData]      = useState({ pwd:"", confirm:"" });
  const [pendingAdmin, setPendingAdmin] = useState(null);
  const [showActivation, setShowActivation] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [loading, setLoading]      = useState(false);

  // Dashboard state
  const [tab, setTab]              = useState("dash");
  const [bookings, setBookings]    = useState([]);
  const [emails, setEmails]        = useState([]);
  const [slotInput, setSlotInput]  = useState(slot);
  const [newEmail, setNewEmail]    = useState("");
  const [cancelModal, setCancelModal] = useState(null);
  const [dashLoading, setDashLoading] = useState(false);

  // Load data when entering dashboard
  useEffect(() => {
    if (screen === "dashboard") loadAll();
  }, [screen]);

  useEffect(() => { setSlotInput(slot); }, [slot]);

  const loadAll = async () => {
    setDashLoading(true);
    const [{ data: bk }, { data: em }, { data: cf }] = await Promise.all([
      sb.from("agendamentos").select("*").order("data").order("hora"),
      sb.from("emails_autorizados").select("email").order("email"),
      sb.from("configuracoes").select("valor").eq("chave","tempo_slot").single(),
    ]);
    setBookings(bk || []);
    setEmails(em ? em.map(r=>r.email) : []);
    if (cf) setSlot(Number(cf.valor));
    setDashLoading(false);
  };

  const login = async () => {
    setAdminError(""); setLoading(true);
    const { data, error } = await sb.from("admins").select("*")
      .eq("email", loginData.email.trim())
      .eq("senha", loginData.password)
      .eq("ativo", true).single();
    setLoading(false);
    if (error || !data) { setAdminError("Credenciais inválidas ou conta não ativada."); return; }
    const s = { email: data.email, name: data.nome };
    setSession(s); setLocalSession(s);
    setScreen("dashboard");
  };

  const signup = async () => {
    setAdminError(""); setLoading(true);
    if (!signupData.name || !signupData.email || !signupData.role) {
      setAdminError("Preencha todos os campos."); setLoading(false); return;
    }
    const { error } = await sb.from("admins").insert({
      nome: signupData.name, email: signupData.email.trim(),
      funcao: signupData.role, ativo: false,
    });
    setLoading(false);
    if (error) { setAdminError(error.code === "23505" ? "E-mail já cadastrado." : error.message); return; }
    setPendingAdmin(signupData);
    setShowActivation(true);
  };

  const setPwd = async () => {
    setAdminError("");
    if (!pwdData.pwd || pwdData.pwd !== pwdData.confirm) { setAdminError("Senhas não conferem."); return; }
    if (pwdData.pwd.length < 6) { setAdminError("Mínimo 6 caracteres."); return; }
    setLoading(true);
    const { error } = await sb.from("admins")
      .update({ senha: pwdData.pwd, ativo: true })
      .eq("email", pendingAdmin.email);
    setLoading(false);
    if (error) { setAdminError(error.message); return; }
    showToast("✅ Conta ativada! Faça login.");
    setScreen("login"); setShowActivation(false);
  };

  const logout = () => { clearSession(); setLocalSession(null); setScreen("login"); setLoginData({email:"",password:""}); };

  const addEmail = async () => {
    const t = newEmail.trim().toLowerCase();
    if (!t || emails.includes(t)) return;
    const { error } = await sb.from("emails_autorizados").insert({ email: t });
    if (error) { showToast(`⚠️ ${error.message}`); return; }
    setEmails([...emails, t]); setNewEmail(""); showToast("✅ E-mail autorizado!");
  };

  const removeEmail = async (email) => {
    const { error } = await sb.from("emails_autorizados").delete().eq("email", email);
    if (error) { showToast(`⚠️ ${error.message}`); return; }
    setEmails(emails.filter(e=>e!==email)); showToast("🗑️ E-mail removido.");
  };

  const saveSlot = async () => {
    const { error } = await sb.from("configuracoes")
      .update({ valor: String(slotInput) }).eq("chave","tempo_slot");
    if (error) { showToast(`⚠️ ${error.message}`); return; }
    setSlot(slotInput); showToast("✅ Slot atualizado!");
  };

  const cancelBooking = async (b) => {
    const { error } = await sb.from("agendamentos").delete().eq("id", b.id);
    if (error) { showToast(`⚠️ ${error.message}`); return; }
    setBookings(bookings.filter(x => x.id !== b.id));
    setCancelModal(b);
  };

  // Metrics
  const weekdays = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
  const dayCounts = weekdays.map((d,i) => ({ label:d, value:bookings.filter(b=>parseLocalDate(b.data).getDay()===i).length }));
  const maxDay = Math.max(...dayCounts.map(d=>d.value), 1);
  const sportCounts = SPORTS.map(s => ({ label:s.label, emoji:s.emoji, value:bookings.filter(b=>b.esporte===s.id).length }));
  const maxSport = Math.max(...sportCounts.map(s=>s.value), 1);
  const slotCounts = generateSlots(slot).map(t => ({ label:t, value:bookings.filter(b=>b.hora===t).length }));
  const topSlots = [...slotCounts].sort((a,b)=>b.value-a.value).slice(0,5);
  const maxSlot = Math.max(...topSlots.map(s=>s.value), 1);

  const cancelMsg = cancelModal
    ? `Aviso de Cancelamento - Arena Vida\nOlá, ${cancelModal.nome}. Informamos que o seu agendamento foi cancelado.\nDetalhes do agendamento cancelado:\nData: ${formatDisplayDate(cancelModal.data)}\nHora: ${cancelModal.hora}\nEsporte: ${SPORTS.find(s=>s.id===cancelModal.esporte)?.label}`
    : "";

  const tabBtn = (id, label) => (
    <button key={id} onClick={() => setTab(id)}
      style={{ flex:1, padding:"10px 0", border:"none", cursor:"pointer", fontWeight:600, fontSize:12,
        background:tab===id?"#0ea5e9":"#0f172a", color:tab===id?"#fff":"#64748b",
        borderRadius:tab===id?8:0, transition:"all 0.2s" }}>
      {label}
    </button>
  );

  return (
    <div style={{ maxWidth:480, margin:"0 auto", padding:"20px 16px" }}>
      <div style={{ textAlign:"center", marginBottom:24 }}>
        <div style={{ fontSize:32 }}>🔐</div>
        <h1 style={{ margin:"4px 0 0", fontSize:22, fontWeight:900, color:"#f1f5f9" }}>Admin — Arena Vida</h1>
      </div>

      {/* ── LOGIN ── */}
      {screen==="login" && (
        <div>
          <h2 style={{ color:"#94a3b8", fontSize:16, margin:"0 0 16px" }}>Entrar no Painel</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input placeholder="E-mail" value={loginData.email}
              onChange={e=>setLoginData({...loginData,email:e.target.value})} style={INP} />
            <input placeholder="Senha" type="password" value={loginData.password}
              onChange={e=>setLoginData({...loginData,password:e.target.value})}
              onKeyDown={e=>e.key==="Enter"&&login()} style={INP} />
          </div>
          {adminError && <div style={{ marginTop:12, padding:"10px 14px", borderRadius:10, background:"#450a0a", color:"#fca5a5", fontSize:13 }}>⚠️ {adminError}</div>}
          <button onClick={login} disabled={loading}
            style={{ ...BTN, marginTop:16, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff", opacity:loading?0.7:1 }}>
            {loading?"Verificando...":"Entrar"}
          </button>
          <button onClick={() => { setScreen("signup"); setAdminError(""); }}
            style={{ ...BTN, marginTop:10, background:"#1e293b", color:"#94a3b8" }}>
            Criar conta de Admin
          </button>
        </div>
      )}

      {/* ── SIGNUP ── */}
      {screen==="signup" && !showActivation && (
        <div>
          <button onClick={() => { setScreen("login"); setAdminError(""); }}
            style={{ background:"none", border:"none", color:"#38bdf8", cursor:"pointer", marginBottom:12, fontSize:14 }}>
            ← Voltar
          </button>
          <h2 style={{ color:"#94a3b8", fontSize:16, margin:"0 0 16px" }}>Nova Conta de Admin</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input placeholder="Nome completo" value={signupData.name}
              onChange={e=>setSignupData({...signupData,name:e.target.value})} style={INP} />
            <input placeholder="E-mail" value={signupData.email}
              onChange={e=>setSignupData({...signupData,email:e.target.value})} style={INP} />
            <input placeholder="Função (ex: Pastor, Coordenador)" value={signupData.role}
              onChange={e=>setSignupData({...signupData,role:e.target.value})} style={INP} />
          </div>
          {adminError && <div style={{ marginTop:12, padding:"10px 14px", borderRadius:10, background:"#450a0a", color:"#fca5a5", fontSize:13 }}>⚠️ {adminError}</div>}
          <button onClick={signup} disabled={loading}
            style={{ ...BTN, marginTop:16, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff", opacity:loading?0.7:1 }}>
            {loading?"Enviando...":"Enviar cadastro"}
          </button>
        </div>
      )}

      {/* ── ACTIVATION BANNER ── */}
      {showActivation && (
        <div style={{ padding:20, borderRadius:14, background:"#0c1f0c", border:"2px solid #22c55e" }}>
          <div style={{ fontSize:24, marginBottom:8 }}>📧</div>
          <p style={{ margin:"0 0 4px", color:"#4ade80", fontWeight:700 }}>E-mail de ativação enviado!</p>
          <p style={{ margin:"0 0 16px", color:"#64748b", fontSize:13 }}>
            Simule o clique no link que chegaria para <strong style={{color:"#94a3b8"}}>{pendingAdmin?.email}</strong>:
          </p>
          <button onClick={() => { setShowActivation(false); setScreen("setpwd"); setAdminError(""); }}
            style={{ padding:"10px 18px", borderRadius:10, background:"#22c55e", border:"none",
              color:"#fff", fontWeight:700, cursor:"pointer", fontSize:14 }}>
            🔗 Ativar minha conta (link do e-mail)
          </button>
        </div>
      )}

      {/* ── SET PASSWORD ── */}
      {screen==="setpwd" && (
        <div>
          <h2 style={{ color:"#94a3b8", fontSize:16, margin:"0 0 16px" }}>Definir sua senha</h2>
          <p style={{ color:"#64748b", fontSize:13, margin:"0 0 16px" }}>
            Olá, <strong style={{color:"#e2e8f0"}}>{pendingAdmin?.name}</strong>! Defina sua senha de acesso:
          </p>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input placeholder="Nova senha (mín. 6 caracteres)" type="password" value={pwdData.pwd}
              onChange={e=>setPwdData({...pwdData,pwd:e.target.value})} style={INP} />
            <input placeholder="Confirmar senha" type="password" value={pwdData.confirm}
              onChange={e=>setPwdData({...pwdData,confirm:e.target.value})} style={INP} />
          </div>
          {adminError && <div style={{ marginTop:12, padding:"10px 14px", borderRadius:10, background:"#450a0a", color:"#fca5a5", fontSize:13 }}>⚠️ {adminError}</div>}
          <button onClick={setPwd} disabled={loading}
            style={{ ...BTN, marginTop:16, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff", opacity:loading?0.7:1 }}>
            {loading?"Salvando...":"Confirmar e Ativar"}
          </button>
        </div>
      )}

      {/* ── DASHBOARD ── */}
      {screen==="dashboard" && (
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
            <span style={{ color:"#94a3b8", fontSize:13 }}>👋 <strong style={{color:"#e2e8f0"}}>{session?.name}</strong></span>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={loadAll}
                style={{ padding:"6px 12px", borderRadius:20, border:"none", background:"#1e3a5f", color:"#38bdf8", cursor:"pointer", fontSize:12 }}>
                ↻ Atualizar
              </button>
              <button onClick={logout}
                style={{ padding:"6px 14px", borderRadius:20, border:"none", background:"#1e293b", color:"#94a3b8", cursor:"pointer", fontSize:12 }}>
                Sair
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display:"flex", background:"#0f172a", borderRadius:10, overflow:"hidden", border:"1px solid #1e293b", marginBottom:20 }}>
            {tabBtn("dash","📊 Métricas")}
            {tabBtn("config","⚙️ Config")}
            {tabBtn("emails","✉️ E-mails")}
            {tabBtn("list","📋 Agenda")}
          </div>

          {dashLoading && <Spinner />}

          {!dashLoading && tab==="dash" && (
            <div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:20 }}>
                {[
                  { label:"Agendamentos", value:bookings.length, emoji:"📅" },
                  { label:"E-mails auth.", value:emails.length, emoji:"✉️" },
                  { label:"Slot atual",   value:`${slot}min`,   emoji:"⏱️" },
                ].map(c => (
                  <div key={c.label} style={{ padding:"14px 10px", borderRadius:12, background:"#0f172a",
                    border:"1px solid #1e3a5f", textAlign:"center" }}>
                    <div style={{ fontSize:22 }}>{c.emoji}</div>
                    <div style={{ fontSize:20, fontWeight:900, color:"#38bdf8" }}>{c.value}</div>
                    <div style={{ fontSize:11, color:"#64748b" }}>{c.label}</div>
                  </div>
                ))}
              </div>

              <div style={{ background:"#0f172a", borderRadius:14, padding:16, border:"1px solid #1e3a5f", marginBottom:14 }}>
                <h3 style={{ margin:"0 0 12px", color:"#94a3b8", fontSize:13, fontWeight:700 }}>Por dia da semana</h3>
                {dayCounts.map(d => <MiniBar key={d.label} label={d.label} value={d.value} max={maxDay} color="#0ea5e9" />)}
              </div>

              <div style={{ background:"#0f172a", borderRadius:14, padding:16, border:"1px solid #1e3a5f", marginBottom:14 }}>
                <h3 style={{ margin:"0 0 12px", color:"#94a3b8", fontSize:13, fontWeight:700 }}>Esportes mais procurados</h3>
                {sportCounts.map(s => <MiniBar key={s.label} label={`${s.emoji} ${s.label}`} value={s.value} max={maxSport} color="#818cf8" />)}
              </div>

              <div style={{ background:"#0f172a", borderRadius:14, padding:16, border:"1px solid #1e3a5f" }}>
                <h3 style={{ margin:"0 0 12px", color:"#94a3b8", fontSize:13, fontWeight:700 }}>Top 5 horários</h3>
                {topSlots.map(s => <MiniBar key={s.label} label={s.label} value={s.value} max={maxSlot} color="#4ade80" />)}
              </div>
            </div>
          )}

          {!dashLoading && tab==="config" && (
            <div style={{ background:"#0f172a", borderRadius:14, padding:20, border:"1px solid #1e3a5f" }}>
              <h3 style={{ margin:"0 0 8px", color:"#f1f5f9", fontSize:16 }}>Duração do slot</h3>
              <p style={{ color:"#64748b", fontSize:13, margin:"0 0 16px" }}>Tempo em minutos de cada agendamento.</p>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <input type="number" min={15} max={240} step={15} value={slotInput}
                  onChange={e => setSlotInput(Number(e.target.value))}
                  style={{ ...INP, width:100 }} />
                <span style={{ color:"#64748b", fontSize:13 }}>minutos</span>
              </div>
              <button onClick={saveSlot}
                style={{ ...BTN, marginTop:16, background:"#0ea5e9", color:"#fff" }}>
                Salvar Configuração
              </button>
            </div>
          )}

          {!dashLoading && tab==="emails" && (
            <div>
              <div style={{ background:"#0f172a", borderRadius:14, padding:16, border:"1px solid #1e3a5f", marginBottom:14 }}>
                <h3 style={{ margin:"0 0 12px", color:"#f1f5f9", fontSize:15 }}>Autorizar novo e-mail</h3>
                <div style={{ display:"flex", gap:8 }}>
                  <input placeholder="email@dominio.com" value={newEmail}
                    onChange={e=>setNewEmail(e.target.value)}
                    onKeyDown={e=>e.key==="Enter"&&addEmail()}
                    style={{ ...INP, flex:1 }} />
                  <button onClick={addEmail}
                    style={{ padding:"12px 16px", borderRadius:10, border:"none",
                      background:"#0ea5e9", color:"#fff", cursor:"pointer", fontWeight:700, whiteSpace:"nowrap" }}>
                    Autorizar
                  </button>
                </div>
              </div>
              <div style={{ background:"#0f172a", borderRadius:14, border:"1px solid #1e3a5f", overflow:"hidden" }}>
                {emails.length===0 && <p style={{ padding:16, color:"#64748b", margin:0, fontSize:13 }}>Nenhum e-mail autorizado.</p>}
                {emails.map((e,i) => (
                  <div key={e} style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                    padding:"12px 16px", borderBottom:i<emails.length-1?"1px solid #1e293b":"none" }}>
                    <span style={{ color:"#cbd5e1", fontSize:13 }}>{e}</span>
                    <button onClick={() => removeEmail(e)}
                      style={{ padding:"4px 10px", borderRadius:8, border:"none",
                        background:"#450a0a", color:"#fca5a5", cursor:"pointer", fontSize:11, fontWeight:700 }}>
                      Remover
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!dashLoading && tab==="list" && (
            <div>
              {bookings.length===0 && (
                <div style={{ textAlign:"center", padding:40, color:"#64748b" }}>
                  <div style={{ fontSize:36 }}>📭</div>
                  <p>Nenhum agendamento ainda.</p>
                </div>
              )}
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {bookings.map(b => {
                  const sp = SPORTS.find(s=>s.id===b.esporte);
                  return (
                    <div key={b.id} style={{ background:"#0f172a", borderRadius:12, padding:14, border:"1px solid #1e3a5f" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                        <div>
                          <div style={{ fontWeight:700, color:"#f1f5f9", fontSize:14 }}>{b.nome}</div>
                          <div style={{ color:"#64748b", fontSize:11 }}>{b.identificador}</div>
                        </div>
                        <span style={{ fontSize:20 }}>{sp?.emoji}</span>
                      </div>
                      <div style={{ display:"flex", gap:12, marginBottom:10, flexWrap:"wrap" }}>
                        <span style={{ color:"#38bdf8", fontSize:12 }}>📅 {b.data}</span>
                        <span style={{ color:"#38bdf8", fontSize:12 }}>⏰ {b.hora}</span>
                        <span style={{ color:"#94a3b8", fontSize:12 }}>📞 {b.whatsapp}</span>
                      </div>
                      <button onClick={() => cancelBooking(b)}
                        style={{ width:"100%", padding:"8px 0", borderRadius:8, border:"none",
                          background:"#450a0a", color:"#fca5a5", cursor:"pointer", fontWeight:700, fontSize:12 }}>
                        ✕ Cancelar Agendamento
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── CANCEL MODAL ── */}
      {cancelModal && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", display:"flex",
          alignItems:"center", justifyContent:"center", zIndex:9999, padding:16 }}>
          <div style={{ background:"#0f172a", borderRadius:20, padding:24, border:"1px solid #1e3a5f", maxWidth:400, width:"100%" }}>
            <div style={{ fontSize:36, textAlign:"center", marginBottom:12 }}>⚠️</div>
            <h3 style={{ margin:"0 0 8px", textAlign:"center", color:"#fbbf24" }}>Agendamento Cancelado</h3>
            <p style={{ color:"#94a3b8", fontSize:13, textAlign:"center", margin:"0 0 16px" }}>
              O horário foi liberado na agenda pública. Deseja notificar o usuário?
            </p>
            <div style={{ background:"#0c1a2a", borderRadius:10, padding:12, marginBottom:16, border:"1px solid #1e3a5f" }}>
              <p style={{ margin:0, color:"#64748b", fontSize:12, lineHeight:1.6 }}>
                <strong style={{color:"#94a3b8"}}>Cliente:</strong> {cancelModal.nome}<br/>
                <strong style={{color:"#94a3b8"}}>Data:</strong> {formatDisplayDate(cancelModal.data)}<br/>
                <strong style={{color:"#94a3b8"}}>Hora:</strong> {cancelModal.hora}<br/>
                <strong style={{color:"#94a3b8"}}>Esporte:</strong> {SPORTS.find(s=>s.id===cancelModal.esporte)?.label}
              </p>
            </div>
            <a href={waLink(cancelModal.whatsapp, cancelMsg)} target="_blank" rel="noopener noreferrer"
              style={{ display:"block", padding:"12px", borderRadius:10, background:"#22c55e",
                color:"#fff", fontWeight:700, fontSize:14, textDecoration:"none", textAlign:"center", marginBottom:10 }}>
              📲 Notificar Cancelamento via WhatsApp
            </a>
            <button onClick={() => setCancelModal(null)}
              style={{ width:"100%", padding:"10px 0", borderRadius:10, border:"none",
                background:"#1e293b", color:"#94a3b8", cursor:"pointer", fontWeight:600 }}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
