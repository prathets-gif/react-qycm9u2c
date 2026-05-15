import React, { useState, useEffect, useRef } from 'react';

// ═══════════════════════════════════════════════════
// FIREBASE REST API — ไม่ต้อง install package
// ═══════════════════════════════════════════════════
const FB_URL = "https://work-order-3e101-default-rtdb.asia-southeast1.firebasedatabase.app/greenview";
const FB_KEY = "AIzaSyC3Daj9jAtDeAUFYJ57agDGOPSOooedt3w";
const POLL_MS = 4000;

async function fbRead() {
  const r = await fetch(`${FB_URL}.json?key=${FB_KEY}`);
  if (!r.ok) throw new Error("read "+r.status);
  return await r.json(); // null ถ้ายังไม่มีข้อมูล
}

async function fbWrite(data) {
  const r = await fetch(`${FB_URL}.json?key=${FB_KEY}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw new Error("write "+r.status);
  return await r.json();
}

// ═══════════════════════════════════════════════════
// DEFAULT DATA
// ═══════════════════════════════════════════════════
const DEF_TECHS = [
  { id:1, name:"สมชาย มั่นคง",   spec:"ไฟฟ้า / แอร์",           av:"SC", on:true },
  { id:2, name:"วิชัย สุขสันต์", spec:"ประปา / ทั่วไป",         av:"WC", on:true },
  { id:3, name:"อนุชา ดีงาม",    spec:"เฟอร์นิเจอร์ / ทั่วไป",  av:"AC", on:true },
  { id:4, name:"ประสิทธิ์ ใจดี", spec:"IT / ไฟฟ้า",             av:"PS", on:true },
];
const DEF_DB = { jobs:[], log:[], techs:DEF_TECHS };

// ═══════════════════════════════════════════════════
// ROLES
// ═══════════════════════════════════════════════════
const ROLES = {
  front: { label:"Front Office", group:"staff", color:"#2980b9", pass:"front1" },
  fb:    { label:"F&B",          group:"staff", color:"#e67e22", pass:"fb1"    },
  hk:    { label:"Housekeeping", group:"staff", color:"#8e44ad", pass:"hk1"    },
  it:    { label:"IT",           group:"staff", color:"#16a085", pass:"it1"    },
  kc:    { label:"Kitchen",      group:"staff", color:"#c0392b", pass:"kc1"    },
  chief: { label:"หัวหน้าช่าง", group:"chief", color:"#f0a500", pass:"chief1" },
};

const CATS = [
  { id:"electrical", th:"ไฟฟ้า",            en:"Electrical" },
  { id:"plumbing",   th:"ประปา",            en:"Plumbing"   },
  { id:"ac",         th:"แอร์/ระบายอากาศ", en:"AC"         },
  { id:"furniture",  th:"เฟอร์นิเจอร์",    en:"Furniture"  },
  { id:"general",    th:"งานทั่วไป",        en:"General"    },
  { id:"it",         th:"IT / โทรทัศน์",   en:"IT / TV"    },
];

const PRI = {
  urgent:{ th:"ด่วนมาก",     en:"Urgent", c:"#e74c3c" },
  high:  { th:"ด่วน",        en:"High",   c:"#e67e22" },
  normal:{ th:"ปกติ",        en:"Normal", c:"#3498db" },
  low:   { th:"ไม่เร่งด่วน", en:"Low",   c:"#27ae60" },
};

const STAT = {
  pending:   { l:"รอรับเรื่อง",     c:"#e67e22", i:"⏳" },
  assigned:  { l:"มอบหมายแล้ว",    c:"#8e44ad", i:"👤" },
  inprogress:{ l:"กำลังดำเนินการ", c:"#3498db", i:"🔧" },
  done:      { l:"เสร็จแล้ว",       c:"#27ae60", i:"✅" },
  cancelled: { l:"ยกเลิก",         c:"#555",    i:"❌" },
};

// ═══════════════════════════════════════════════════
// FIREBASE HELPERS
// ═══════════════════════════════════════════════════
const nowStr = () =>
  new Date().toLocaleString("th-TH",{
    hour12:false, year:"numeric", month:"2-digit",
    day:"2-digit", hour:"2-digit", minute:"2-digit",
  }).replace(",","");

// ═══════════════════════════════════════════════════
// THEME
// ═══════════════════════════════════════════════════
const BG="#0a0a0a", SUR="#141414", SUR2="#1c1c1c",
      BDR="#2a2a2a", TXT="#f0f0f0", MUT="#666", ACC="#f0a500";

const dInp = {
  width:"100%", border:"1.5px solid "+BDR, borderRadius:10,
  padding:"10px 13px", fontSize:14, fontFamily:"inherit",
  outline:"none", boxSizing:"border-box", background:SUR2, color:TXT,
};
const cardD = { background:SUR, borderRadius:14, border:"1px solid "+BDR };
const OVL = { position:"fixed", inset:0, background:"#000d", zIndex:1000,
  display:"flex", alignItems:"center", justifyContent:"center", padding:16 };
const MOD = { background:SUR, borderRadius:18, width:"100%", maxWidth:520,
  maxHeight:"90vh", overflowY:"auto", border:"1px solid "+BDR };

const bP = (col=ACC) => ({
  background:col, color:col===ACC?"#000":"#fff", border:"none",
  borderRadius:10, padding:"9px 18px", fontSize:14,
  fontWeight:800, cursor:"pointer", fontFamily:"inherit",
});
const bO = {
  background:"none", color:ACC, border:"1.5px solid "+ACC,
  borderRadius:10, padding:"8px 14px", fontSize:13,
  cursor:"pointer", fontFamily:"inherit",
};

// ═══════════════════════════════════════════════════
// ATOMS
// ═══════════════════════════════════════════════════
function SBg({ s }) {
  const x = STAT[s] || STAT.pending;
  return <span style={{ background:x.c+"22", color:x.c, border:"1px solid "+x.c+"44",
    borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700, whiteSpace:"nowrap" }}>
    {x.i} {x.l}</span>;
}
function PBg({ p }) {
  const x = PRI[p] || PRI.normal;
  return <span style={{ background:x.c+"22", color:x.c, border:"1px solid "+x.c+"33",
    borderRadius:20, padding:"2px 9px", fontSize:10, fontWeight:700 }}>{x.th}</span>;
}
function Av({ ini, col=ACC, sz=36 }) {
  return <div style={{ width:sz, height:sz, borderRadius:"50%", background:col+"33",
    border:"2px solid "+col, color:col, fontWeight:800, fontSize:sz*.36,
    display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{ini}</div>;
}
function Lb({ children }) {
  return <div style={{ color:MUT, fontSize:12, fontWeight:700, marginBottom:6,
    textTransform:"uppercase", letterSpacing:.6 }}>{children}</div>;
}

// ═══════════════════════════════════════════════════
// JOB CARD
// ═══════════════════════════════════════════════════
function JobCard({ job, techs, onClick }) {
  const tech = techs.find(t => t.id === job.techId);
  return (
    <div onClick={onClick} style={{ ...cardD, padding:"13px 16px", cursor:"pointer",
      borderLeft:"3px solid "+(PRI[job.priority]?.c||"#888"),
      display:"flex", alignItems:"center", gap:13, transition:"background .15s" }}
      onMouseEnter={e => e.currentTarget.style.background = SUR2}
      onMouseLeave={e => e.currentTarget.style.background = SUR}>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontWeight:700, fontSize:14, color:TXT, overflow:"hidden",
          textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
          <span style={{ color:ACC, marginRight:6 }}>{job.id}</span>
          {job.dept}{job.roomNo ? " · "+job.roomNo : ""}
        </div>
        <div style={{ fontSize:13, color:"#aaa", overflow:"hidden",
          textOverflow:"ellipsis", whiteSpace:"nowrap", marginTop:2 }}>{job.desc}</div>
        <div style={{ fontSize:11, color:MUT, marginTop:3 }}>
          {job.reporter} · {job.createdAt}
        </div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:5, flexShrink:0 }}>
        <SBg s={job.status} />
        <PBg p={job.priority} />
        {tech && <span style={{ fontSize:11, color:MUT }}>👤 {tech.name.split(" ")[0]}</span>}
        {job.images?.length > 0 && (
          <span style={{ fontSize:11, color:"#3498db" }}>📷 {job.images.length}</span>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// JOB MODAL
// ═══════════════════════════════════════════════════
function JobModal({ job, roleId, techs, onClose, onSave }) {
  const isDyn  = roleId.startsWith("dtech_");
  const grp    = isDyn ? "tech" : ROLES[roleId]?.group;
  const myTid  = isDyn ? Number(roleId.replace("dtech_","")) : ROLES[roleId]?.tid;
  const [tid,  setTid]  = useState(job.techId || "");
  const [note, setNote] = useState(job.note || "");
  const [sav,  setSav]  = useState(false);
  const tech = techs.find(t => t.id === job.techId);
  const cat  = CATS.find(c => c.id === job.category);

  const act = async (st, newTid, nn) => {
    setSav(true);
    await onSave(job.id, {
      status:st,
      techId:newTid !== undefined ? (Number(newTid)||null) : job.techId,
      note:nn ?? note,
    });
    setSav(false); onClose();
  };

  return (
    <div style={OVL}>
      <div style={MOD}>
        <div style={{ padding:"15px 18px", borderBottom:"1px solid "+BDR,
          display:"flex", alignItems:"center", gap:10,
          position:"sticky", top:0, background:SUR, zIndex:1 }}>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:15, color:TXT }}>
              <span style={{ color:ACC }}>{job.id}</span> · {cat?.th||job.category}
            </div>
            <div style={{ fontSize:12, color:MUT }}>
              {job.dept}{job.roomNo ? " · ห้อง "+job.roomNo : ""}
            </div>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none",
            fontSize:20, cursor:"pointer", color:MUT }}>✕</button>
        </div>

        <div style={{ padding:"16px 18px", display:"flex", flexDirection:"column", gap:13 }}>
          <div style={{ background:SUR2, borderRadius:10, padding:"11px 13px",
            lineHeight:1.7, color:"#ccc", fontSize:14 }}>{job.desc}</div>

          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <SBg s={job.status} /><PBg p={job.priority} />
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:9 }}>
            {[["ผู้แจ้ง",job.reporter],["แจ้งเมื่อ",job.createdAt],
              ["อัปเดต",job.updatedAt],["ช่าง",tech?tech.name:"ยังไม่มอบหมาย"]
            ].map(([l,v]) => (
              <div key={l} style={{ background:SUR2, borderRadius:8, padding:"9px 11px" }}>
                <div style={{ fontSize:10, color:MUT, fontWeight:700,
                  textTransform:"uppercase", marginBottom:2 }}>{l}</div>
                <div style={{ color:TXT, fontWeight:600, fontSize:13 }}>{v}</div>
              </div>
            ))}
          </div>

          {job.note && (
            <div style={{ background:"#2a2200", border:"1px solid #554400",
              borderRadius:8, padding:"10px 12px", fontSize:13, color:"#ffdd66" }}>
              📋 {job.note}
            </div>
          )}

          {/* รูปภาพ */}
          {job.images?.length > 0 && (
            <div>
              <Lb>รูปภาพประกอบ ({job.images.length} รูป)</Lb>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                {job.images.map((src,i) => (
                  <a key={i} href={src} target="_blank" rel="noreferrer">
                    <img src={src} alt={"img"+i}
                      style={{ width:90, height:90, objectFit:"cover",
                        borderRadius:8, border:"1px solid "+BDR, cursor:"pointer" }}
                      onMouseEnter={e => e.target.style.opacity=".75"}
                      onMouseLeave={e => e.target.style.opacity="1"} />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* CHIEF ACTIONS */}
          {grp === "chief" && (
            <div style={{ borderTop:"1px solid "+BDR, paddingTop:12,
              display:"flex", flexDirection:"column", gap:10 }}>
              <div>
                <Lb>มอบหมายช่าง</Lb>
                <select style={dInp} value={tid} onChange={e => setTid(e.target.value)}>
                  <option value="">— เลือกช่าง —</option>
                  {techs.filter(t => t.on).map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.spec})</option>
                  ))}
                </select>
              </div>
              <div>
                <Lb>หมายเหตุ / คำสั่ง</Lb>
                <textarea style={{ ...dInp, height:60, resize:"vertical" }}
                  value={note} onChange={e => setNote(e.target.value)}
                  placeholder="รายละเอียดเพิ่มเติม..." />
              </div>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                <button style={bP()} onClick={() => act("assigned",tid,note)}
                  disabled={sav||!tid}>
                  {sav?"⏳ ":"👤 "}มอบหมาย
                </button>
                {!["done","cancelled"].includes(job.status) && (
                  <button style={bP("#27ae60")} onClick={() => act("done",tid,note)}
                    disabled={sav}>✅ ปิดงาน</button>
                )}
                {job.status !== "cancelled" && (
                  <button style={bP("#333")} onClick={() => act("cancelled",null,note)}
                    disabled={sav}>❌ ยกเลิก</button>
                )}
              </div>
            </div>
          )}

          {/* TECH ACTIONS */}
          {grp === "tech" && (
            <div style={{ borderTop:"1px solid "+BDR, paddingTop:12,
              display:"flex", flexDirection:"column", gap:10 }}>
              <div>
                <Lb>บันทึกการซ่อม</Lb>
                <textarea style={{ ...dInp, height:60, resize:"vertical" }}
                  value={note} onChange={e => setNote(e.target.value)}
                  placeholder="อธิบายสิ่งที่ทำ..." />
              </div>
              <div style={{ display:"flex", gap:8 }}>
                {job.status === "assigned" && (
                  <button style={bP("#3498db")}
                    onClick={() => act("inprogress",myTid,note)} disabled={sav}>
                    🔧 รับงาน / เริ่มซ่อม
                  </button>
                )}
                {job.status === "inprogress" && (
                  <button style={bP("#27ae60")}
                    onClick={() => act("done",myTid,note)} disabled={sav}>
                    ✅ ซ่อมเสร็จแล้ว
                  </button>
                )}
                {!["assigned","inprogress"].includes(job.status) && (
                  <div style={{ color:MUT, fontSize:13 }}>ไม่มีงานที่ต้องดำเนินการ</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// SETTINGS MODAL
// ═══════════════════════════════════════════════════
function SettingsModal({ techs, onClose, onSave }) {
  const [draft, setDraft] = useState(techs.map(t => ({ ...t })));
  const [sav,   setSav]   = useState(false);
  const [delId, setDelId] = useState(null);

  const upd = (id,f,v) => setDraft(d => d.map(t => t.id===id ? {...t,[f]:v} : t));

  const addTech = () => {
    const newId = Math.max(0,...draft.map(t=>t.id)) + 1;
    setDraft(d => [...d, {
      id:newId, name:"ช่างใหม่ "+newId,
      spec:"ระบุความเชี่ยวชาญ",
      av:String(newId).padStart(2,"0"), on:true,
    }]);
  };

  const removeTech = (id) => { setDraft(d => d.filter(t => t.id!==id)); setDelId(null); };
  const save = async () => { setSav(true); await onSave(draft); setSav(false); onClose(); };

  return (
    <div style={OVL}>
      <div style={{ ...MOD, maxWidth:540 }}>
        <div style={{ padding:"15px 18px", borderBottom:"1px solid "+BDR,
          display:"flex", alignItems:"center", justifyContent:"space-between",
          position:"sticky", top:0, background:SUR, zIndex:1 }}>
          <div style={{ fontWeight:800, fontSize:16, color:TXT }}>⚙️ จัดการทีมช่าง</div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <span style={{ color:MUT, fontSize:12 }}>{draft.length} คน</span>
            <button onClick={onClose} style={{ background:"none", border:"none",
              fontSize:20, cursor:"pointer", color:MUT }}>✕</button>
          </div>
        </div>

        <div style={{ padding:18, display:"flex", flexDirection:"column", gap:14 }}>
          {draft.length === 0 && (
            <div style={{ textAlign:"center", color:MUT, padding:24, fontSize:13 }}>
              ยังไม่มีช่าง กดปุ่มด้านล่างเพื่อเพิ่ม
            </div>
          )}

          {draft.map(t => (
            <div key={t.id} style={{ ...cardD, padding:16 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                <Av ini={t.av} col={t.on ? "#27ae60" : MUT} />
                <div style={{ color:TXT, fontWeight:700, fontSize:13 }}>ช่าง #{t.id}</div>
                <button onClick={() => upd(t.id,"on",!t.on)} style={{
                  background:t.on?"#27ae6022":"#55555522",
                  border:"1px solid "+(t.on?"#27ae60":"#555"),
                  borderRadius:20, padding:"3px 10px", cursor:"pointer",
                  color:t.on?"#27ae60":"#888", fontSize:11, fontWeight:700, fontFamily:"inherit",
                }}>{t.on ? "● Online" : "○ Offline"}</button>
                <button onClick={() => setDelId(t.id)} style={{
                  marginLeft:"auto", background:"#e74c3c22",
                  border:"1px solid #e74c3c44", borderRadius:8,
                  padding:"3px 10px", cursor:"pointer",
                  color:"#e74c3c", fontSize:11, fontWeight:700, fontFamily:"inherit",
                }}>🗑 ลบ</button>
              </div>

              {delId === t.id && (
                <div style={{ background:"#e74c3c11", border:"1px solid #e74c3c33",
                  borderRadius:8, padding:"10px 12px", marginBottom:12,
                  display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
                  <span style={{ color:"#e74c3c", fontSize:13, flex:1 }}>
                    ลบ "{t.name}" ออกจากทีม?
                  </span>
                  <button onClick={() => removeTech(t.id)}
                    style={{ ...bP("#e74c3c"), padding:"5px 12px", fontSize:12 }}>
                    ยืนยันลบ
                  </button>
                  <button onClick={() => setDelId(null)}
                    style={{ ...bO, padding:"5px 12px", fontSize:12 }}>
                    ยกเลิก
                  </button>
                </div>
              )}

              <div style={{ display:"flex", flexDirection:"column", gap:9 }}>
                <div>
                  <Lb>ชื่อ - สกุล</Lb>
                  <input style={dInp} value={t.name}
                    onChange={e => upd(t.id,"name",e.target.value)} />
                </div>
                <div>
                  <Lb>ความเชี่ยวชาญ</Lb>
                  <input style={dInp} value={t.spec}
                    onChange={e => upd(t.id,"spec",e.target.value)} />
                </div>
                <div>
                  <Lb>ตัวย่อ (2 ตัวอักษร)</Lb>
                  <input style={{ ...dInp, textTransform:"uppercase", maxWidth:100 }}
                    value={t.av} maxLength={2}
                    onChange={e => upd(t.id,"av",e.target.value.toUpperCase())} />
                </div>
                <div style={{ background:SUR2, borderRadius:8, padding:"8px 12px",
                  fontSize:12, color:MUT }}>
                  🔑 รหัสผ่าน: <span style={{ color:ACC, fontWeight:700 }}>tech{t.id}</span>
                </div>
              </div>
            </div>
          ))}

          <button onClick={addTech} style={{
            width:"100%", padding:"12px", background:"none",
            border:"2px dashed "+BDR, borderRadius:12, cursor:"pointer",
            color:ACC, fontFamily:"inherit", fontSize:14, fontWeight:700,
            display:"flex", alignItems:"center", justifyContent:"center", gap:8,
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor=ACC; e.currentTarget.style.background=ACC+"11"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor=BDR; e.currentTarget.style.background="none"; }}>
            + เพิ่มช่างคนใหม่
          </button>

          <div style={{ display:"flex", gap:10, justifyContent:"flex-end", paddingTop:4 }}>
            <button onClick={onClose} style={bO}>ยกเลิก</button>
            <button onClick={save} disabled={sav} style={bP()}>
              {sav ? "⏳ กำลังบันทึก..." : "💾 บันทึกทั้งหมด"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// LOGIN
// ═══════════════════════════════════════════════════
function LoginScreen({ onLogin, techs }) {
  const [rid, setRid] = useState("front");
  const [pw,  setPw]  = useState("");
  const [err, setErr] = useState("");

  const go = () => {
    if (rid.startsWith("dtech_")) {
      const tid = Number(rid.replace("dtech_",""));
      if (pw.trim() === "tech"+tid) { onLogin(rid); return; }
      setErr("รหัสผ่านไม่ถูกต้อง"); return;
    }
    const r = ROLES[rid];
    if (!r) { setErr("ไม่พบ role"); return; }
    if (pw.trim() === r.pass) { onLogin(rid); return; }
    setErr("รหัสผ่านไม่ถูกต้อง");
  };

  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column",
      alignItems:"center", justifyContent:"center",
      background:BG, fontFamily:"'Sarabun',sans-serif", padding:20 }}>
      <div style={{ fontSize:40, marginBottom:12 }}>🌿</div>
      <h2 style={{ color:TXT, fontWeight:800, fontSize:22, margin:"0 0 4px" }}>
        THE GREEN VIEW
      </h2>
      <p style={{ color:MUT, fontSize:13, margin:"0 0 26px" }}>Hotel Maintenance System</p>

      <div style={{ ...cardD, padding:"24px 22px", width:"100%", maxWidth:360 }}>
        <div style={{ marginBottom:13 }}>
          <Lb>แผนก / ตำแหน่ง</Lb>
          <select value={rid}
            onChange={e => { setRid(e.target.value); setPw(""); setErr(""); }}
            style={dInp}>
            <optgroup label="── พนักงาน ──">
              <option value="front">🏨 Front Office</option>
              <option value="fb">🍽 F&amp;B</option>
              <option value="hk">🛎 Housekeeping</option>
              <option value="it">💻 IT</option>
              <option value="kc">🍳 Kitchen</option>
            </optgroup>
            <optgroup label="── ทีมช่าง ──">
              <option value="chief">👑 หัวหน้าช่าง</option>
              {(techs||DEF_TECHS).map(t => (
                <option key={t.id} value={"dtech_"+t.id}>🔧 {t.name}</option>
              ))}
            </optgroup>
          </select>
        </div>
        <div style={{ marginBottom:18 }}>
          <Lb>รหัสผ่าน</Lb>
          <input type="password" style={dInp} placeholder="กรอกรหัสผ่าน"
            value={pw}
            onChange={e => { setPw(e.target.value); setErr(""); }}
            onKeyDown={e => e.key==="Enter" && go()} />
          {err && <div style={{ color:"#e74c3c", fontSize:13, marginTop:7, fontWeight:600 }}>{err}</div>}
        </div>
        <button onClick={go}
          style={{ ...bP(), width:"100%", padding:"12px", fontSize:16, borderRadius:12 }}>
          เข้าสู่ระบบ
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// STAFF VIEW
// ═══════════════════════════════════════════════════
function StaffView({ roleId, appDb, onLogout }) {
  const role = ROLES[roleId];
  const [step,   setStep]   = useState("form");
  const [jobId,  setJobId]  = useState("");
  const [busy,   setBusy]   = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [images, setImages] = useState([]);
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    roomNo:"", category:"general", priority:"normal", desc:"", reporter:"",
  });
  const set = (k,v) => setForm(f => ({ ...f, [k]:v }));
  const ok = form.desc.trim() && form.reporter.trim();

  const handleFiles = (e) => {
    Array.from(e.target.files).forEach(file => {
      if (!file.type.startsWith("image/")) return;
      if (file.size > 2*1024*1024) { alert("รูปขนาดไม่เกิน 2MB"); return; }
      const reader = new FileReader();
      reader.onload = ev => setImages(p => [...p, ev.target.result]);
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const submit = async () => {
    if (!ok||busy) return;
    setBusy(true); setErrMsg("");
    try {
      const snap  = await fbRead();
      const base  = (snap&&Array.isArray(snap.jobs)) ? snap : DEF_DB;
      const id    = "J"+String((base.jobs||[]).length+1).padStart(3,"0");
      const now   = nowStr();
      const job   = {
        id, dept:role.label, roomNo:form.roomNo,
        category:form.category, priority:form.priority,
        desc:form.desc, reporter:form.reporter,
        status:"pending", techId:null, note:"",
        images: images,
        createdAt:now, updatedAt:now,
      };
      const newDB = {
        jobs:  [...(base.jobs||[]), job],
        log:   [{ time:now, actor:"["+role.label+"]", text:"แจ้งซ่อม "+id+": "+form.desc },
                ...(base.log||[])].slice(0,100),
        techs: base.techs || DEF_TECHS,
      };
      await fbWrite(newDB);
      setJobId(id); setStep("success");
    } catch(e) { setErrMsg("ส่งไม่สำเร็จ: "+e.message); }
    setBusy(false);
  };

  const reset = () => {
    setStep("form"); setJobId(""); setErrMsg(""); setImages([]);
    setForm({ roomNo:"", category:"general", priority:"normal", desc:"", reporter:"" });
  };

  return (
    <div style={{ fontFamily:"'Sarabun',sans-serif", minHeight:"100vh",
      background:BG, display:"flex", flexDirection:"column", alignItems:"center" }}>

      <div style={{ width:"100%", padding:"12px 18px", display:"flex",
        alignItems:"center", gap:12, borderBottom:"1px solid "+BDR, background:SUR }}>
        <span style={{ fontSize:22 }}>🌿</span>
        <div style={{ flex:1 }}>
          <div style={{ color:TXT, fontWeight:800, fontSize:14 }}>THE GREEN VIEW</div>
          <div style={{ color:ACC, fontSize:11, fontWeight:600 }}>แจ้งซ่อมออนไลน์</div>
        </div>
        <div style={{ background:role.color+"33", border:"1px solid "+role.color+"55",
          borderRadius:20, padding:"3px 11px", color:TXT, fontSize:12, fontWeight:700 }}>
          {role.label}
        </div>
        <button onClick={onLogout} style={{ background:SUR2, border:"1px solid "+BDR,
          color:MUT, borderRadius:8, padding:"5px 9px", cursor:"pointer",
          fontFamily:"inherit", fontSize:12 }}>ออก</button>
      </div>

      <div style={{ width:"100%", maxWidth:500, padding:"22px 18px", flex:1 }}>
        {step === "form" && (
          <div>
            <h2 style={{ color:TXT, fontSize:19, fontWeight:800, margin:"0 0 18px" }}>
              แจ้งซ่อม / Repair Request
            </h2>
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div>
                <Lb>ห้อง / พื้นที่</Lb>
                <input style={dInp} placeholder="เช่น ห้อง 301, ล็อบบี้..."
                  value={form.roomNo} onChange={e => set("roomNo",e.target.value)} />
              </div>
              <div>
                <Lb>ประเภทงาน</Lb>
                <select style={dInp} value={form.category}
                  onChange={e => set("category",e.target.value)}>
                  {CATS.map(c => <option key={c.id} value={c.id}>{c.th} / {c.en}</option>)}
                </select>
              </div>
              <div>
                <Lb>ความเร่งด่วน</Lb>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  {Object.entries(PRI).map(([k,v]) => (
                    <button key={k} onClick={() => set("priority",k)} style={{
                      border:"2px solid "+(form.priority===k?v.c:BDR),
                      background:form.priority===k?v.c+"22":SUR2,
                      borderRadius:10, padding:"8px", cursor:"pointer",
                      color:form.priority===k?v.c:MUT,
                      fontFamily:"inherit", fontWeight:700, fontSize:13, transition:"all .15s",
                    }}>
                      <div>{v.en}</div>
                      <div style={{ fontSize:11, opacity:.8 }}>{v.th}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Lb>รายละเอียดปัญหา *</Lb>
                <textarea style={{ ...dInp, height:90, resize:"vertical" }}
                  placeholder="อธิบายปัญหา เช่น แอร์ไม่เย็น, หลอดไฟขาด..."
                  value={form.desc} onChange={e => set("desc",e.target.value)} />
              </div>
              <div>
                <Lb>ชื่อผู้แจ้ง *</Lb>
                <input style={dInp} placeholder="ชื่อ - ตำแหน่ง"
                  value={form.reporter} onChange={e => set("reporter",e.target.value)} />
              </div>
              {/* UPLOAD */}
              <div>
                <Lb>รูปภาพประกอบ (ถ้ามี, สูงสุด 2MB/รูป)</Lb>
                <input ref={fileRef} type="file" accept="image/*" multiple
                  style={{ display:"none" }} onChange={handleFiles} />
                <button onClick={() => fileRef.current.click()} style={{
                  width:"100%", padding:"11px",
                  background:"none", border:"2px dashed "+BDR,
                  borderRadius:10, cursor:"pointer", color:MUT,
                  fontFamily:"inherit", fontSize:13,
                  display:"flex", alignItems:"center", justifyContent:"center", gap:8,
                }}>
                  <span style={{ fontSize:18 }}>📷</span> กดเพื่อเลือกรูปภาพ
                </button>
                {images.length > 0 && (
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:10 }}>
                    {images.map((src,i) => (
                      <div key={i} style={{ position:"relative" }}>
                        <img src={src} alt="" style={{ width:80, height:80,
                          objectFit:"cover", borderRadius:8, border:"1px solid "+BDR }} />
                        <button onClick={() => setImages(p=>p.filter((_,j)=>j!==i))} style={{
                          position:"absolute", top:-6, right:-6,
                          width:20, height:20, borderRadius:"50%",
                          background:"#e74c3c", border:"none", color:"#fff",
                          cursor:"pointer", fontSize:11, fontWeight:800,
                          display:"flex", alignItems:"center", justifyContent:"center", padding:0,
                        }}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {errMsg && (
                <div style={{ color:"#e74c3c", fontSize:13, fontWeight:600,
                  background:"#e74c3c11", border:"1px solid #e74c3c33",
                  borderRadius:8, padding:"8px 12px" }}>⚠️ {errMsg}</div>
              )}
              <button onClick={submit} disabled={!ok||busy} style={{
                background:ok?ACC:"#222", color:ok?"#000":"#555",
                border:"none", borderRadius:12, padding:"13px", fontSize:15,
                fontWeight:800, cursor:ok?"pointer":"not-allowed",
                fontFamily:"inherit", marginTop:4,
              }}>
                {busy ? "⏳ กำลังส่ง..." : "ส่งแจ้งซ่อม  /  Submit"}
              </button>
            </div>
          </div>
        )}

        {step === "success" && (
          <div style={{ textAlign:"center", paddingTop:20 }}>
            <div style={{ width:76, height:76, borderRadius:"50%",
              background:ACC+"22", border:"3px solid "+ACC,
              display:"flex", alignItems:"center", justifyContent:"center",
              margin:"0 auto 18px", fontSize:32, color:ACC }}>✓</div>
            <h2 style={{ color:TXT, fontSize:21, fontWeight:800, margin:"0 0 6px" }}>
              ส่งแจ้งซ่อมสำเร็จ!
            </h2>
            <div style={{ color:ACC, fontSize:19, fontWeight:800, marginBottom:6 }}>
              รหัสงาน: {jobId}
            </div>
            <p style={{ color:MUT, fontSize:13, lineHeight:1.8, marginBottom:22 }}>
              ทีมช่างได้รับการแจ้งแล้ว<br/>หัวหน้าช่างจะมอบหมายงานโดยเร็ว
            </p>
            <button onClick={reset}
              style={{ ...bP(), padding:"10px 26px", fontSize:14, borderRadius:12 }}>
              + แจ้งซ่อมอีกครั้ง
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// ENGINEERING VIEW
// ═══════════════════════════════════════════════════
function EngView({ roleId, appDb, synced, onLogout, onWrite }) {
  const isDyn  = roleId.startsWith("dtech_");
  const grp    = isDyn ? "tech" : ROLES[roleId]?.group;
  const myTid  = isDyn ? Number(roleId.replace("dtech_","")) : ROLES[roleId]?.tid;

  const jobs   = appDb.jobs  || [];
  const techs  = appDb.techs || DEF_TECHS;
  const log    = appDb.log   || [];
  const myTech = techs.find(t => t.id === myTid);
  const actorLabel = myTech ? myTech.name : (ROLES[roleId]?.label || roleId);

  const [tab,   setTab]   = useState("dash");
  const [sel,   setSel]   = useState(null);
  const [showS, setShowS] = useState(false);
  const [fSt,   setFSt]   = useState("all");
  const [fDp,   setFDp]   = useState("all");
  const [srch,  setSrch]  = useState("");
  const [newCnt,setNewCnt]= useState(0);
  const prevLen = useRef(jobs.length);

  useEffect(() => {
    if (jobs.length > prevLen.current) setNewCnt(n=>n+(jobs.length-prevLen.current));
    prevLen.current = jobs.length;
  }, [jobs.length]);

  const updJob = async (id, patch) => {
    const snap = await fbRead();
    const base = (snap&&Array.isArray(snap.jobs)) ? snap : appDb;
    const now  = nowStr();
    const newJobs = (base.jobs||[]).map(j => j.id===id?{...j,...patch,updatedAt:now}:j);
    const changed = newJobs.find(j=>j.id===id);
    const tn = patch.techId ? techs.find(t=>t.id===Number(patch.techId))?.name||"" : "";
    const newLog = [
      { time:now, actor:"["+actorLabel+"]",
        text:"อัปเดต "+id+": "+STAT[changed.status]?.l+(tn?" → "+tn:"") },
      ...(base.log||[]),
    ].slice(0,100);
    await fbWrite({ ...base, jobs:newJobs, log:newLog });
  };

  const saveTechs = async (updated) => {
    const snap = await fbRead();
    const base = (snap&&Array.isArray(snap.jobs)) ? snap : appDb;
    const now  = nowStr();
    const newLog = [
      { time:now, actor:"[หัวหน้าช่าง]", text:"อัปเดตข้อมูลทีมช่าง" },
      ...(base.log||[]),
    ].slice(0,100);
    await fbWrite({ ...base, techs:updated, log:newLog });
  };

  const stats = {
    p: jobs.filter(j=>j.status==="pending").length,
    a: jobs.filter(j=>j.status==="assigned").length,
    i: jobs.filter(j=>j.status==="inprogress").length,
    d: jobs.filter(j=>j.status==="done").length,
    u: jobs.filter(j=>j.priority==="urgent"&&!["done","cancelled"].includes(j.status)).length,
  };

  const depts = [...new Set(jobs.map(j=>j.dept))].sort();
  const vis = jobs.filter(j => {
    if (grp==="tech" && j.techId!==myTid) return false;
    if (fSt!=="all" && j.status!==fSt) return false;
    if (fDp!=="all" && j.dept!==fDp) return false;
    if (srch && !j.desc.includes(srch) && !j.id.includes(srch) && !(j.roomNo||"").includes(srch)) return false;
    return true;
  });

  return (
    <div style={{ fontFamily:"'Sarabun',sans-serif", minHeight:"100vh", background:BG }}>

      {/* HEADER */}
      <div style={{ background:SUR, borderBottom:"1px solid "+BDR, padding:"0 18px",
        display:"flex", alignItems:"center", gap:12, height:54,
        position:"sticky", top:0, zIndex:200 }}>
        <span style={{ fontSize:20 }}>🌿</span>
        <div style={{ flex:1 }}>
          <div style={{ color:TXT, fontWeight:800, fontSize:13 }}>THE GREEN VIEW</div>
          <div style={{ color:ACC, fontSize:10, fontWeight:600 }}>Engineering System</div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:4, fontSize:11, color:MUT }}>
          <span style={{ width:7, height:7, borderRadius:"50%", display:"inline-block",
            background:synced?"#27ae60":"#e67e22" }} />
          {synced ? "ซิงค์แล้ว" : "กำลังซิงค์..."}
        </div>
        {stats.u > 0 && (
          <div style={{ background:"#e74c3c22", border:"1px solid #e74c3c44",
            color:"#e74c3c", borderRadius:20, padding:"2px 9px",
            fontSize:11, fontWeight:800 }}>🔴 {stats.u}</div>
        )}
        {grp==="chief" && (
          <button onClick={() => setShowS(true)}
            style={{ background:SUR2, border:"1px solid "+BDR, color:MUT,
              borderRadius:8, padding:"4px 9px", cursor:"pointer",
              fontFamily:"inherit", fontSize:11 }}>⚙️ ช่าง</button>
        )}
        <div style={{ background:(ROLES[roleId]?.color||"#27ae60")+"22",
          border:"1px solid "+(ROLES[roleId]?.color||"#27ae60")+"44",
          borderRadius:20, padding:"3px 10px", color:TXT, fontSize:11, fontWeight:700 }}>
          {grp==="chief" ? "👑 หัวหน้า" : myTech ? "🔧 "+myTech.name.split(" ")[0] : "🔧"}
        </div>
        <button onClick={onLogout} style={{ background:SUR2, border:"1px solid "+BDR,
          color:MUT, borderRadius:8, padding:"4px 9px", cursor:"pointer",
          fontFamily:"inherit", fontSize:11 }}>ออก</button>
      </div>

      {/* TABS */}
      <div style={{ background:SUR, borderBottom:"1px solid "+BDR,
        display:"flex", padding:"0 18px", overflowX:"auto" }}>
        {[
          { id:"dash",   l:"📊 Dashboard" },
          { id:"jobs",   l:"📋 งาน"+(newCnt>0?" +"+newCnt:"") },
          ...(grp==="chief" ? [{ id:"team", l:"👥 ทีม" }] : []),
          { id:"log",    l:"🕒 ประวัติ" },
          { id:"report", l:"📈 รายงาน" },
        ].map(t => (
          <button key={t.id}
            onClick={() => { setTab(t.id); if(t.id==="jobs") setNewCnt(0); }}
            style={{ background:"none", border:"none", padding:"11px 14px", fontSize:12,
              fontWeight:tab===t.id?800:400, cursor:"pointer",
              color:tab===t.id?ACC:MUT,
              borderBottom:tab===t.id?"2px solid "+ACC:"2px solid transparent",
              fontFamily:"inherit", whiteSpace:"nowrap" }}>{t.l}</button>
        ))}
      </div>

      <div style={{ padding:18, maxWidth:1100, margin:"0 auto" }}>

        {/* DASHBOARD */}
        {tab==="dash" && (
          <div>
            {grp==="tech" && myTech && (
              <div style={{ ...cardD, padding:"12px 16px", marginBottom:14,
                display:"flex", alignItems:"center", gap:11, borderLeft:"3px solid "+ACC }}>
                <Av ini={myTech.av} />
                <div>
                  <div style={{ fontWeight:800, fontSize:14, color:TXT }}>{myTech.name}</div>
                  <div style={{ fontSize:12, color:MUT }}>{myTech.spec}</div>
                </div>
                <div style={{ marginLeft:"auto", fontSize:12, color:"#27ae60", fontWeight:700 }}>
                  ● พร้อมทำงาน
                </div>
              </div>
            )}
            <div style={{ marginBottom:14 }}>
              <h2 style={{ margin:"0 0 2px", fontSize:18, fontWeight:800, color:TXT }}>
                {grp==="chief" ? "👑 หัวหน้าช่าง" : "🔧 "+(myTech?.name||"")}
              </h2>
              <p style={{ margin:0, color:MUT, fontSize:12 }}>
                Firebase Real-time Sync · ข้อมูลอัปเดตทันที
              </p>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",
              gap:11, marginBottom:18 }}>
              {[["⏳","รอรับเรื่อง",stats.p,"#e67e22"],
                ["👤","มอบหมาย",   stats.a,"#8e44ad"],
                ["🔧","กำลังซ่อม", stats.i,"#3498db"],
                ["✅","เสร็จแล้ว", stats.d,"#27ae60"],
              ].map(([ic,lb,vl,col]) => (
                <div key={lb} style={{ ...cardD, padding:"14px 16px", borderLeft:"3px solid "+col }}>
                  <div style={{ fontSize:20, marginBottom:5 }}>{ic}</div>
                  <div style={{ fontSize:26, fontWeight:900, color:col }}>{vl}</div>
                  <div style={{ fontSize:11, color:MUT, marginTop:2 }}>{lb}</div>
                </div>
              ))}
            </div>
            <div style={{ ...cardD, padding:16 }}>
              <div style={{ display:"flex", justifyContent:"space-between",
                alignItems:"center", marginBottom:12 }}>
                <h3 style={{ margin:0, fontSize:14, fontWeight:800, color:TXT }}>งานที่ต้องดำเนินการ</h3>
                <button onClick={() => setTab("jobs")} style={bO}>ดูทั้งหมด →</button>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {jobs.filter(j =>
                  !["done","cancelled"].includes(j.status) &&
                  (grp==="tech" ? j.techId===myTid : true)
                ).slice(0,6).map(j => (
                  <JobCard key={j.id} job={j} techs={techs} onClick={() => setSel(j)} />
                ))}
                {jobs.filter(j =>
                  !["done","cancelled"].includes(j.status) &&
                  (grp==="tech" ? j.techId===myTid : true)
                ).length === 0 && (
                  <div style={{ textAlign:"center", color:MUT, padding:28 }}>✅ ไม่มีงานค้าง</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* JOBS */}
        {tab==="jobs" && (
          <div>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:12 }}>
              <input style={{ ...dInp, flex:"1 1 160px" }} placeholder="ค้นหา..."
                value={srch} onChange={e => setSrch(e.target.value)} />
              <select style={{ ...dInp, flex:"0 0 140px" }} value={fSt}
                onChange={e => setFSt(e.target.value)}>
                <option value="all">สถานะทั้งหมด</option>
                {Object.entries(STAT).map(([k,v]) => (
                  <option key={k} value={k}>{v.i} {v.l}</option>
                ))}
              </select>
              {grp==="chief" && (
                <select style={{ ...dInp, flex:"0 0 140px" }} value={fDp}
                  onChange={e => setFDp(e.target.value)}>
                  <option value="all">แผนกทั้งหมด</option>
                  {depts.map(d => <option key={d}>{d}</option>)}
                </select>
              )}
            </div>
            <div style={{ marginBottom:8, fontSize:11, color:MUT }}>
              {vis.length} / {jobs.length} รายการ
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {vis.length===0
                ? <div style={{ ...cardD, padding:36, textAlign:"center", color:MUT }}>ไม่พบรายการ</div>
                : vis.map(j => <JobCard key={j.id} job={j} techs={techs} onClick={() => setSel(j)} />)
              }
            </div>
          </div>
        )}

        {/* TEAM */}
        {tab==="team" && grp==="chief" && (
          <div>
            <div style={{ display:"flex", justifyContent:"space-between",
              alignItems:"center", marginBottom:14 }}>
              <h2 style={{ margin:0, fontSize:17, fontWeight:800, color:TXT }}>👥 ทีมช่าง</h2>
              <button onClick={() => setShowS(true)} style={bP()}>✏️ แก้ไข / เพิ่มช่าง</button>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:12 }}>
              {techs.map(t => {
                const tj = jobs.filter(j => j.techId===t.id);
                return (
                  <div key={t.id} style={{ ...cardD, padding:16,
                    borderTop:"3px solid "+(t.on?ACC:BDR) }}>
                    <div style={{ display:"flex", gap:10, alignItems:"center", marginBottom:12 }}>
                      <Av ini={t.av} col={t.on?ACC:MUT} />
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight:800, fontSize:13, color:TXT }}>{t.name}</div>
                        <div style={{ fontSize:11, color:MUT }}>{t.spec}</div>
                      </div>
                      <span style={{ fontSize:10, fontWeight:700,
                        color:t.on?"#27ae60":MUT,
                        background:t.on?"#27ae6022":"#55555522",
                        borderRadius:20, padding:"2px 8px" }}>
                        {t.on?"● พร้อม":"○ ออฟ"}
                      </span>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:7, textAlign:"center" }}>
                      {[
                        ["กำลังทำ",tj.filter(j=>j.status==="inprogress").length,"#3498db"],
                        ["รอ",     tj.filter(j=>j.status==="assigned").length,  "#8e44ad"],
                        ["เสร็จ",  tj.filter(j=>j.status==="done").length,      "#27ae60"],
                      ].map(([l,v,c]) => (
                        <div key={l} style={{ background:SUR2, borderRadius:8, padding:"7px 4px" }}>
                          <div style={{ fontWeight:900, fontSize:18, color:c }}>{v}</div>
                          <div style={{ fontSize:10, color:MUT }}>{l}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop:10, fontSize:11, color:MUT, textAlign:"center" }}>
                      🔑 รหัส: <span style={{ color:ACC }}>tech{t.id}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* LOG */}
        {tab==="log" && (
          <div>
            <h2 style={{ margin:"0 0 12px", fontSize:17, fontWeight:800, color:TXT }}>🕒 ประวัติ</h2>
            <div style={{ ...cardD, overflow:"hidden" }}>
              {log.length===0
                ? <div style={{ padding:36, textAlign:"center", color:MUT }}>ยังไม่มีกิจกรรม</div>
                : log.map((l,i) => (
                  <div key={i} style={{ display:"flex", gap:11, alignItems:"flex-start",
                    padding:"9px 15px", borderBottom:"1px solid "+BDR,
                    background:i%2?SUR2:SUR, fontSize:12 }}>
                    <span style={{ color:MUT, whiteSpace:"nowrap", fontSize:11, flexShrink:0 }}>{l.time}</span>
                    <span style={{ color:ACC, fontWeight:700, whiteSpace:"nowrap", flexShrink:0 }}>{l.actor}</span>
                    <span style={{ color:"#ccc" }}>{l.text}</span>
                  </div>
                ))
              }
            </div>
          </div>
        )}

        {/* REPORT */}
        {tab==="report" && (
          <div>
            <h2 style={{ margin:"0 0 12px", fontSize:17, fontWeight:800, color:TXT }}>📈 รายงาน</h2>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))", gap:12 }}>
              {[
                { title:"สถานะงาน", items:Object.entries(STAT).map(([k,v])=>
                    ({ label:v.i+" "+v.l, n:jobs.filter(j=>j.status===k).length, col:v.c })) },
                { title:"ประเภทงาน", items:CATS.map(c=>
                    ({ label:c.th, n:jobs.filter(j=>j.category===c.id).length, col:ACC })) },
                { title:"ความเร่งด่วน", items:Object.entries(PRI).map(([k,v])=>
                    ({ label:v.th, n:jobs.filter(j=>j.priority===k).length, col:v.c })) },
              ].map(sec => (
                <div key={sec.title} style={{ ...cardD, padding:16 }}>
                  <h4 style={{ margin:"0 0 12px", fontWeight:800, color:TXT, fontSize:14 }}>
                    {sec.title}
                  </h4>
                  {sec.items.map(it => {
                    const pct = jobs.length ? Math.round(it.n/jobs.length*100) : 0;
                    return (
                      <div key={it.label} style={{ marginBottom:10 }}>
                        <div style={{ display:"flex", justifyContent:"space-between",
                          fontSize:12, marginBottom:4, color:"#bbb" }}>
                          <span>{it.label}</span><b style={{ color:TXT }}>{it.n}</b>
                        </div>
                        <div style={{ background:SUR2, borderRadius:10, height:6 }}>
                          <div style={{ background:it.col, width:pct+"%",
                            height:6, borderRadius:10, transition:"width .5s" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {sel && (
        <JobModal job={sel} roleId={roleId} techs={techs}
          onClose={() => setSel(null)}
          onSave={async (id,patch) => { await updJob(id,patch); setSel(null); }} />
      )}
      {showS && grp==="chief" && (
        <SettingsModal techs={techs}
          onClose={() => setShowS(false)}
          onSave={saveTechs} />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════
// ROOT — Firebase REST API polling
// ═══════════════════════════════════════════════════
export default function App() {
  const [user,    setUser]    = useState(null);
  const [appDb,   setAppDb]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [synced,  setSynced]  = useState(false);
  const [errMsg,  setErrMsg]  = useState("");
  const [newJobs, setNewJobs] = useState(0);
  const prevLen = useRef(0);

  useEffect(() => {
    // โหลดครั้งแรก
    (async () => {
      try {
        const data = await fbRead();
        if (data && Array.isArray(data.jobs)) {
          setAppDb({ jobs:data.jobs, log:data.log||[], techs:data.techs||DEF_TECHS });
          prevLen.current = data.jobs.length;
        } else {
          await fbWrite(DEF_DB);
          setAppDb(DEF_DB);
        }
        setSynced(true);
      } catch(e) {
        setErrMsg("เชื่อมต่อ Firebase ไม่ได้: "+e.message);
        setAppDb(DEF_DB);
      }
      setLoading(false);
    })();
  }, []);

  // Polling ทุก 4 วิ — ทุกเครื่องเห็นข้อมูลเดียวกัน
  useEffect(() => {
    if (loading || !user) return;
    const id = setInterval(async () => {
      try {
        const data = await fbRead();
        if (data && Array.isArray(data.jobs)) {
          const merged = { jobs:data.jobs, log:data.log||[], techs:data.techs||DEF_TECHS };
          if (merged.jobs.length > prevLen.current) {
            setNewJobs(n => n + (merged.jobs.length - prevLen.current));
          }
          prevLen.current = merged.jobs.length;
          setAppDb(merged);
          setSynced(true);
        }
      } catch {}
    }, POLL_MS);
    return () => clearInterval(id);
  }, [loading, user]);

  if (loading) return (
    <div style={{ minHeight:"100vh", background:BG, display:"flex", alignItems:"center",
      justifyContent:"center", flexDirection:"column", gap:14,
      fontFamily:"'Sarabun',sans-serif" }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ fontSize:34, color:ACC, animation:"spin 1s linear infinite" }}>⟳</div>
      <div style={{ color:TXT, fontWeight:700, fontSize:15 }}>กำลังเชื่อมต่อ Firebase...</div>
      {errMsg && (
        <div style={{ color:"#e74c3c", fontSize:12, maxWidth:300, textAlign:"center" }}>{errMsg}</div>
      )}
    </div>
  );

  if (!user) return (
    <LoginScreen onLogin={setUser} techs={appDb?.techs || DEF_TECHS} />
  );

  const grp = user.startsWith("dtech_") ? "tech" : ROLES[user]?.group;

  if (grp === "staff") return (
    <StaffView roleId={user} appDb={appDb} onLogout={() => setUser(null)} />
  );

  return (
    <EngView roleId={user} appDb={appDb} synced={synced} newJobs={newJobs}
      onLogout={() => setUser(null)} onWrite={fbWrite} />
  );
}
