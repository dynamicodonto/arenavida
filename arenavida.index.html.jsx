import { useState, useEffect, useCallback } from "react";

// ─── STORAGE HELPERS ───────────────────────────────────────────────────────────
const LS = {
  get: (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ─── INITIAL SEED DATA ─────────────────────────────────────────────────────────
const SEED_EMAILS = ["pastor@arena.com","coordenador@arena.com","lider@arena.com","lgf@arena.com","teste@arena.com"];
const SPORTS = [
  { id: "volei", label: "Vôlei", emoji: "🏐" },
  { id: "beach", label: "Beach Tennis", emoji: "🎾" },
  { id: "futebol", label: "Futebol", emoji: "⚽" },
];
const ID_OPTIONS = ["Pastor","Coordenador","Líder de Ministério","Líder de LGF"];
const START_H = 8, END_H = 22;

function seedData() {
  if (!localStorage.getItem("av_seeded")) {
    LS.set("av_emails", SEED_EMAILS);
    LS.set("av_slot", 60);
    const today = new Date();
    const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const bookings = [
      { id: "b1", name: "Ana Souza", email: "pastor@arena.com", phone: "(48) 99123-4567", identifier: "Pastor", sport: "volei", date: fmt(today), time: "08:00", createdAt: Date.now()-86400000 },
      { id: "b2", name: "Carlos Lima", email: "coordenador@arena.com", phone: "(48) 98234-5678", identifier: "Coordenador", sport: "beach", date: fmt(today), time: "10:00", createdAt: Date.now()-72000000 },
      { id: "b3", name: "Márcia Faria", email: "lider@arena.com", phone: "(48) 97345-6789", identifier: "Líder de Ministério", sport: "futebol", date: fmt(today), time: "14:00", createdAt: Date.now()-50000000 },
      { id: "b4", name: "João Paulo", email: "lgf@arena.com", phone: "(48) 96456-7890", identifier: "Líder de LGF", sport: "volei", date: fmt(today), time: "16:00", createdAt: Date.now()-36000000 },
      { id: "b5", name: "Fernanda Costa", email: "teste@arena.com", phone: "(48) 95567-8901", identifier: "Líder de LGF", sport: "beach", date: fmt(today), time: "18:00", createdAt: Date.now()-10000000 },
    ];
    LS.set("av_bookings", bookings);
    LS.set("av_seeded", true);
  }
}

// ─── PHONE MASK ────────────────────────────────────────────────────────────────
function maskPhone(v) {
  const d = v.replace(/\D/g,"").slice(0,11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 7) return `(${d.slice(0,2)}) ${d.slice(2)}`;
  if (d.length <= 11) return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;
  return v;
}

// ─── DATE HELPERS ──────────────────────────────────────────────────────────────
function localDateStr(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
function parseLocalDate(str) {
  const [y,m,d] = str.split("-").map(Number);
  return new Date(y, m-1, d);
}
function formatDisplayDate(str) {
  const d = parseLocalDate(str);
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}

// ─── SLOT GENERATOR ────────────────────────────────────────────────────────────
function generateSlots(slotMin) {
  const slots = [];
  let cur = START_H * 60;
  const end = END_H * 60;
  while (cur + slotMin <= end) {
    const h = Math.floor(cur/60), m = cur%60;
    slots.push(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
    cur += slotMin;
  }
  return slots;
}

// ─── WA LINK ───────────────────────────────────────────────────────────────────
function waLink(phone, msg) {
  const num = phone.replace(/\D/g,"");
  const full = num.length === 11 ? `55${num}` : num;
  return `https://wa.me/${full}?text=${encodeURIComponent(msg)}`;
}

// ─── CALENDAR COMPONENT ────────────────────────────────────────────────────────
function Calendar({ selected, onSelect }) {
  const [viewDate, setViewDate] = useState(() => {
    const d = new Date(); d.setDate(1); return d;
  });
  const today = localDateStr(new Date());
  const year = viewDate.getFullYear(), month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const monthName = new Date(year, month).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const cells = [];
  for (let i=0; i<firstDay; i++) cells.push(null);
  for (let d=1; d<=daysInMonth; d++) cells.push(d);

  return (
    <div style={{ background: "#0f172a", borderRadius: 16, padding: 16, border: "1px solid #1e3a5f" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <button onClick={() => { const d = new Date(year, month-1, 1); setViewDate(d); }}
          style={{ background: "none", border: "none", color: "#38bdf8", fontSize: 20, cursor: "pointer" }}>‹</button>
        <span style={{ color: "#e2e8f0", fontWeight: 700, textTransform: "capitalize" }}>{monthName}</span>
        <button onClick={() => { const d = new Date(year, month+1, 1); setViewDate(d); }}
          style={{ background: "none", border: "none", color: "#38bdf8", fontSize: 20, cursor: "pointer" }}>›</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginBottom: 4 }}>
        {["D","S","T","Q","Q","S","S"].map((d,i) => (
          <div key={i} style={{ textAlign: "center", color: "#64748b", fontSize: 11, fontWeight: 700 }}>{d}</div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const ds = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
          const isPast = ds < today;
          const isSel = ds === selected;
          const isToday = ds === today;
          return (
            <button key={i} disabled={isPast} onClick={() => onSelect(ds)}
              style={{
                padding: "8px 0", borderRadius: 8, border: isToday ? "2px solid #38bdf8" : "none",
                background: isSel ? "#0ea5e9" : isPast ? "#1e293b" : "#1e3a5f",
                color: isSel ? "#fff" : isPast ? "#334155" : "#cbd5e1",
                cursor: isPast ? "not-allowed" : "pointer", fontWeight: isSel ? 700 : 400, fontSize: 13,
                transition: "all 0.15s"
              }}>{d}</button>
          );
        })}
      </div>
    </div>
  );
}

// ─── BAR CHART ─────────────────────────────────────────────────────────────────
function MiniBar({ label, value, max, color }) {
  const pct = max > 0 ? (value/max)*100 : 0;
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ color: "#94a3b8", fontSize: 12 }}>{label}</span>
        <span style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 700 }}>{value}</span>
      </div>
      <div style={{ background: "#1e293b", borderRadius: 4, height: 6 }}>
        <div style={{ width: `${pct}%`, background: color, borderRadius: 4, height: 6, transition: "width 0.5s" }} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════════
export default function ArenaVida() {
  const [view, setView] = useState("user"); // "user" | "admin"
  const [bookings, setBookings] = useState(() => LS.get("av_bookings", []));
  const [emails, setEmails] = useState(() => LS.get("av_emails", []));
  const [slot, setSlot] = useState(() => LS.get("av_slot", 60));
  const [admins, setAdmins] = useState(() => LS.get("av_admins", []));
  const [adminSession, setAdminSession] = useState(() => LS.get("av_session", null));

  useEffect(() => { seedData(); setBookings(LS.get("av_bookings",[])); setEmails(LS.get("av_emails",[])); }, []);

  const saveBookings = (b) => { setBookings(b); LS.set("av_bookings", b); };
  const saveEmails = (e) => { setEmails(e); LS.set("av_emails", e); };
  const saveSlot = (s) => { setSlot(s); LS.set("av_slot", s); };
  const saveAdmins = (a) => { setAdmins(a); LS.set("av_admins", a); };
  const saveSession = (s) => { setAdminSession(s); LS.set("av_session", s); };

  const S = { // styles
    app: { minHeight: "100vh", background: "#060e1a", fontFamily: "'DM Sans', 'Segoe UI', sans-serif", color: "#e2e8f0" },
    devBar: { background: "#0f1f33", borderBottom: "1px solid #1e3a5f", display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", zIndex: 999 },
    devBtn: (active) => ({ padding: "6px 16px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 700, transition: "all 0.2s",
      background: active ? "#0ea5e9" : "#1e3a5f", color: active ? "#fff" : "#94a3b8" }),
    section: { maxWidth: 480, margin: "0 auto", padding: "24px 16px" },
  };

  return (
    <div style={S.app}>
      {/* ── DEV SWITCHER ── */}
      <div style={S.devBar}>
        <span style={{ color: "#475569", fontSize: 11, marginRight: 4 }}>👁 Preview:</span>
        <button style={S.devBtn(view==="user")} onClick={() => setView("user")}>Visualizar como Usuário</button>
        <button style={S.devBtn(view==="admin")} onClick={() => setView("admin")}>Visualizar como Administrador</button>
      </div>

      {view === "user"
        ? <UserFlow bookings={bookings} emails={emails} slot={slot} onBook={(b) => saveBookings([...bookings, b])} />
        : <AdminFlow
            bookings={bookings} emails={emails} slot={slot} admins={admins} session={adminSession}
            onCancelBooking={(id) => saveBookings(bookings.filter(b => b.id !== id))}
            onAddEmail={(e) => saveEmails([...emails, e])}
            onRemoveEmail={(e) => saveEmails(emails.filter(x => x !== e))}
            onSlotChange={saveSlot}
            onSaveAdmin={(a) => saveAdmins([...admins, a])}
            onUpdateAdmin={(updated) => { const list = admins.map(a => a.email===updated.email ? updated : a); saveAdmins(list); }}
            onLogin={(s) => saveSession(s)}
            onLogout={() => saveSession(null)}
          />
      }
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// USER FLOW
// ═══════════════════════════════════════════════════════════════════════════════
function UserFlow({ bookings, emails, slot, onBook }) {
  const [step, setStep] = useState(1);
  const [sport, setSport] = useState(null);
  const [date, setDate] = useState(null);
  const [time, setTime] = useState(null);
  const [form, setForm] = useState({ name:"", email:"", phone:"", identifier:"" });
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);

  const slots = generateSlots(slot);
  const occupied = date && sport
    ? bookings.filter(b => b.date === date && b.sport === sport).map(b => b.time)
    : [];

  const handleSubmit = () => {
    setError("");
    if (!form.name || !form.email || !form.phone || !form.identifier) { setError("Preencha todos os campos."); return; }
    if (!emails.map(e=>e.toLowerCase()).includes(form.email.toLowerCase())) {
      setError("Apenas Líderes podem agendar. Seu e-mail não está autorizado."); return;
    }
    // concurrency check
    const dup = bookings.find(b => b.date===date && b.time===time && b.sport===sport);
    if (dup) { setError("Este horário já foi reservado. Escolha outro."); return; }
    const b = { id: `b${Date.now()}`, ...form, sport, date, time, createdAt: Date.now() };
    onBook(b);
    setBooking(b);
    setStep(4);
  };

  const successMsg = booking ? `Confirmação de Agendamento - Arena Vida\nCliente: ${booking.name} (${booking.identifier})\nData: ${formatDisplayDate(booking.date)}\nHora: ${booking.time}\nEsporte: ${SPORTS.find(s=>s.id===booking.sport)?.label}\nStatus: Agendamento Confirmado (Gratuito)\nPara agendar/alterar -> ${window.location.href}` : "";

  const inp = { width:"100%", padding:"12px 14px", borderRadius:10, border:"1px solid #1e3a5f", background:"#0f172a", color:"#e2e8f0", fontSize:14, outline:"none", boxSizing:"border-box" };
  const btn = { width:"100%", padding:"14px", borderRadius:12, border:"none", cursor:"pointer", fontWeight:700, fontSize:15, transition:"all 0.2s" };

  return (
    <div style={{ maxWidth:480, margin:"0 auto", padding:"20px 16px" }}>
      {/* Header */}
      <div style={{ textAlign:"center", marginBottom:28 }}>
        <div style={{ fontSize:36, marginBottom:4 }}>🏟️</div>
        <h1 style={{ margin:0, fontSize:26, fontWeight:900, background:"linear-gradient(135deg,#38bdf8,#818cf8)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Arena Vida</h1>
        <p style={{ margin:"4px 0 0", color:"#64748b", fontSize:13 }}>Agendamento gratuito de quadras esportivas</p>
      </div>

      {/* Stepper */}
      {step < 4 && (
        <div style={{ display:"flex", gap:6, marginBottom:24 }}>
          {[1,2,3].map(s => (
            <div key={s} style={{ flex:1, height:4, borderRadius:4, background: step>=s ? "#0ea5e9" : "#1e293b", transition:"background 0.3s" }} />
          ))}
        </div>
      )}

      {/* STEP 1 */}
      {step===1 && (
        <div>
          <h2 style={{ margin:"0 0 16px", fontSize:18, color:"#f1f5f9" }}>Escolha o esporte</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            {SPORTS.map(sp => (
              <button key={sp.id} onClick={() => { setSport(sp.id); setStep(2); }}
                style={{ padding:"18px 20px", borderRadius:14, border: sport===sp.id ? "2px solid #0ea5e9":"1px solid #1e3a5f",
                  background: sport===sp.id ? "#0c2340":"#0f172a", cursor:"pointer", display:"flex", alignItems:"center", gap:14, transition:"all 0.2s" }}>
                <span style={{ fontSize:32 }}>{sp.emoji}</span>
                <span style={{ color:"#f1f5f9", fontWeight:700, fontSize:16 }}>{sp.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step===2 && (
        <div>
          <button onClick={() => setStep(1)} style={{ background:"none", border:"none", color:"#38bdf8", cursor:"pointer", marginBottom:12, fontSize:14 }}>← Voltar</button>
          <h2 style={{ margin:"0 0 16px", fontSize:18, color:"#f1f5f9" }}>Escolha a data</h2>
          <Calendar selected={date} onSelect={(d) => { setDate(d); setTime(null); }} />
          {date && (
            <div style={{ marginTop:20 }}>
              <h3 style={{ color:"#94a3b8", fontSize:14, marginBottom:12 }}>Horários disponíveis</h3>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
                {slots.map(t => {
                  const occ = occupied.includes(t);
                  const sel = time===t;
                  return (
                    <button key={t} disabled={occ} onClick={() => setTime(t)}
                      style={{ padding:"10px 0", borderRadius:10, border: sel?"2px solid #0ea5e9":"1px solid #1e3a5f",
                        background: sel?"#0ea5e9": occ?"#0f172a":"#1e3a5f",
                        color: sel?"#fff": occ?"#334155":"#cbd5e1",
                        opacity: occ?0.5:1, cursor: occ?"not-allowed":"pointer", fontWeight:600, fontSize:13, transition:"all 0.15s" }}>
                      {t}
                    </button>
                  );
                })}
              </div>
              {time && (
                <button onClick={() => setStep(3)}
                  style={{ ...btn, marginTop:20, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff" }}>
                  Continuar →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 3 */}
      {step===3 && (
        <div>
          <button onClick={() => setStep(2)} style={{ background:"none", border:"none", color:"#38bdf8", cursor:"pointer", marginBottom:12, fontSize:14 }}>← Voltar</button>
          <h2 style={{ margin:"0 0 16px", fontSize:18, color:"#f1f5f9" }}>Seus dados</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input placeholder="Nome completo" value={form.name} onChange={e => setForm({...form,name:e.target.value})} style={inp} />
            <input placeholder="E-mail" type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} style={inp} />
            <input placeholder="WhatsApp (XX) 9XXXX-XXXX" value={form.phone}
              onChange={e => setForm({...form,phone:maskPhone(e.target.value)})}
              inputMode="numeric" style={inp} />
            <select value={form.identifier} onChange={e => setForm({...form,identifier:e.target.value})}
              style={{ ...inp, color: form.identifier ? "#e2e8f0":"#64748b" }}>
              <option value="">Identificador *</option>
              {ID_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          {error && (
            <div style={{ marginTop:14, padding:"12px 14px", borderRadius:10, background:"#450a0a", border:"1px solid #7f1d1d", color:"#fca5a5", fontSize:13 }}>
              ⚠️ {error}
            </div>
          )}
          <button onClick={handleSubmit}
            style={{ ...btn, marginTop:20, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff" }}>
            Confirmar Agendamento
          </button>
        </div>
      )}

      {/* STEP 4 */}
      {step===4 && booking && (
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:56, marginBottom:12 }}>🎉</div>
          <h2 style={{ color:"#4ade80", fontSize:22, margin:"0 0 8px" }}>Agendamento Confirmado!</h2>
          <p style={{ color:"#64748b", fontSize:13, margin:"0 0 24px" }}>100% gratuito</p>
          <div style={{ background:"#0f172a", borderRadius:14, padding:20, textAlign:"left", border:"1px solid #1e3a5f", marginBottom:20 }}>
            {[
              ["🏃 Esporte", SPORTS.find(s=>s.id===booking.sport)?.label],
              ["📅 Data", formatDisplayDate(booking.date)],
              ["⏰ Hora", booking.time],
              ["👤 Nome", booking.name],
              ["🏷️ Identificador", booking.identifier],
            ].map(([k,v]) => (
              <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:"1px solid #1e293b" }}>
                <span style={{ color:"#64748b", fontSize:13 }}>{k}</span>
                <span style={{ color:"#e2e8f0", fontWeight:600, fontSize:13 }}>{v}</span>
              </div>
            ))}
          </div>
          <a href={waLink(booking.phone, successMsg)} target="_blank" rel="noopener noreferrer"
            style={{ display:"block", padding:"14px", borderRadius:12, background:"linear-gradient(135deg,#22c55e,#16a34a)", color:"#fff", fontWeight:700, fontSize:15, textDecoration:"none" }}>
            📲 Enviar Confirmação via WhatsApp
          </a>
          <button onClick={() => { setStep(1); setSport(null); setDate(null); setTime(null); setForm({name:"",email:"",phone:"",identifier:""}); setBooking(null); }}
            style={{ ...btn, marginTop:12, background:"#1e293b", color:"#94a3b8" }}>
            Novo Agendamento
          </button>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN FLOW
// ═══════════════════════════════════════════════════════════════════════════════
function AdminFlow({ bookings, emails, slot, admins, session, onCancelBooking, onAddEmail, onRemoveEmail, onSlotChange, onSaveAdmin, onUpdateAdmin, onLogin, onLogout }) {
  const [adminView, setAdminView] = useState("login"); // login | signup | setpwd | dashboard
  const [signupData, setSignupData] = useState({ name:"", email:"", role:"" });
  const [loginData, setLoginData] = useState({ email:"", password:"" });
  const [pendingAdmin, setPendingAdmin] = useState(null);
  const [pwdData, setPwdData] = useState({ pwd:"", confirm:"" });
  const [tab, setTab] = useState("dash");
  const [newEmail, setNewEmail] = useState("");
  const [slotInput, setSlotInput] = useState(slot);
  const [cancelModal, setCancelModal] = useState(null);
  const [adminError, setAdminError] = useState("");
  const [toast, setToast] = useState("");
  const [showActivation, setShowActivation] = useState(false);

  useEffect(() => { if (session) setAdminView("dashboard"); }, [session]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const inp = { width:"100%", padding:"12px 14px", borderRadius:10, border:"1px solid #1e3a5f", background:"#0f172a", color:"#e2e8f0", fontSize:14, outline:"none", boxSizing:"border-box" };
  const btn = { width:"100%", padding:"14px", borderRadius:12, border:"none", cursor:"pointer", fontWeight:700, fontSize:15, transition:"all 0.2s" };

  // ─── Metrics ───────────────────────────────────────────────────────────────
  const weekdays = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
  const dayCounts = weekdays.map((d,i) => ({ label:d, value: bookings.filter(b => parseLocalDate(b.date).getDay()===i).length }));
  const maxDay = Math.max(...dayCounts.map(d=>d.value), 1);
  const sportCounts = SPORTS.map(s => ({ label:s.label, emoji:s.emoji, value: bookings.filter(b=>b.sport===s.id).length }));
  const maxSport = Math.max(...sportCounts.map(s=>s.value), 1);
  const slots = generateSlots(slot);
  const slotCounts = slots.map(t => ({ label:t, value: bookings.filter(b=>b.time===t).length }));
  const topSlots = [...slotCounts].sort((a,b)=>b.value-a.value).slice(0,5);
  const maxSlot = Math.max(...topSlots.map(s=>s.value), 1);

  // ─── Login ────────────────────────────────────────────────────────────────
  const handleLogin = () => {
    setAdminError("");
    const admin = admins.find(a => a.email===loginData.email && a.password===loginData.password && a.active);
    if (!admin) { setAdminError("Credenciais inválidas ou conta não ativada."); return; }
    onLogin({ email: admin.email, name: admin.name });
    setAdminView("dashboard");
  };

  // ─── Signup ───────────────────────────────────────────────────────────────
  const handleSignup = () => {
    setAdminError("");
    if (!signupData.name || !signupData.email || !signupData.role) { setAdminError("Preencha todos os campos."); return; }
    const exists = admins.find(a=>a.email===signupData.email);
    if (exists) { setAdminError("E-mail já cadastrado."); return; }
    onSaveAdmin({ ...signupData, active:false, password:null });
    setPendingAdmin(signupData);
    setShowActivation(true);
  };

  // ─── Set password ─────────────────────────────────────────────────────────
  const handleSetPwd = () => {
    setAdminError("");
    if (!pwdData.pwd || pwdData.pwd !== pwdData.confirm) { setAdminError("Senhas não conferem."); return; }
    if (pwdData.pwd.length < 6) { setAdminError("Mínimo 6 caracteres."); return; }
    onUpdateAdmin({ ...pendingAdmin, password: pwdData.pwd, active: true });
    showToast("✅ Conta ativada! Faça login.");
    setAdminView("login");
    setShowActivation(false);
  };

  const tabBtn = (id, label) => (
    <button key={id} onClick={() => setTab(id)}
      style={{ flex:1, padding:"10px 0", border:"none", cursor:"pointer", fontWeight:600, fontSize:12,
        background: tab===id ? "#0ea5e9":"#0f172a", color: tab===id ? "#fff":"#64748b",
        borderRadius: tab===id ? 8:0, transition:"all 0.2s" }}>
      {label}
    </button>
  );

  // ─── Cancel modal ─────────────────────────────────────────────────────────
  const cancelMsg = cancelModal ? `Aviso de Cancelamento - Arena Vida\nOlá, ${cancelModal.name}. Informamos que o seu agendamento foi cancelado.\nDetalhes do agendamento cancelado:\nData: ${formatDisplayDate(cancelModal.date)}\nHora: ${cancelModal.time}\nEsporte: ${SPORTS.find(s=>s.id===cancelModal.sport)?.label}` : "";

  return (
    <div style={{ maxWidth:480, margin:"0 auto", padding:"20px 16px" }}>
      {/* Toast */}
      {toast && (
        <div style={{ position:"fixed", top:60, left:"50%", transform:"translateX(-50%)", background:"#0ea5e9", color:"#fff", padding:"10px 20px", borderRadius:20, fontWeight:700, fontSize:14, zIndex:9999 }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ textAlign:"center", marginBottom:24 }}>
        <div style={{ fontSize:32 }}>🔐</div>
        <h1 style={{ margin:"4px 0 0", fontSize:22, fontWeight:900, color:"#f1f5f9" }}>Admin — Arena Vida</h1>
      </div>

      {/* ─ LOGIN ─ */}
      {adminView==="login" && (
        <div>
          <h2 style={{ color:"#94a3b8", fontSize:16, margin:"0 0 16px" }}>Entrar no Painel</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input placeholder="E-mail" value={loginData.email} onChange={e=>setLoginData({...loginData,email:e.target.value})} style={inp} />
            <input placeholder="Senha" type="password" value={loginData.password} onChange={e=>setLoginData({...loginData,password:e.target.value})} style={inp} />
          </div>
          {adminError && <div style={{ marginTop:12, padding:"10px 14px", borderRadius:10, background:"#450a0a", color:"#fca5a5", fontSize:13 }}>⚠️ {adminError}</div>}
          <button onClick={handleLogin} style={{ ...btn, marginTop:16, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff" }}>Entrar</button>
          <button onClick={() => { setAdminView("signup"); setAdminError(""); }} style={{ ...btn, marginTop:10, background:"#1e293b", color:"#94a3b8" }}>Criar conta de Admin</button>
          <div style={{ marginTop:16, padding:"12px 14px", borderRadius:10, background:"#0f172a", border:"1px solid #1e3a5f" }}>
            <p style={{ margin:0, color:"#64748b", fontSize:12 }}>💡 <strong style={{color:"#94a3b8"}}>Teste rápido:</strong> crie uma conta via "Criar conta", ative pelo link do e-mail simulado e faça login.</p>
          </div>
        </div>
      )}

      {/* ─ SIGNUP ─ */}
      {adminView==="signup" && !showActivation && (
        <div>
          <button onClick={() => { setAdminView("login"); setAdminError(""); }} style={{ background:"none", border:"none", color:"#38bdf8", cursor:"pointer", marginBottom:12, fontSize:14 }}>← Voltar</button>
          <h2 style={{ color:"#94a3b8", fontSize:16, margin:"0 0 16px" }}>Nova Conta de Admin</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input placeholder="Nome completo" value={signupData.name} onChange={e=>setSignupData({...signupData,name:e.target.value})} style={inp} />
            <input placeholder="E-mail" value={signupData.email} onChange={e=>setSignupData({...signupData,email:e.target.value})} style={inp} />
            <input placeholder="Função (ex: Pastor, Coordenador)" value={signupData.role} onChange={e=>setSignupData({...signupData,role:e.target.value})} style={inp} />
          </div>
          {adminError && <div style={{ marginTop:12, padding:"10px 14px", borderRadius:10, background:"#450a0a", color:"#fca5a5", fontSize:13 }}>⚠️ {adminError}</div>}
          <button onClick={handleSignup} style={{ ...btn, marginTop:16, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff" }}>Enviar cadastro</button>
        </div>
      )}

      {/* ─ ACTIVATION BANNER ─ */}
      {showActivation && (
        <div>
          <div style={{ padding:20, borderRadius:14, background:"#0c1f0c", border:"2px solid #22c55e", marginBottom:16 }}>
            <div style={{ fontSize:24, marginBottom:8 }}>📧</div>
            <p style={{ margin:"0 0 4px", color:"#4ade80", fontWeight:700 }}>E-mail de ativação enviado!</p>
            <p style={{ margin:"0 0 16px", color:"#64748b", fontSize:13 }}>Um link foi enviado para <strong style={{color:"#94a3b8"}}>{pendingAdmin?.email}</strong>. Clique abaixo para simular o acesso:</p>
            <button onClick={() => { setShowActivation(false); setAdminView("setpwd"); setAdminError(""); }}
              style={{ padding:"10px 18px", borderRadius:10, background:"#22c55e", border:"none", color:"#fff", fontWeight:700, cursor:"pointer", fontSize:14 }}>
              🔗 Ativar minha conta (link do e-mail)
            </button>
          </div>
        </div>
      )}

      {/* ─ SET PASSWORD ─ */}
      {adminView==="setpwd" && (
        <div>
          <h2 style={{ color:"#94a3b8", fontSize:16, margin:"0 0 16px" }}>Definir sua senha</h2>
          <p style={{ color:"#64748b", fontSize:13, margin:"0 0 16px" }}>Olá, <strong style={{color:"#e2e8f0"}}>{pendingAdmin?.name}</strong>! Defina sua senha de acesso:</p>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input placeholder="Nova senha (mín. 6 caracteres)" type="password" value={pwdData.pwd} onChange={e=>setPwdData({...pwdData,pwd:e.target.value})} style={inp} />
            <input placeholder="Confirmar senha" type="password" value={pwdData.confirm} onChange={e=>setPwdData({...pwdData,confirm:e.target.value})} style={inp} />
          </div>
          {adminError && <div style={{ marginTop:12, padding:"10px 14px", borderRadius:10, background:"#450a0a", color:"#fca5a5", fontSize:13 }}>⚠️ {adminError}</div>}
          <button onClick={handleSetPwd} style={{ ...btn, marginTop:16, background:"linear-gradient(135deg,#0ea5e9,#818cf8)", color:"#fff" }}>Confirmar e Ativar</button>
        </div>
      )}

      {/* ─ DASHBOARD ─ */}
      {adminView==="dashboard" && (
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
            <span style={{ color:"#94a3b8", fontSize:13 }}>👋 <strong style={{color:"#e2e8f0"}}>{session?.name}</strong></span>
            <button onClick={() => { onLogout(); setAdminView("login"); setLoginData({email:"",password:""}); }}
              style={{ padding:"6px 14px", borderRadius:20, border:"none", background:"#1e293b", color:"#94a3b8", cursor:"pointer", fontSize:12 }}>
              Sair
            </button>
          </div>

          {/* Tabs */}
          <div style={{ display:"flex", background:"#0f172a", borderRadius:10, overflow:"hidden", border:"1px solid #1e293b", marginBottom:20 }}>
            {tabBtn("dash","📊 Métricas")}
            {tabBtn("config","⚙️ Config")}
            {tabBtn("emails","✉️ E-mails")}
            {tabBtn("list","📋 Agenda")}
          </div>

          {/* ── TAB: DASHBOARD ── */}
          {tab==="dash" && (
            <div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:20 }}>
                {[
                  { label:"Total", value:bookings.length, emoji:"📅" },
                  { label:"E-mails", value:emails.length, emoji:"✉️" },
                  { label:"Slot", value:`${slot}min`, emoji:"⏱️" },
                ].map(c => (
                  <div key={c.label} style={{ padding:"14px 10px", borderRadius:12, background:"#0f172a", border:"1px solid #1e3a5f", textAlign:"center" }}>
                    <div style={{ fontSize:22 }}>{c.emoji}</div>
                    <div style={{ fontSize:20, fontWeight:900, color:"#38bdf8" }}>{c.value}</div>
                    <div style={{ fontSize:11, color:"#64748b" }}>{c.label}</div>
                  </div>
                ))}
              </div>

              <div style={{ background:"#0f172a", borderRadius:14, padding:16, border:"1px solid #1e3a5f", marginBottom:14 }}>
                <h3 style={{ margin:"0 0 12px", color:"#94a3b8", fontSize:13, fontWeight:700 }}>Agendamentos por dia da semana</h3>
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

          {/* ── TAB: CONFIG ── */}
          {tab==="config" && (
            <div>
              <div style={{ background:"#0f172a", borderRadius:14, padding:20, border:"1px solid #1e3a5f" }}>
                <h3 style={{ margin:"0 0 8px", color:"#f1f5f9", fontSize:16 }}>Duração do slot</h3>
                <p style={{ color:"#64748b", fontSize:13, margin:"0 0 16px" }}>Tempo de cada agendamento em minutos. Afeta os horários exibidos para os usuários.</p>
                <input type="number" min={15} max={240} step={15} value={slotInput}
                  onChange={e => setSlotInput(Number(e.target.value))}
                  style={{ ...inp, width:"auto", marginRight:12, display:"inline-block" }} />
                <span style={{ color:"#64748b", fontSize:13 }}>minutos</span>
                <button onClick={() => { onSlotChange(slotInput); showToast("✅ Slot atualizado!"); }}
                  style={{ ...btn, marginTop:16, background:"#0ea5e9", color:"#fff" }}>
                  Salvar Configuração
                </button>
              </div>
            </div>
          )}

          {/* ── TAB: EMAILS ── */}
          {tab==="emails" && (
            <div>
              <div style={{ background:"#0f172a", borderRadius:14, padding:16, border:"1px solid #1e3a5f", marginBottom:14 }}>
                <h3 style={{ margin:"0 0 12px", color:"#f1f5f9", fontSize:15 }}>Autorizar novo e-mail</h3>
                <div style={{ display:"flex", gap:8 }}>
                  <input placeholder="email@dominio.com" value={newEmail} onChange={e=>setNewEmail(e.target.value)}
                    style={{ ...inp, flex:1 }} />
                  <button onClick={() => {
                    const t = newEmail.trim().toLowerCase();
                    if (!t || emails.includes(t)) return;
                    onAddEmail(t); setNewEmail(""); showToast("✅ E-mail autorizado!");
                  }} style={{ padding:"12px 16px", borderRadius:10, border:"none", background:"#0ea5e9", color:"#fff", cursor:"pointer", fontWeight:700, whiteSpace:"nowrap" }}>
                    Autorizar
                  </button>
                </div>
              </div>
              <div style={{ background:"#0f172a", borderRadius:14, border:"1px solid #1e3a5f", overflow:"hidden" }}>
                {emails.length === 0 && <p style={{ padding:16, color:"#64748b", margin:0, fontSize:13 }}>Nenhum e-mail autorizado.</p>}
                {emails.map((e,i) => (
                  <div key={e} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 16px", borderBottom: i<emails.length-1?"1px solid #1e293b":"none" }}>
                    <span style={{ color:"#cbd5e1", fontSize:13 }}>{e}</span>
                    <button onClick={() => { onRemoveEmail(e); showToast("🗑️ E-mail removido."); }}
                      style={{ padding:"4px 10px", borderRadius:8, border:"none", background:"#450a0a", color:"#fca5a5", cursor:"pointer", fontSize:11, fontWeight:700 }}>
                      Remover
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB: LIST ── */}
          {tab==="list" && (
            <div>
              {bookings.length === 0 && (
                <div style={{ textAlign:"center", padding:40, color:"#64748b" }}>
                  <div style={{ fontSize:36 }}>📭</div>
                  <p>Nenhum agendamento ainda.</p>
                </div>
              )}
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {[...bookings].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)).map(b => {
                  const sp = SPORTS.find(s=>s.id===b.sport);
                  return (
                    <div key={b.id} style={{ background:"#0f172a", borderRadius:12, padding:14, border:"1px solid #1e3a5f" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                        <div>
                          <div style={{ fontWeight:700, color:"#f1f5f9", fontSize:14 }}>{b.name}</div>
                          <div style={{ color:"#64748b", fontSize:11 }}>{b.identifier}</div>
                        </div>
                        <span style={{ fontSize:20 }}>{sp?.emoji}</span>
                      </div>
                      <div style={{ display:"flex", gap:12, marginBottom:10, flexWrap:"wrap" }}>
                        <span style={{ color:"#38bdf8", fontSize:12 }}>📅 {b.date}</span>
                        <span style={{ color:"#38bdf8", fontSize:12 }}>⏰ {b.time}</span>
                        <span style={{ color:"#94a3b8", fontSize:12 }}>📞 {b.phone}</span>
                      </div>
                      <button onClick={() => { onCancelBooking(b.id); setCancelModal(b); }}
                        style={{ width:"100%", padding:"8px 0", borderRadius:8, border:"none", background:"#450a0a", color:"#fca5a5", cursor:"pointer", fontWeight:700, fontSize:12 }}>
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

      {/* ─ CANCEL MODAL ─ */}
      {cancelModal && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.8)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:9999, padding:16 }}>
          <div style={{ background:"#0f172a", borderRadius:20, padding:24, border:"1px solid #1e3a5f", maxWidth:400, width:"100%" }}>
            <div style={{ fontSize:36, textAlign:"center", marginBottom:12 }}>⚠️</div>
            <h3 style={{ margin:"0 0 8px", textAlign:"center", color:"#fbbf24" }}>Agendamento Cancelado</h3>
            <p style={{ color:"#94a3b8", fontSize:13, textAlign:"center", margin:"0 0 16px" }}>
              O horário foi liberado na agenda. Deseja notificar o usuário?
            </p>
            <div style={{ background:"#0c1a2a", borderRadius:10, padding:12, marginBottom:16, border:"1px solid #1e3a5f" }}>
              <p style={{ margin:0, color:"#64748b", fontSize:12, lineHeight:1.6 }}>
                <strong style={{color:"#94a3b8"}}>Cliente:</strong> {cancelModal.name}<br/>
                <strong style={{color:"#94a3b8"}}>Data:</strong> {formatDisplayDate(cancelModal.date)}<br/>
                <strong style={{color:"#94a3b8"}}>Hora:</strong> {cancelModal.time}<br/>
                <strong style={{color:"#94a3b8"}}>Esporte:</strong> {SPORTS.find(s=>s.id===cancelModal.sport)?.label}
              </p>
            </div>
            <a href={waLink(cancelModal.phone, cancelMsg)} target="_blank" rel="noopener noreferrer"
              style={{ display:"block", padding:"12px", borderRadius:10, background:"#22c55e", color:"#fff", fontWeight:700, fontSize:14, textDecoration:"none", textAlign:"center", marginBottom:10 }}>
              📲 Notificar Cancelamento via WhatsApp
            </a>
            <button onClick={() => setCancelModal(null)}
              style={{ width:"100%", padding:"10px 0", borderRadius:10, border:"none", background:"#1e293b", color:"#94a3b8", cursor:"pointer", fontWeight:600 }}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
