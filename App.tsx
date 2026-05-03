import { useState, useEffect, useRef } from 'react';
import {
  collection, onSnapshot, addDoc, updateDoc, deleteDoc,
  doc, setDoc, getDoc
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, onAuthStateChanged
} from 'firebase/auth';
import { db, auth } from './firebase';
import { t, Lang } from './i18n';
import type { Space, Member, Task, TaskStatus, TaskPriority, Folder, AppConfig } from './types';

const ADMIN_EMAIL = 'admin.bod@gmail.com';
const SPACE_COLORS = ['#7c3aed','#4f46e5','#0891b2','#059669','#d97706','#dc2626','#db2777','#7c3aed','#1d4ed8','#065f46'];

// ─── Helpers ────────────────────────────────────────────────────────────────
function getInitials(name: string) {
  return name.trim().split(/\s+/).map(w => w[0]).join('').slice(0,2).toUpperCase();
}
function fmtDate(val: string) {
  if (!val) return '';
  try { return new Date(val).toLocaleDateString('ar-EG', { day:'numeric', month:'short', year:'numeric' }); } catch { return val; }
}
function isOverdue(deadline: string) {
  if (!deadline) return false;
  return new Date(deadline) < new Date();
}
function isDueToday(deadline: string) {
  if (!deadline) return false;
  const d = new Date(deadline), now = new Date();
  return d.toDateString() === now.toDateString();
}

// ─── Toast ───────────────────────────────────────────────────────────────────
let toastFn: (msg: string, type?: 'success'|'error'|'info') => void = () => {};
function Toast() {
  const [toasts, setToasts] = useState<{id:number;msg:string;type:string}[]>([]);
  toastFn = (msg, type='success') => {
    const id = Date.now();
    setToasts(p => [...p, {id, msg, type}]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3200);
  };
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}>{t.msg}</div>
      ))}
    </div>
  );
}
function showToast(msg: string, type?: 'success'|'error'|'info') { toastFn(msg, type); }

// ─── Loading ─────────────────────────────────────────────────────────────────
let setLoadingFn: (v: boolean) => void = () => {};
function LoadingOverlay() {
  const [loading, setLoading] = useState(false);
  setLoadingFn = setLoading;
  if (!loading) return null;
  return (
    <div className="loading-overlay">
      <div className="spinner" style={{width:36,height:36,borderWidth:3}}/>
    </div>
  );
}
function showLoading() { setLoadingFn(true); }
function hideLoading() { setLoadingFn(false); }

// ─── Confirm Dialog ───────────────────────────────────────────────────────────
let confirmFn: (msg: string, onOk: () => void) => void = () => {};
function ConfirmDialog({ lang }: { lang: Lang }) {
  const [state, setState] = useState<{open:boolean;msg:string;onOk:()=>void}>({open:false,msg:'',onOk:()=>{}});
  confirmFn = (msg, onOk) => setState({open:true,msg,onOk});
  if (!state.open) return null;
  return (
    <div className="modal-overlay open" onClick={e => { if (e.target === e.currentTarget) setState(s=>({...s,open:false})); }}>
      <div className="confirm-box">
        <div style={{fontSize:32,marginBottom:12}}>⚠️</div>
        <p style={{fontSize:14,fontWeight:600,color:'#111827',marginBottom:20}}>{state.msg}</p>
        <div style={{display:'flex',gap:10,justifyContent:'center'}}>
          <button className="btn btn-ghost" onClick={() => setState(s=>({...s,open:false}))}>{t('cancel',lang)}</button>
          <button className="btn btn-danger" onClick={() => { state.onOk(); setState(s=>({...s,open:false})); }}>{t('yes',lang)}</button>
        </div>
      </div>
    </div>
  );
}

// ─── Auth Page ────────────────────────────────────────────────────────────────
function AuthPage({ lang, setLang, spaces }: { lang: Lang; setLang: (l:Lang)=>void; spaces: Space[] }) {
  const [mode, setMode] = useState<'login'|'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [spaceId, setSpaceId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      setError(err.message || t('error', lang));
    } finally { setLoading(false); }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!name.trim()) return setError(t('enterName', lang));
    if (!spaceId) return setError(t('chooseSpace', lang));
    if (phone && !/^\+\d{8,15}$/.test(phone.replace(/\s/g,''))) return setError(t('phoneFormat', lang));
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await addDoc(collection(db, 'members'), {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        uid: cred.user.uid,
        phone: phone.replace(/\s/g,''),
        spaceId,
        color: SPACE_COLORS[Math.floor(Math.random()*SPACE_COLORS.length)],
        role: '',
        shiftStart: '',
        shiftEnd: '',
        joinedAt: Date.now()
      });
    } catch (err: any) {
      setError(err.message || t('error', lang));
    } finally { setLoading(false); }
  }

  const isRtl = lang === 'ar';

  return (
    <div className="auth-page" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="auth-card">
        {/* Logo */}
        <div style={{textAlign:'center',marginBottom:24}}>
          <div style={{width:52,height:52,borderRadius:12,background:'linear-gradient(135deg,#7c3aed,#4f46e5)',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 10px',fontSize:22}}>🚀</div>
          <div style={{fontSize:18,fontWeight:800,color:'#111827'}}>{t('appName',lang)}</div>
          <div style={{fontSize:12,color:'#6b7280'}}>{t('appTagline',lang)}</div>
        </div>

        {/* Lang toggle */}
        <div style={{display:'flex',justifyContent:'center',marginBottom:20}}>
          <div className="tab-bar" style={{width:'fit-content'}}>
            <button className={`tab-btn${lang==='ar'?' active':''}`} onClick={()=>setLang('ar')}>عربي</button>
            <button className={`tab-btn${lang==='en'?' active':''}`} onClick={()=>setLang('en')}>English</button>
          </div>
        </div>

        {/* Tabs */}
        <div className="tab-bar" style={{marginBottom:24}}>
          <button className={`tab-btn${mode==='login'?' active':''}`} onClick={()=>setMode('login')}>{t('login',lang)}</button>
          <button className={`tab-btn${mode==='signup'?' active':''}`} onClick={()=>setMode('signup')}>{t('signup',lang)}</button>
        </div>

        <form onSubmit={mode==='login'?handleLogin:handleSignup}>
          {mode==='signup' && (
            <>
              <div style={{marginBottom:12}}>
                <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{t('fullName',lang)}</label>
                <input className="inp" value={name} onChange={e=>setName(e.target.value)} placeholder={t('fullName',lang)} required />
              </div>
              <div style={{marginBottom:12}}>
                <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{t('phone',lang)}</label>
                <input className="inp" value={phone} onChange={e=>setPhone(e.target.value)} placeholder={t('phoneHint',lang)} type="tel" dir="ltr" />
              </div>
            </>
          )}
          <div style={{marginBottom:12}}>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{t('email',lang)}</label>
            <input className="inp" value={email} onChange={e=>setEmail(e.target.value)} placeholder={t('email',lang)} type="email" required dir="ltr" />
          </div>
          <div style={{marginBottom:mode==='signup'?12:20}}>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{t('password',lang)}</label>
            <input className="inp" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" type="password" required dir="ltr" />
          </div>

          {mode==='signup' && (
            <div style={{marginBottom:20}}>
              <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{t('chooseSpace',lang)}</label>
              {spaces.length === 0 ? (
                <div style={{padding:'10px',background:'#fef9c3',border:'1px solid #fde047',borderRadius:8,fontSize:12,color:'#713f12'}}>
                  {lang==='ar'?'لا توجد فضاءات متاحة حالياً. تواصل مع المسؤول.':'No spaces available yet. Contact admin.'}
                </div>
              ) : (
                <div style={{display:'flex',flexDirection:'column',gap:6}}>
                  {spaces.map(sp => (
                    <label key={sp.id} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',border:`2px solid ${spaceId===sp.id?sp.color:'#e5e7eb'}`,borderRadius:8,cursor:'pointer',background:spaceId===sp.id?`${sp.color}10`:'#fff',transition:'all .15s'}}>
                      <input type="radio" name="space" value={sp.id} checked={spaceId===sp.id} onChange={()=>setSpaceId(sp.id)} style={{accentColor:sp.color}} />
                      <div style={{width:10,height:10,borderRadius:'50%',background:sp.color,flexShrink:0}}/>
                      <span style={{fontSize:13,fontWeight:600,color:'#111827'}}>{sp.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && <div style={{background:'rgba(220,38,38,.08)',border:'1px solid rgba(220,38,38,.2)',color:'#dc2626',borderRadius:8,padding:'9px 12px',fontSize:12,marginBottom:14}}>{error}</div>}

          <button className="btn btn-primary" type="submit" style={{width:'100%',justifyContent:'center'}} disabled={loading}>
            {loading ? <span className="spinner" style={{width:16,height:16}}/> : (mode==='login'?t('loginBtn',lang):t('signupBtn',lang))}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────
function Sidebar({
  lang, spaces, currentPage, setCurrentPage, currentSpaceId, setCurrentSpaceId,
  isAdmin, open, setOpen, user, members
}: {
  lang: Lang; spaces: Space[]; currentPage: string; setCurrentPage:(p:string)=>void;
  currentSpaceId: string; setCurrentSpaceId:(id:string)=>void; isAdmin: boolean;
  open: boolean; setOpen:(v:boolean)=>void; user: any; members: Member[];
}) {
  const T = (k:string) => t(k, lang);
  const myMember = members.find(m => m.uid === user?.uid || m.email === user?.email);
  const mySpace = spaces.find(s => s.id === (myMember?.spaceId || currentSpaceId));
  const visibleSpaces = isAdmin ? spaces : spaces.filter(s => s.id === myMember?.spaceId);

  function nav(page: string, spaceId?: string) {
    setCurrentPage(page);
    if (spaceId !== undefined) setCurrentSpaceId(spaceId);
    setOpen(false);
  }

  return (
    <>
      <div className="sidebar-overlay" style={{display:open?'block':'none'}} onClick={()=>setOpen(false)}/>
      <div className={`sidebar${open?' open':''}`}>
        {/* Logo */}
        <div style={{padding:'14px 16px',borderBottom:'1px solid rgba(255,255,255,.08)',display:'flex',alignItems:'center',gap:10,flexShrink:0}}>
          <div style={{width:30,height:30,borderRadius:8,background:'linear-gradient(135deg,#7c3aed,#4f46e5)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,fontWeight:800,color:'#fff',flexShrink:0}}>🚀</div>
          <div>
            <div style={{fontSize:13,fontWeight:700,color:'#fff',lineHeight:1.2}}>{T('appName')}</div>
            <div style={{fontSize:10,color:'rgba(255,255,255,.4)',marginTop:1}}>{T('appTagline')}</div>
          </div>
        </div>

        {/* Nav */}
        <div style={{flex:1,overflowY:'auto',padding:'8px',scrollbarWidth:'none'}}>
          {/* Overview */}
          <button className={`nav-item${currentPage==='dashboard'?' active':''}`} onClick={()=>nav('dashboard')}>
            <span>📊</span><span>{T('dashboard')}</span>
          </button>

          {/* Spaces */}
          <div style={{padding:'10px 10px 4px',fontSize:10,fontWeight:700,color:'rgba(255,255,255,.3)',letterSpacing:1,textTransform:'uppercase'}}>{T('spaces')}</div>

          {visibleSpaces.map(sp => (
            <div key={sp.id}>
              <button
                className={`nav-item${currentPage.startsWith('space-')&&currentSpaceId===sp.id?' active':''}`}
                onClick={()=>nav('space-tasks', sp.id)}
                style={{justifyContent:'space-between'}}
              >
                <div style={{display:'flex',alignItems:'center',gap:8,minWidth:0,flex:1}}>
                  <div className="space-dot" style={{background:sp.color}}/>
                  <span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{sp.name}</span>
                </div>
              </button>
              {currentSpaceId===sp.id && currentPage.startsWith('space-') && (
                <div style={{paddingInlineStart:18}}>
                  <button className={`nav-item${currentPage==='space-tasks'?' active':''}`} onClick={()=>nav('space-tasks',sp.id)} style={{fontSize:12}}>
                    <span>✅</span><span>{T('tasks')}</span>
                  </button>
                  <button className={`nav-item${currentPage==='space-members'?' active':''}`} onClick={()=>nav('space-members',sp.id)} style={{fontSize:12}}>
                    <span>👥</span><span>{T('members')}</span>
                  </button>
                  <button className={`nav-item${currentPage==='space-data'?' active':''}`} onClick={()=>nav('space-data',sp.id)} style={{fontSize:12}}>
                    <span>🗂️</span><span>{T('data')}</span>
                  </button>
                </div>
              )}
            </div>
          ))}

          {isAdmin && (
            <button className="nav-item" onClick={()=>nav('manage-spaces')} style={{marginTop:4,borderTop:'1px solid rgba(255,255,255,.08)',paddingTop:10}}>
              <span>⚙️</span><span style={{fontSize:12}}>{T('addSpace')}</span>
            </button>
          )}

          {/* Global Data */}
          <div style={{padding:'10px 10px 4px',fontSize:10,fontWeight:700,color:'rgba(255,255,255,.3)',letterSpacing:1,textTransform:'uppercase',marginTop:8}}>
            {lang==='ar'?'عام':'General'}
          </div>
          <button className={`nav-item${currentPage==='data'?' active':''}`} onClick={()=>nav('data')}>
            <span>🗂️</span><span>{T('data')}</span>
          </button>
          {isAdmin && (
            <button className={`nav-item${currentPage==='settings'?' active':''}`} onClick={()=>nav('settings')}>
              <span>⚙️</span><span>{T('settings')}</span>
            </button>
          )}
        </div>

        {/* Footer */}
        <div style={{padding:'10px 8px',borderTop:'1px solid rgba(255,255,255,.08)',flexShrink:0}}>
          <div style={{display:'flex',alignItems:'center',gap:8,padding:'8px 10px',borderRadius:8,background:'rgba(255,255,255,.05)'}}>
            <div className="avatar" style={{background: mySpace?.color || '#7c3aed',width:28,height:28,fontSize:11}}>
              {getInitials(myMember?.name || user?.email || 'U')}
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12,fontWeight:600,color:'#fff',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                {myMember?.name || user?.email?.split('@')[0]}
              </div>
              <div style={{fontSize:10,color:'rgba(255,255,255,.35)'}}>{mySpace?.name || (isAdmin?(lang==='ar'?'مسؤول':'Admin'):'')}</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Topbar ───────────────────────────────────────────────────────────────────
function Topbar({
  lang, setLang, title, onHamburger, user, isAdmin, onLogout, onNewTask, showNewTask
}: {
  lang: Lang; setLang:(l:Lang)=>void; title: string; onHamburger:()=>void;
  user:any; isAdmin:boolean; onLogout:()=>void; onNewTask?:()=>void; showNewTask?:boolean;
}) {
  const T = (k:string) => t(k,lang);
  const [profileOpen, setProfileOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function click(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setProfileOpen(false); }
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);

  return (
    <div style={{position:'sticky',top:0,zIndex:100,height:52,background:'#fff',borderBottom:'1px solid #e5e7eb',display:'flex',alignItems:'center',padding:'0 16px',gap:10,flexShrink:0}}>
      {/* Hamburger - shown on mobile via CSS */}
      <button className="hamburger-btn btn-icon" onClick={onHamburger}>
        ☰
      </button>

      <div style={{flex:1,fontWeight:700,fontSize:15,color:'#111827',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{title}</div>

      <div style={{display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
        {/* New Task button */}
        {showNewTask && onNewTask && (
          <button className="btn btn-primary btn-sm" onClick={onNewTask}>{T('addTask')}</button>
        )}

        {/* Lang toggle */}
        <button
          style={{padding:'5px 10px',borderRadius:6,border:'1px solid #e5e7eb',background:'#f3f4f6',color:'#374151',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}
          onClick={() => setLang(lang==='ar'?'en':'ar')}
        >
          {lang==='ar'?'EN':'عر'}
        </button>

        {/* Profile */}
        <div ref={ref} style={{position:'relative'}}>
          <div
            style={{width:32,height:32,borderRadius:'50%',background:'#7c3aed',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'#fff',cursor:'pointer',flexShrink:0}}
            onClick={()=>setProfileOpen(p=>!p)}
          >
            {getInitials(user?.email || 'U')}
          </div>
          {profileOpen && (
            <div className="dropdown" style={{position:'absolute',top:'calc(100% + 8px)',[lang==='ar'?'left':'right']:0,minWidth:190}}>
              <div style={{padding:'12px 14px',borderBottom:'1px solid #e5e7eb'}}>
                <div style={{fontSize:12,fontWeight:700,color:'#111827'}}>{user?.email}</div>
                {isAdmin && <div style={{fontSize:10,color:'#7c3aed',marginTop:2,fontWeight:600}}>Admin</div>}
              </div>
              <button className="dropdown-item danger" onClick={()=>{setProfileOpen(false);onLogout();}}>
                🚪 {T('logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Task Modal ───────────────────────────────────────────────────────────────
function TaskModal({
  lang, open, onClose, onSave, editTask, spaceId, members
}: {
  lang: Lang; open: boolean; onClose:()=>void; onSave:(data:any)=>Promise<void>;
  editTask?: Task|null; spaceId: string; members: Member[];
}) {
  const T = (k:string) => t(k,lang);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('med');
  const [deadline, setDeadline] = useState('');
  const [start, setStart] = useState('');
  const [assignees, setAssignees] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [notes, setNotes] = useState('');
  const [hours, setHours] = useState('');
  const [asgnOpen, setAsgnOpen] = useState(false);
  const asgnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editTask) {
      setName(editTask.name||''); setDesc(editTask.desc||'');
      setStatus(editTask.status||'todo'); setPriority(editTask.priority||'med');
      setDeadline(editTask.deadline||''); setStart(editTask.start||'');
      setAssignees(editTask.assignees||[]); setProgress(editTask.progress||0);
      setNotes(editTask.notes||''); setHours(editTask.hours||'');
    } else {
      setName(''); setDesc(''); setStatus('todo'); setPriority('med');
      setDeadline(''); setStart(''); setAssignees([]); setProgress(0);
      setNotes(''); setHours('');
    }
  }, [editTask, open]);

  useEffect(() => {
    function click(e: MouseEvent) { if (asgnRef.current && !asgnRef.current.contains(e.target as Node)) setAsgnOpen(false); }
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);

  if (!open) return null;
  const isRtl = lang==='ar';

  async function handleSave() {
    if (!name.trim()) return showToast(T('enterName'), 'error');
    await onSave({ name:name.trim(), desc, status, priority, deadline, start, assignees, progress, notes, hours, spaceId });
    onClose();
  }

  function toggleAssignee(id: string) {
    setAssignees(p => p.includes(id) ? p.filter(x=>x!==id) : [...p, id]);
  }

  return (
    <div className="modal-overlay open" dir={isRtl?'rtl':'ltr'} onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div className="modal-box" style={{maxWidth:560}}>
        <div style={{padding:'18px 20px',borderBottom:'1px solid #e5e7eb',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <h3 style={{fontWeight:700,fontSize:15,color:'#111827'}}>{editTask?T('taskModalEdit'):T('taskModalNew')}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
          {/* Name */}
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('taskName')} *</label>
            <input className="inp" value={name} onChange={e=>setName(e.target.value)} placeholder={T('taskName')} />
          </div>
          {/* Desc */}
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('taskDesc')}</label>
            <textarea className="inp" value={desc} onChange={e=>setDesc(e.target.value)} placeholder={T('taskDesc')} rows={2}/>
          </div>
          {/* Status + Priority */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('taskStatus')}</label>
              <select className="inp" value={status} onChange={e=>setStatus(e.target.value as TaskStatus)}>
                <option value="todo">{T('todo')}</option>
                <option value="inprogress">{T('inprogress')}</option>
                <option value="review">{T('review')}</option>
                <option value="done">{T('done')}</option>
                <option value="blocked">{T('blocked')}</option>
              </select>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('taskPriority')}</label>
              <select className="inp" value={priority} onChange={e=>setPriority(e.target.value as TaskPriority)}>
                <option value="low">{T('low')}</option>
                <option value="med">{T('med')}</option>
                <option value="high">{T('high')}</option>
                <option value="urgent">{T('urgent')}</option>
              </select>
            </div>
          </div>
          {/* Deadline + Start */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('taskDeadline')}</label>
              <input className="inp" type="datetime-local" value={deadline} onChange={e=>setDeadline(e.target.value)} dir="ltr"/>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('taskStart')}</label>
              <input className="inp" type="date" value={start} onChange={e=>setStart(e.target.value)} dir="ltr"/>
            </div>
          </div>
          {/* Assignees */}
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('taskAssignees')}</label>
            <div ref={asgnRef} style={{position:'relative'}}>
              <div className="asgn-box" onClick={()=>setAsgnOpen(p=>!p)}>
                {assignees.length===0 && <span style={{color:'#9ca3af',fontSize:13}}>{T('selectAssignees')}</span>}
                {assignees.map(id => {
                  const m = members.find(x=>x.id===id);
                  if (!m) return null;
                  return (
                    <div key={id} className="asgn-chip" onClick={e=>e.stopPropagation()}>
                      <div className="avatar" style={{background:m.color,width:18,height:18,fontSize:8}}>{getInitials(m.name)}</div>
                      {m.name}
                      <span className="chip-rm" onClick={()=>toggleAssignee(id)}>×</span>
                    </div>
                  );
                })}
              </div>
              <div className={`asgn-dd${asgnOpen?' open':''}`}>
                {members.length===0
                  ? <div style={{padding:'12px',color:'#9ca3af',fontSize:13,textAlign:'center'}}>{T('noMembers')}</div>
                  : members.map(m => (
                    <div key={m.id} className={`asgn-opt${assignees.includes(m.id)?' selected':''}`} onClick={()=>toggleAssignee(m.id)}>
                      <div className="avatar" style={{background:m.color,width:24,height:24,fontSize:10}}>{getInitials(m.name)}</div>
                      <div>
                        <div style={{fontSize:13,fontWeight:600}}>{m.name}</div>
                        {m.role && <div style={{fontSize:11,color:'#9ca3af'}}>{m.role}</div>}
                      </div>
                      <span className="chk">✓</span>
                    </div>
                  ))
                }
              </div>
            </div>
          </div>
          {/* Progress */}
          <div>
            <label style={{display:'flex',alignItems:'center',justifyContent:'space-between',fontSize:12,fontWeight:600,color:'#374151',marginBottom:6}}>
              <span>{T('taskProgress')}</span><span style={{color:'#7c3aed',fontFamily:'monospace'}}>{progress}%</span>
            </label>
            <input type="range" min={0} max={100} value={progress} onChange={e=>setProgress(+e.target.value)}
              style={{width:'100%',accentColor:'#7c3aed'}}/>
            <div className="prog-bar" style={{marginTop:6}}><div className="prog-fill" style={{width:`${progress}%`}}/></div>
          </div>
          {/* Notes */}
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('taskNotes')}</label>
            <textarea className="inp" value={notes} onChange={e=>setNotes(e.target.value)} placeholder={T('writeNote')} rows={2}/>
          </div>
        </div>
        <div style={{padding:'14px 20px',borderTop:'1px solid #e5e7eb',display:'flex',gap:10,justifyContent:'flex-end'}}>
          <button className="btn btn-ghost" onClick={onClose}>{T('cancel')}</button>
          <button className="btn btn-primary" onClick={handleSave}>{T('save')}</button>
        </div>
      </div>
    </div>
  );
}

// ─── Task View Modal ──────────────────────────────────────────────────────────
function TaskViewModal({ lang, task, members, onClose, onEdit, onDelete, onSendReminder }: {
  lang: Lang; task: Task|null; members: Member[]; onClose:()=>void;
  onEdit:()=>void; onDelete:()=>void; onSendReminder:()=>void;
}) {
  const T = (k:string) => t(k,lang);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const currentTask = task;
  if (!currentTask) return null;
  const isRtl = lang==='ar';
  const assignedMembers = members.filter(m => currentTask.assignees?.includes(m.id));
  const overdueClass = isOverdue(currentTask.deadline) && currentTask.status!=='done' ? 'overdue' : isDueToday(currentTask.deadline)?'deadline-near':'';

  async function saveNote() {
    if (!noteText.trim() || !currentTask) return;
    setSavingNote(true);
    try {
      const taskId = currentTask.id;
      const log = [...(currentTask.activityLog||[]), {text:noteText.trim(),timestamp:Date.now(),source:'manual'}];
      await updateDoc(doc(db,'tasks',taskId), {activityLog:log});
      setNoteText('');
      showToast(T('success'));
    } catch { showToast(T('error'),'error'); }
    finally { setSavingNote(false); }
  }

  return (
    <div className="modal-overlay open" dir={isRtl?'rtl':'ltr'} onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div className="modal-box" style={{maxWidth:620}}>
        <div style={{padding:'18px 20px',borderBottom:'1px solid #e5e7eb',display:'flex',alignItems:'center',justifyContent:'space-between',gap:10}}>
          <h3 style={{fontWeight:700,fontSize:15,color:'#111827',flex:1,minWidth:0}}>{task.name}</h3>
          <div style={{display:'flex',gap:6,flexShrink:0}}>
            <button className="btn btn-notify btn-sm" onClick={onSendReminder}>{T('sendReminder')}</button>
            <button className="btn btn-ghost btn-sm" onClick={onEdit}>{T('edit')}</button>
            <button className="btn btn-danger btn-sm" onClick={onDelete}>{T('delete')}</button>
            <button className="btn-icon" onClick={onClose}>✕</button>
          </div>
        </div>
        <div style={{padding:20,display:'flex',flexDirection:'column',gap:16,maxHeight:'70vh',overflowY:'auto'}}>
          {/* Badges */}
          <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
            <span className={`badge badge-${task.status}`}>{T(task.status)}</span>
            <span className={`badge badge-${task.priority||'med'}`}>{T(task.priority||'med')}</span>
          </div>
          {task.desc && <p style={{fontSize:13,color:'#374151',lineHeight:1.7}}>{task.desc}</p>}

          {/* Info grid */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
            {task.deadline && (
              <div style={{background:'#f9fafb',borderRadius:8,padding:'10px 12px'}}>
                <div style={{fontSize:10,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:.5,marginBottom:3}}>{T('deadline')}</div>
                <div style={{fontSize:13,fontWeight:600}} className={overdueClass}>{fmtDate(task.deadline)}</div>
              </div>
            )}
            {task.start && (
              <div style={{background:'#f9fafb',borderRadius:8,padding:'10px 12px'}}>
                <div style={{fontSize:10,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:.5,marginBottom:3}}>{T('taskStart')}</div>
                <div style={{fontSize:13,fontWeight:600}}>{fmtDate(task.start)}</div>
              </div>
            )}
            {assignedMembers.length > 0 && (
              <div style={{background:'#f9fafb',borderRadius:8,padding:'10px 12px',gridColumn:'1/-1'}}>
                <div style={{fontSize:10,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:.5,marginBottom:6}}>{T('taskAssignees')}</div>
                <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  {assignedMembers.map(m=>(
                    <div key={m.id} style={{display:'flex',alignItems:'center',gap:5,background:'#fff',border:'1px solid #e5e7eb',borderRadius:99,padding:'3px 10px 3px 4px'}}>
                      <div className="avatar" style={{background:m.color,width:20,height:20,fontSize:8}}>{getInitials(m.name)}</div>
                      <span style={{fontSize:12,fontWeight:600}}>{m.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Progress */}
          {task.progress > 0 && (
            <div>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}>
                <span style={{fontSize:11,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:.5}}>{T('taskProgress')}</span>
                <span style={{fontFamily:'monospace',fontSize:12,color:'#7c3aed'}}>{task.progress}%</span>
              </div>
              <div className="prog-bar"><div className="prog-fill" style={{width:`${task.progress}%`}}/></div>
            </div>
          )}

          {/* Notes */}
          {task.notes && (
            <div style={{background:'#fffbeb',border:'1px solid #fde68a',borderRadius:8,padding:'12px'}}>
              <div style={{fontSize:10,fontWeight:700,color:'#92400e',textTransform:'uppercase',letterSpacing:.5,marginBottom:4}}>{T('taskNotes')}</div>
              <p style={{fontSize:13,color:'#374151'}}>{task.notes}</p>
            </div>
          )}

          {/* Activity */}
          <div>
            <div style={{fontSize:11,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:.5,marginBottom:10}}>{T('taskActivity')}</div>
            {(!task.activityLog || task.activityLog.length===0) ? (
              <p style={{fontSize:13,color:'#9ca3af'}}>{T('noActivity')}</p>
            ) : (
              <div>
                {[...task.activityLog].reverse().map((a,i)=>(
                  <div key={i} className="activity-item">
                    <div className="activity-dot"/>
                    <div style={{flex:1}}>
                      <p style={{fontSize:13,color:'#374151'}}>{a.text}</p>
                      <p style={{fontSize:11,color:'#9ca3af',marginTop:2}}>{new Date(a.timestamp).toLocaleString(lang==='ar'?'ar-EG':'en-GB')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div style={{marginTop:12,display:'flex',gap:8}}>
              <textarea className="inp" value={noteText} onChange={e=>setNoteText(e.target.value)}
                placeholder={T('writeNote')} rows={2} style={{flex:1,resize:'none'}}/>
              <button className="btn btn-primary" onClick={saveNote} disabled={savingNote} style={{alignSelf:'flex-end'}}>
                {savingNote?<span className="spinner" style={{width:14,height:14}}/>:T('addNote')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Space Tasks Page ─────────────────────────────────────────────────────────
function SpaceTasksPage({ lang, space, tasks, members, webhookUrl }: {
  lang: Lang; space: Space; tasks: Task[]; members: Member[];
  isAdmin?: boolean; myMemberId?: string; webhookUrl: string;
}) {
  const T = (k:string) => t(k,lang);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task|null>(null);
  const [viewTask, setViewTask] = useState<Task|null>(null);
  const isRtl = lang==='ar';

  const spaceTasks = tasks.filter(tk => tk.spaceId === space.id);
  const filtered = spaceTasks.filter(tk => {
    const matchFilter = filter==='all' || tk.status===filter;
    const matchSearch = !search || tk.name.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  async function handleSave(data: any) {
    showLoading();
    try {
      if (editingTask) {
        await updateDoc(doc(db,'tasks',editingTask.id), data);
        showToast(T('success'));
      } else {
        await addDoc(collection(db,'tasks'), {...data, createdAt:Date.now(), activityLog:[]});
        showToast(T('success'));
      }
    } catch { showToast(T('error'),'error'); }
    finally { hideLoading(); }
    setEditingTask(null);
  }

  function openEdit(task: Task) { setEditingTask(task); setModalOpen(true); setViewTask(null); }

  function askDelete(task: Task) {
    confirmFn(T('confirmDelete'), async () => {
      showLoading();
      try { await deleteDoc(doc(db,'tasks',task.id)); showToast(T('delete')); }
      catch { showToast(T('error'),'error'); }
      finally { hideLoading(); }
    });
  }

  async function sendReminder(task: Task) {
    if (!webhookUrl) return showToast(T('webhookNotSet'),'error');
    const assigned = members.filter(m => task.assignees?.includes(m.id));
    try {
      const res = await fetch(webhookUrl, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          event:'task_reminder',
          taskId: task.id,
          taskName: task.name,
          deadline: task.deadline,
          status: task.status,
          assignees: assigned.map(m=>({name:m.name,phone:m.phone})),
          timestamp: Date.now()
        })
      });
      if (res.ok) showToast(T('reminderSent'));
      else showToast(T('reminderFailed'),'error');
    } catch { showToast(T('reminderFailed'),'error'); }
  }

  const statusCounts = {
    todo: spaceTasks.filter(t=>t.status==='todo').length,
    inprogress: spaceTasks.filter(t=>t.status==='inprogress').length,
    review: spaceTasks.filter(t=>t.status==='review').length,
    done: spaceTasks.filter(t=>t.status==='done').length,
    blocked: spaceTasks.filter(t=>t.status==='blocked').length,
  };

  const statuses: TaskStatus[] = ['todo','inprogress','review','done','blocked'];

  return (
    <div className="fade-in" dir={isRtl?'rtl':'ltr'} style={{padding:20}}>
      {/* Header */}
      <div className="section-header">
        <div>
          <h2 style={{fontSize:18,fontWeight:700,color:'#111827'}}>{space.name}</h2>
          <p style={{fontSize:12,color:'#6b7280',marginTop:2}}>{spaceTasks.length} {T('tasks')}</p>
        </div>
        <button className="btn btn-primary" onClick={()=>{setEditingTask(null);setModalOpen(true);}}>
          {T('addTask')}
        </button>
      </div>

      {/* Quick stats */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(100px,1fr))',gap:10,marginBottom:18}}>
        {statuses.map(s=>(
          <div key={s} style={{background:'#fff',border:'1px solid #e5e7eb',borderRadius:10,padding:'12px',textAlign:'center',cursor:'pointer',transition:'all .15s',borderBottom:`3px solid ${s==='done'?'#059669':s==='inprogress'?'#3b82f6':s==='review'?'#d97706':s==='blocked'?'#dc2626':'#9ca3af'}`}}
            onClick={()=>setFilter(s)}>
            <div style={{fontSize:20,fontWeight:800,color:'#111827'}}>{statusCounts[s]}</div>
            <div style={{fontSize:10,fontWeight:600,color:'#6b7280',marginTop:2}}>{T(s)}</div>
          </div>
        ))}
      </div>

      {/* Filter + Search */}
      <div style={{display:'flex',gap:10,marginBottom:14,flexWrap:'wrap',alignItems:'center'}}>
        <div className="filter-chips" style={{margin:0,flex:1}}>
          {['all','todo','inprogress','review','done','blocked'].map(f=>(
            <button key={f} className={`fchip${filter===f?' active':''}`} onClick={()=>setFilter(f)}>
              {f==='all'?T('all'):T(f)}
            </button>
          ))}
        </div>
        <input
          className="search-input"
          value={search}
          onChange={e=>setSearch(e.target.value)}
          placeholder={T('search')}
          dir={isRtl?'rtl':'ltr'}
          style={{width:200}}
        />
      </div>

      {/* Tasks list */}
      {filtered.length===0 ? (
        <div className="empty-state">
          <div style={{fontSize:48,marginBottom:12}}>📋</div>
          <div style={{fontSize:15,fontWeight:700,color:'#374151',marginBottom:4}}>{T('noTasks')}</div>
          <div style={{fontSize:13,color:'#9ca3af'}}>{T('noTasksSub')}</div>
        </div>
      ) : (
        <div style={{background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,overflow:'hidden'}}>
          {filtered.map(task => {
            const assignedM = members.filter(m => task.assignees?.includes(m.id));
            const overdue = isOverdue(task.deadline) && task.status!=='done';
            return (
              <div key={task.id} className="task-row" onClick={()=>setViewTask(task)}>
                {/* Status dot */}
                <div style={{
                  width:8,height:8,borderRadius:'50%',flexShrink:0,
                  background:task.status==='done'?'#059669':task.status==='inprogress'?'#3b82f6':task.status==='review'?'#d97706':task.status==='blocked'?'#dc2626':'#9ca3af'
                }}/>
                {/* Name */}
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:600,color:'#111827',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{task.name}</div>
                  {task.deadline && (
                    <div style={{fontSize:11,marginTop:1}} className={overdue?'overdue':'deadline-near'}>
                      📅 {fmtDate(task.deadline)}{overdue?` — ${T('overdueBadge')}` :''}
                    </div>
                  )}
                </div>
                {/* Status badge */}
                <span className={`badge badge-${task.status}`} style={{flexShrink:0,display:'none'}} id={`st-${task.id}`}>
                  {T(task.status)}
                </span>
                {/* Assignees */}
                <div style={{display:'flex',gap:-4,flexShrink:0}}>
                  {assignedM.slice(0,3).map(m=>(
                    <div key={m.id} title={m.name} className="avatar" style={{background:m.color,width:24,height:24,fontSize:9,marginInlineStart:-6,border:'2px solid #fff'}}>{getInitials(m.name)}</div>
                  ))}
                  {assignedM.length>3&&<div className="avatar" style={{background:'#e5e7eb',width:24,height:24,fontSize:9,color:'#6b7280',marginInlineStart:-6,border:'2px solid #fff'}}>+{assignedM.length-3}</div>}
                </div>
                {/* Priority */}
                <span className={`badge badge-${task.priority||'med'}`} style={{flexShrink:0}}>{T(task.priority||'med')}</span>
                {/* Progress */}
                {task.progress > 0 && (
                  <div style={{width:60,flexShrink:0}}>
                    <div style={{fontSize:10,color:'#9ca3af',textAlign:'center',marginBottom:2}}>{task.progress}%</div>
                    <div className="prog-bar" style={{height:4}}><div className="prog-fill" style={{width:`${task.progress}%`}}/></div>
                  </div>
                )}
                {/* Actions */}
                <div style={{display:'flex',gap:4,flexShrink:0}} onClick={e=>e.stopPropagation()}>
                  <button className="btn btn-notify" onClick={()=>sendReminder(task)} title={T('sendReminder')}>🔔</button>
                  <button className="btn-icon" onClick={()=>openEdit(task)} title={T('edit')}>✏️</button>
                  <button className="btn-icon" onClick={()=>askDelete(task)} title={T('delete')} style={{color:'#dc2626'}}>🗑️</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskModal
        lang={lang} open={modalOpen} onClose={()=>{setModalOpen(false);setEditingTask(null);}}
        onSave={handleSave} editTask={editingTask} spaceId={space.id} members={members}
      />
      {viewTask && (
        <TaskViewModal
          lang={lang} task={viewTask} members={members}
          onClose={()=>setViewTask(null)}
          onEdit={()=>openEdit(viewTask)}
          onDelete={()=>{askDelete(viewTask);setViewTask(null);}}
          onSendReminder={()=>sendReminder(viewTask)}
        />
      )}
    </div>
  );
}

// ─── Members Page ─────────────────────────────────────────────────────────────
function MemberModal({ lang, open, onClose, onSave, editMember }: {
  lang: Lang; open: boolean; onClose:()=>void; onSave:(data:any)=>Promise<void>; editMember?:Member|null;
}) {
  const T = (k:string) => t(k,lang);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [color, setColor] = useState('#7c3aed');
  const [shiftStart, setShiftStart] = useState('');
  const [shiftEnd, setShiftEnd] = useState('');
  const isRtl = lang==='ar';

  useEffect(() => {
    if (editMember) {
      setName(editMember.name||''); setRole(editMember.role||'');
      setPhone(editMember.phone||''); setColor(editMember.color||'#7c3aed');
      setShiftStart(editMember.shiftStart||''); setShiftEnd(editMember.shiftEnd||'');
    } else {
      setName(''); setRole(''); setPhone(''); setColor('#7c3aed'); setShiftStart(''); setShiftEnd('');
    }
  }, [editMember, open]);

  if (!open) return null;
  async function handleSave() {
    if (!name.trim()) return showToast(T('enterName'),'error');
    const cleanPhone = phone.replace(/\s/g,'');
    if (cleanPhone && !/^\+\d{8,15}$/.test(cleanPhone)) return showToast(T('phoneFormat'),'error');
    await onSave({ name:name.trim(), role:role.trim(), phone:cleanPhone, color, shiftStart, shiftEnd });
    onClose();
  }

  return (
    <div className="modal-overlay open" dir={isRtl?'rtl':'ltr'} onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div className="modal-box" style={{maxWidth:440}}>
        <div style={{padding:'18px 20px',borderBottom:'1px solid #e5e7eb',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <h3 style={{fontWeight:700,fontSize:15}}>{editMember?T('memberModalEdit'):T('memberModalNew')}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div style={{padding:20,display:'flex',flexDirection:'column',gap:12}}>
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('memberName')} *</label>
            <input className="inp" value={name} onChange={e=>setName(e.target.value)} />
          </div>
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('memberRole')}</label>
            <input className="inp" value={role} onChange={e=>setRole(e.target.value)} />
          </div>
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('memberPhone')}</label>
            <input className="inp" value={phone} onChange={e=>setPhone(e.target.value)} placeholder={T('phoneHint')} type="tel" dir="ltr"/>
            <p style={{fontSize:11,color:'#9ca3af',marginTop:3}}>{T('phoneHint')}</p>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('shiftStart')}</label>
              <input className="inp" type="time" value={shiftStart} onChange={e=>setShiftStart(e.target.value)} dir="ltr"/>
            </div>
            <div>
              <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('shiftEnd')}</label>
              <input className="inp" type="time" value={shiftEnd} onChange={e=>setShiftEnd(e.target.value)} dir="ltr"/>
            </div>
          </div>
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:8}}>{T('memberColor')}</label>
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {SPACE_COLORS.map(c=>(
                <div key={c} className={`color-swatch${color===c?' active':''}`} style={{background:c}} onClick={()=>setColor(c)}/>
              ))}
            </div>
          </div>
        </div>
        <div style={{padding:'14px 20px',borderTop:'1px solid #e5e7eb',display:'flex',gap:10,justifyContent:'flex-end'}}>
          <button className="btn btn-ghost" onClick={onClose}>{T('cancel')}</button>
          <button className="btn btn-primary" onClick={handleSave}>{T('save')}</button>
        </div>
      </div>
    </div>
  );
}

function SpaceMembersPage({ lang, space, members, isAdmin }: {
  lang: Lang; space: Space; members: Member[]; isAdmin: boolean;
}) {
  const T = (k:string) => t(k,lang);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member|null>(null);
  const isRtl = lang==='ar';
  const spaceMembers = members.filter(m => m.spaceId === space.id);

  async function handleSave(data: any) {
    showLoading();
    try {
      if (editingMember) {
        await updateDoc(doc(db,'members',editingMember.id), data);
      } else {
        await addDoc(collection(db,'members'), {...data, spaceId:space.id, joinedAt:Date.now()});
      }
      showToast(T('success'));
    } catch { showToast(T('error'),'error'); }
    finally { hideLoading(); setEditingMember(null); }
  }

  function askDelete(m: Member) {
    if (!isAdmin) return showToast(T('adminOnly'),'error');
    confirmFn(T('confirmDelete'), async () => {
      showLoading();
      try { await deleteDoc(doc(db,'members',m.id)); showToast(T('delete')); }
      catch { showToast(T('error'),'error'); }
      finally { hideLoading(); }
    });
  }

  return (
    <div className="fade-in" dir={isRtl?'rtl':'ltr'} style={{padding:20}}>
      <div className="section-header">
        <div>
          <h2 style={{fontSize:18,fontWeight:700,color:'#111827'}}>{T('spaceMembers')} — {space.name}</h2>
          <p style={{fontSize:12,color:'#6b7280',marginTop:2}}>{spaceMembers.length} {T('members')}</p>
        </div>
        {isAdmin && <button className="btn btn-primary" onClick={()=>{setEditingMember(null);setModalOpen(true);}}>{T('addMember')}</button>}
      </div>

      {spaceMembers.length===0 ? (
        <div className="empty-state">
          <div style={{fontSize:48,marginBottom:12}}>👥</div>
          <div style={{fontSize:15,fontWeight:700,color:'#374151',marginBottom:4}}>{T('noMembers')}</div>
          <div style={{fontSize:13,color:'#9ca3af'}}>{T('noMembersSub')}</div>
        </div>
      ) : (
        <div className="members-grid">
          {spaceMembers.map(m=>(
            <div key={m.id} className="member-card">
              <div className="avatar" style={{background:m.color,width:44,height:44,fontSize:16}}>{getInitials(m.name)}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:700,color:'#111827'}}>{m.name}</div>
                {m.role&&<div style={{fontSize:12,color:'#6b7280',marginTop:1}}>{m.role}</div>}
                {m.phone&&<div style={{fontSize:11,color:'#9ca3af',marginTop:1,direction:'ltr',textAlign:isRtl?'right':'left'}}>{m.phone}</div>}
                {(m.shiftStart||m.shiftEnd)&&<div style={{fontSize:11,color:'#9ca3af',marginTop:1,direction:'ltr',textAlign:isRtl?'right':'left'}}>⏰ {m.shiftStart} – {m.shiftEnd}</div>}
              </div>
              {isAdmin && (
                <div style={{display:'flex',flexDirection:'column',gap:4}}>
                  <button className="btn-icon" onClick={()=>{setEditingMember(m);setModalOpen(true);}}>✏️</button>
                  <button className="btn-icon" onClick={()=>askDelete(m)} style={{color:'#dc2626'}}>🗑️</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <MemberModal lang={lang} open={modalOpen} onClose={()=>{setModalOpen(false);setEditingMember(null);}} onSave={handleSave} editMember={editingMember}/>
    </div>
  );
}

// ─── Data / Folders Page ──────────────────────────────────────────────────────
function DataPage({ lang, spaceId, folders }: {
  lang: Lang; spaceId?: string; folders: Folder[]; isAdmin?: boolean;
}) {
  const T = (k:string) => t(k,lang);
  const isRtl = lang==='ar';
  const [currentFolder, setCurrentFolder] = useState<string|null>(null);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState<'folder'|'note'|null>(null);
  const [editingItem, setEditingItem] = useState<Folder|null>(null);
  const [itemName, setItemName] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [viewNote, setViewNote] = useState<Folder|null>(null);
  const [editNote, setEditNote] = useState(false);
  const [breadcrumb, setBreadcrumb] = useState<Folder[]>([]);

  const scopedFolders = folders.filter(f => spaceId ? f.spaceId===spaceId : !f.spaceId || f.spaceId==='');
  const currentItems = scopedFolders.filter(f => f.parentId === (currentFolder||null));
  const searchResults = search ? scopedFolders.filter(f => f.name.toLowerCase().includes(search.toLowerCase())) : null;

  function openFolder(folder: Folder) {
    setCurrentFolder(folder.id);
    setBreadcrumb(p => [...p, folder]);
    setSearch('');
  }
  function goBack() {
    const newBc = [...breadcrumb]; newBc.pop();
    setBreadcrumb(newBc);
    setCurrentFolder(newBc.length>0 ? newBc[newBc.length-1].id : null);
  }
  function goRoot() { setBreadcrumb([]); setCurrentFolder(null); setSearch(''); }

  async function saveItem() {
    if (!itemName.trim()) return showToast(T('enterName'),'error');
    showLoading();
    try {
      const data: any = { name:itemName.trim(), parentId:currentFolder||null, spaceId:spaceId||'', createdAt:Date.now(), type:modalOpen };
      if (modalOpen==='note') data.content = noteContent;
      if (editingItem) {
        await updateDoc(doc(db,'folders',editingItem.id), {name:itemName.trim(),...(modalOpen==='note'?{content:noteContent}:{})});
      } else {
        await addDoc(collection(db,'folders'), data);
      }
      showToast(T('success')); setModalOpen(null); setEditingItem(null); setItemName(''); setNoteContent('');
    } catch { showToast(T('error'),'error'); }
    finally { hideLoading(); }
  }

  async function saveNoteEdit() {
    if (!viewNote) return;
    showLoading();
    try {
      await updateDoc(doc(db,'folders',viewNote.id), {content:noteContent});
      showToast(T('success')); setEditNote(false);
    } catch { showToast(T('error'),'error'); }
    finally { hideLoading(); }
  }

  function askDelete(item: Folder) {
    confirmFn(T('confirmDelete'), async () => {
      showLoading();
      try { await deleteDoc(doc(db,'folders',item.id)); showToast(T('delete')); }
      catch { showToast(T('error'),'error'); }
      finally { hideLoading(); }
    });
  }

  const displayItems = searchResults || currentItems;

  if (viewNote) {
    return (
      <div className="fade-in" dir={isRtl?'rtl':'ltr'} style={{padding:20}}>
        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:16}}>
          <button className="btn btn-ghost btn-sm" onClick={()=>{setViewNote(null);setEditNote(false);}}>← {T('back')}</button>
          <h2 style={{fontSize:16,fontWeight:700,flex:1}}>{viewNote.name}</h2>
          <button className="btn btn-ghost btn-sm" onClick={()=>{setNoteContent(viewNote.content||'');setEditNote(true);}}>✏️ {T('edit')}</button>
          <button className="btn btn-danger btn-sm" onClick={()=>{askDelete(viewNote);setViewNote(null);}}>🗑️</button>
        </div>
        {editNote ? (
          <>
            <textarea className="note-editor" value={noteContent} onChange={e=>setNoteContent(e.target.value)}/>
            <div style={{display:'flex',gap:8,marginTop:10}}>
              <button className="btn btn-ghost" onClick={()=>setEditNote(false)}>{T('cancel')}</button>
              <button className="btn btn-primary" onClick={saveNoteEdit}>{T('save')}</button>
            </div>
          </>
        ) : (
          <div style={{background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,padding:20,minHeight:200,fontSize:14,color:'#374151',whiteSpace:'pre-wrap',lineHeight:1.8}}>
            {viewNote.content || <span style={{color:'#9ca3af'}}>{T('noData')}</span>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="fade-in" dir={isRtl?'rtl':'ltr'} style={{padding:20}}>
      <div className="section-header">
        <div>
          <h2 style={{fontSize:18,fontWeight:700,color:'#111827'}}>{T('data')}</h2>
          {breadcrumb.length>0 && (
            <div style={{display:'flex',alignItems:'center',gap:6,marginTop:4,fontSize:12,color:'#6b7280',flexWrap:'wrap'}}>
              <span style={{cursor:'pointer',color:'#7c3aed'}} onClick={goRoot}>{T('data')}</span>
              {breadcrumb.map((b,i)=>(
                <span key={b.id} style={{display:'flex',alignItems:'center',gap:6}}>
                  <span>/</span>
                  <span style={{cursor:'pointer',color:i===breadcrumb.length-1?'#111827':'#7c3aed'}}
                    onClick={()=>{const nb=breadcrumb.slice(0,i+1);setBreadcrumb(nb);setCurrentFolder(nb[nb.length-1].id);}}>
                    {b.name}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div style={{display:'flex',gap:8}}>
          {breadcrumb.length>0 && <button className="btn btn-ghost btn-sm" onClick={goBack}>← {T('back')}</button>}
          <button className="btn btn-ghost btn-sm" onClick={()=>{setEditingItem(null);setItemName('');setNoteContent('');setModalOpen('folder');}}>📁 {T('newFolder')}</button>
          <button className="btn btn-primary btn-sm" onClick={()=>{setEditingItem(null);setItemName('');setNoteContent('');setModalOpen('note');}}>📝 {T('newNote')}</button>
        </div>
      </div>

      {/* Search */}
      <div style={{marginBottom:16}}>
        <input className="search-input" value={search} onChange={e=>setSearch(e.target.value)}
          placeholder={T('searchPlaceholder')} style={{width:'100%'}} dir={isRtl?'rtl':'ltr'}/>
      </div>

      {/* Items */}
      {displayItems.length===0 ? (
        <div className="empty-state">
          <div style={{fontSize:48,marginBottom:12}}>{search?'🔍':'🗂️'}</div>
          <div style={{fontSize:15,fontWeight:700,color:'#374151',marginBottom:4}}>{T('noData')}</div>
          <div style={{fontSize:13,color:'#9ca3af'}}>{search?'':T('noDataSub')}</div>
        </div>
      ) : (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:10}}>
          {displayItems.map(item=>(
            <div key={item.id} className="folder-item" style={{flexDirection:'column',alignItems:'flex-start',gap:6,padding:'14px'}}
              onDoubleClick={()=>item.type==='folder'?openFolder(item):(setViewNote(item),setNoteContent(item.content||''))}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',width:'100%'}}>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <span style={{fontSize:20}}>{item.type==='folder'?'📁':'📝'}</span>
                  <span style={{fontSize:13,fontWeight:600,color:'#111827'}}>{item.name}</span>
                </div>
                <div style={{display:'flex',gap:4}} onClick={e=>e.stopPropagation()}>
                  <button className="btn-icon" style={{width:24,height:24,fontSize:11}} onClick={()=>{setEditingItem(item);setItemName(item.name);setNoteContent(item.content||'');setModalOpen(item.type as any);}}>✏️</button>
                  <button className="btn-icon" style={{width:24,height:24,fontSize:11,color:'#dc2626'}} onClick={()=>askDelete(item)}>🗑️</button>
                </div>
              </div>
              <div style={{fontSize:11,color:'#9ca3af'}}>
                {item.type==='folder'
                  ? `${scopedFolders.filter(f=>f.parentId===item.id).length} ${lang==='ar'?'عناصر':'items'}`
                  : new Date(item.createdAt).toLocaleDateString(lang==='ar'?'ar-EG':'en-GB')}
              </div>
              {item.type==='folder' && (
                <button className="btn btn-ghost btn-xs" onClick={()=>openFolder(item)} style={{marginTop:2,fontSize:11}}>
                  {lang==='ar'?'فتح ←':'Open →'}
                </button>
              )}
              {item.type==='note' && (
                <button className="btn btn-ghost btn-xs" onClick={()=>{setViewNote(item);setNoteContent(item.content||'');}} style={{marginTop:2,fontSize:11}}>
                  {lang==='ar'?'قراءة':'Read'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="modal-overlay open" dir={isRtl?'rtl':'ltr'} onClick={e=>{ if(e.target===e.currentTarget){setModalOpen(null);setEditingItem(null);} }}>
          <div className="modal-box" style={{maxWidth:440}}>
            <div style={{padding:'18px 20px',borderBottom:'1px solid #e5e7eb',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <h3 style={{fontWeight:700,fontSize:15}}>{editingItem?T('rename'):(modalOpen==='folder'?T('newFolder'):T('newNote'))}</h3>
              <button className="btn-icon" onClick={()=>{setModalOpen(null);setEditingItem(null);}}>✕</button>
            </div>
            <div style={{padding:20,display:'flex',flexDirection:'column',gap:12}}>
              <div>
                <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{modalOpen==='folder'?T('folderName'):T('noteTitle')}</label>
                <input className="inp" value={itemName} onChange={e=>setItemName(e.target.value)} autoFocus/>
              </div>
              {modalOpen==='note' && (
                <div>
                  <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('noteContent')}</label>
                  <textarea className="inp" value={noteContent} onChange={e=>setNoteContent(e.target.value)} rows={5} placeholder={T('writeNote')}/>
                </div>
              )}
            </div>
            <div style={{padding:'14px 20px',borderTop:'1px solid #e5e7eb',display:'flex',gap:10,justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={()=>{setModalOpen(null);setEditingItem(null);}}>{T('cancel')}</button>
              <button className="btn btn-primary" onClick={saveItem}>{T('save')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Manage Spaces Page ───────────────────────────────────────────────────────
function ManageSpacesPage({ lang, spaces }: { lang: Lang; spaces: Space[] }) {
  const T = (k:string) => t(k,lang);
  const isRtl = lang==='ar';
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState<Space|null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#7c3aed');

  async function saveSpace() {
    if (!name.trim()) return showToast(T('enterName'),'error');
    showLoading();
    try {
      if (editingSpace) {
        await updateDoc(doc(db,'spaces',editingSpace.id), {name:name.trim(),color});
      } else {
        await addDoc(collection(db,'spaces'), {name:name.trim(),color,createdAt:Date.now()});
      }
      showToast(T('success')); setModalOpen(false); setEditingSpace(null); setName(''); setColor('#7c3aed');
    } catch { showToast(T('error'),'error'); }
    finally { hideLoading(); }
  }

  function askDelete(sp: Space) {
    confirmFn(T('confirmDelete'), async () => {
      showLoading();
      try { await deleteDoc(doc(db,'spaces',sp.id)); showToast(T('deleteSpace')); }
      catch { showToast(T('error'),'error'); }
      finally { hideLoading(); }
    });
  }

  return (
    <div className="fade-in" dir={isRtl?'rtl':'ltr'} style={{padding:20}}>
      <div className="section-header">
        <h2 style={{fontSize:18,fontWeight:700,color:'#111827'}}>{T('spaces')}</h2>
        <button className="btn btn-primary" onClick={()=>{setEditingSpace(null);setName('');setColor('#7c3aed');setModalOpen(true);}}>{T('addSpace')}</button>
      </div>

      {spaces.length===0 ? (
        <div className="empty-state">
          <div style={{fontSize:48,marginBottom:12}}>🌌</div>
          <div style={{fontSize:15,fontWeight:700,color:'#374151',marginBottom:4}}>{T('noSpaces')}</div>
          <div style={{fontSize:13,color:'#9ca3af'}}>{T('noSpacesSub')}</div>
        </div>
      ) : (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))',gap:12}}>
          {spaces.map(sp=>(
            <div key={sp.id} className="card">
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                <div style={{width:36,height:36,borderRadius:10,background:sp.color,display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,color:'#fff',fontWeight:700}}>
                  {sp.name[0]?.toUpperCase()}
                </div>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,fontWeight:700,color:'#111827'}}>{sp.name}</div>
                  <div style={{fontSize:11,color:'#9ca3af'}}>{new Date(sp.createdAt).toLocaleDateString(lang==='ar'?'ar-EG':'en-GB')}</div>
                </div>
              </div>
              <div style={{display:'flex',gap:6}}>
                <button className="btn btn-ghost btn-sm" style={{flex:1}} onClick={()=>{setEditingSpace(sp);setName(sp.name);setColor(sp.color);setModalOpen(true);}}>✏️ {T('edit')}</button>
                <button className="btn btn-danger btn-sm" onClick={()=>askDelete(sp)}>🗑️</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal-overlay open" dir={isRtl?'rtl':'ltr'} onClick={e=>{ if(e.target===e.currentTarget) setModalOpen(false); }}>
          <div className="modal-box" style={{maxWidth:400}}>
            <div style={{padding:'18px 20px',borderBottom:'1px solid #e5e7eb',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <h3 style={{fontWeight:700,fontSize:15}}>{editingSpace?T('spaceModalEdit'):T('spaceModalNew')}</h3>
              <button className="btn-icon" onClick={()=>setModalOpen(false)}>✕</button>
            </div>
            <div style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
              <div>
                <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('spaceName')}</label>
                <input className="inp" value={name} onChange={e=>setName(e.target.value)} autoFocus/>
              </div>
              <div>
                <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:8}}>{T('spaceColor')}</label>
                <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                  {SPACE_COLORS.map(c=>(
                    <div key={c} className={`color-swatch${color===c?' active':''}`} style={{background:c}} onClick={()=>setColor(c)}/>
                  ))}
                </div>
              </div>
            </div>
            <div style={{padding:'14px 20px',borderTop:'1px solid #e5e7eb',display:'flex',gap:10,justifyContent:'flex-end'}}>
              <button className="btn btn-ghost" onClick={()=>setModalOpen(false)}>{T('cancel')}</button>
              <button className="btn btn-primary" onClick={saveSpace}>{T('save')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Dashboard Page ───────────────────────────────────────────────────────────
function DashboardPage({ lang, tasks, members, spaces, isAdmin, myMemberId, mySpaceId }: {
  lang: Lang; tasks: Task[]; members: Member[]; spaces: Space[];
  isAdmin: boolean; myMemberId: string; mySpaceId: string;
}) {
  const T = (k:string) => t(k,lang);
  const isRtl = lang==='ar';

  const myTasks = isAdmin ? tasks : tasks.filter(t => t.assignees?.includes(myMemberId) || t.spaceId===mySpaceId);
  const totalTasks = myTasks.length;
  const doneTasks = myTasks.filter(t=>t.status==='done').length;
  const inProgressTasks = myTasks.filter(t=>t.status==='inprogress').length;
  const overdueTasks = myTasks.filter(t=>isOverdue(t.deadline)&&t.status!=='done').length;
  const totalMembers = isAdmin ? members.length : members.filter(m=>m.spaceId===mySpaceId).length;

  const recentTasks = [...myTasks].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,5);

  const statCards = [
    {icon:'📋',val:totalTasks,label:T('totalTasks'),color:'#7c3aed'},
    {icon:'✅',val:doneTasks,label:T('completed'),color:'#059669'},
    {icon:'⚡',val:inProgressTasks,label:T('inProgress'),color:'#3b82f6'},
    {icon:'⚠️',val:overdueTasks,label:T('overdue'),color:'#dc2626'},
    {icon:'👥',val:totalMembers,label:T('totalMembers'),color:'#d97706'},
  ];

  return (
    <div className="fade-in" dir={isRtl?'rtl':'ltr'} style={{padding:20}}>
      <div style={{marginBottom:20}}>
        <h2 style={{fontSize:18,fontWeight:700,color:'#111827'}}>{T('welcomeBack')} 👋</h2>
        <p style={{fontSize:13,color:'#6b7280',marginTop:2}}>{T('dashboard')}</p>
      </div>

      {/* Stats */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12,marginBottom:24}}>
        {statCards.map((sc,i)=>(
          <div key={i} className="stat-card" style={{borderBottom:`3px solid ${sc.color}`}}>
            <span className="stat-icon">{sc.icon}</span>
            <div className="stat-val">{sc.val}</div>
            <div className="stat-label">{sc.label}</div>
          </div>
        ))}
      </div>

      {/* Spaces overview */}
      {isAdmin && spaces.length>0 && (
        <div style={{marginBottom:24}}>
          <div style={{fontSize:11,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:1,marginBottom:12}}>{T('spaces')}</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:10}}>
            {spaces.map(sp=>{
              const spTasks = tasks.filter(t=>t.spaceId===sp.id);
              const spDone = spTasks.filter(t=>t.status==='done').length;
              const spMembers = members.filter(m=>m.spaceId===sp.id).length;
              return (
                <div key={sp.id} className="card" style={{borderTop:`3px solid ${sp.color}`}}>
                  <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
                    <div style={{width:8,height:8,borderRadius:'50%',background:sp.color}}/>
                    <span style={{fontSize:13,fontWeight:700,color:'#111827'}}>{sp.name}</span>
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:'#6b7280'}}>
                    <span>📋 {spTasks.length} {T('tasks')}</span>
                    <span>👥 {spMembers}</span>
                  </div>
                  {spTasks.length>0 && (
                    <div style={{marginTop:8}}>
                      <div className="prog-bar"><div className="prog-fill" style={{width:`${Math.round(spDone/spTasks.length*100)}%`}}/></div>
                      <div style={{fontSize:10,color:'#9ca3af',marginTop:3,textAlign:'end'}}>{Math.round(spDone/spTasks.length*100)}%</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent tasks */}
      <div>
        <div style={{fontSize:11,fontWeight:700,color:'#9ca3af',textTransform:'uppercase',letterSpacing:1,marginBottom:12}}>{T('recentTasks')}</div>
        {recentTasks.length===0 ? (
          <div style={{textAlign:'center',padding:'30px',color:'#9ca3af',fontSize:13}}>{T('noTasks')}</div>
        ) : (
          <div style={{background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,overflow:'hidden'}}>
            {recentTasks.map(task=>{
              const assignedM = members.filter(m=>task.assignees?.includes(m.id));
              const overdue = isOverdue(task.deadline)&&task.status!=='done';
              return (
                <div key={task.id} className="task-row">
                  <div style={{width:8,height:8,borderRadius:'50%',flexShrink:0,background:task.status==='done'?'#059669':task.status==='inprogress'?'#3b82f6':task.status==='review'?'#d97706':task.status==='blocked'?'#dc2626':'#9ca3af'}}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:600,color:'#111827',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{task.name}</div>
                    <div style={{fontSize:11,color:'#9ca3af',marginTop:1}}>{spaces.find(s=>s.id===task.spaceId)?.name||''}</div>
                  </div>
                  <span className={`badge badge-${task.status}`}>{T(task.status)}</span>
                  <div style={{display:'flex',gap:-4}}>
                    {assignedM.slice(0,3).map(m=>(
                      <div key={m.id} className="avatar" style={{background:m.color,width:22,height:22,fontSize:8,marginInlineStart:-6,border:'2px solid #fff'}}>{getInitials(m.name)}</div>
                    ))}
                  </div>
                  {task.deadline && <span style={{fontSize:11,color:overdue?'#dc2626':'#9ca3af',flexShrink:0}}>📅 {fmtDate(task.deadline)}</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Settings Page ────────────────────────────────────────────────────────────
function SettingsPage({ lang }: { lang: Lang }) {
  const T = (k:string) => t(k,lang);
  const isRtl = lang==='ar';
  const [webhookUrl, setWebhookUrl] = useState('');
  const [reminderMinutes, setReminderMinutes] = useState(30);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getDoc(doc(db,'config','app')).then(snap => {
      if (snap.exists()) {
        const d = snap.data();
        setWebhookUrl(d.webhookUrl||'');
        setReminderMinutes(d.reminderMinutes||30);
      }
    });
  }, []);

  async function save() {
    if (webhookUrl && !/^https?:\/\//.test(webhookUrl)) return showToast('URL must start with http://','error');
    setLoading(true);
    try {
      await setDoc(doc(db,'config','app'), {webhookUrl,reminderMinutes,updatedAt:Date.now()},{merge:true});
      showToast(T('success'));
    } catch { showToast(T('error'),'error'); }
    finally { setLoading(false); }
  }

  async function testWebhook() {
    if (!webhookUrl) return showToast(T('webhookNotSet'),'error');
    setLoading(true);
    try {
      const res = await fetch(webhookUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'test',timestamp:Date.now()})});
      if (res.ok) showToast('OK '+res.status); else showToast('Error '+res.status,'error');
    } catch { showToast(T('reminderFailed'),'error'); }
    finally { setLoading(false); }
  }

  return (
    <div className="fade-in" dir={isRtl?'rtl':'ltr'} style={{padding:20,maxWidth:560}}>
      <h2 style={{fontSize:18,fontWeight:700,color:'#111827',marginBottom:20}}>{T('settings')}</h2>
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:700,color:'#111827',marginBottom:16}}>n8n Webhook</h3>
        <div style={{display:'flex',flexDirection:'column',gap:14}}>
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('webhookUrl')}</label>
            <input className="inp" value={webhookUrl} onChange={e=>setWebhookUrl(e.target.value)} placeholder="https://your-n8n.com/webhook/..." dir="ltr"/>
          </div>
          <div>
            <label style={{display:'block',fontSize:12,fontWeight:600,color:'#374151',marginBottom:4}}>{T('reminderMinutes')}</label>
            <input className="inp" type="number" value={reminderMinutes} onChange={e=>setReminderMinutes(+e.target.value)} min={1} max={1440} style={{width:120}} dir="ltr"/>
          </div>
          <div style={{display:'flex',gap:10}}>
            <button className="btn btn-ghost" onClick={testWebhook} disabled={loading}>{T('testWebhook')}</button>
            <button className="btn btn-primary" onClick={save} disabled={loading}>
              {loading?<span className="spinner" style={{width:14,height:14}}/>:T('saveSettings')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [lang, setLang] = useState<Lang>('ar');
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [config, setConfig] = useState<AppConfig>({webhookUrl:'',reminderMinutes:30});
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [currentSpaceId, setCurrentSpaceId] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.email === ADMIN_EMAIL;
  const T = (k:string) => t(k,lang);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, u => { setUser(u); setAuthLoading(false); });
    return () => unsub();
  }, []);

  // Firestore listeners (only when logged in)
  useEffect(() => {
    if (!user) return;

    const unsubSpaces = onSnapshot(collection(db,'spaces'), snap => {
      setSpaces(snap.docs.map(d=>({id:d.id,...d.data()} as Space)).sort((a,b)=>a.createdAt-b.createdAt));
    });

    const unsubTasks = onSnapshot(collection(db,'tasks'), snap => {
      setTasks(snap.docs.map(d=>({id:d.id,...d.data()} as Task)));
    });

    const unsubMembers = onSnapshot(collection(db,'members'), snap => {
      setMembers(snap.docs.map(d=>({id:d.id,...d.data()} as Member)));
    });

    const unsubFolders = onSnapshot(collection(db,'folders'), snap => {
      setFolders(snap.docs.map(d=>({id:d.id,...d.data()} as Folder)));
    });

    // Config
    getDoc(doc(db,'config','app')).then(snap => {
      if (snap.exists()) setConfig(snap.data() as AppConfig);
    });

    return () => { unsubSpaces(); unsubTasks(); unsubMembers(); unsubFolders(); };
  }, [user]);

  // Apply lang direction
  useEffect(() => {
    document.documentElement.dir = lang==='ar'?'rtl':'ltr';
    document.documentElement.lang = lang;
    document.body.classList.toggle('lang-en', lang==='en');
  }, [lang]);

  // Set first space if none selected
  useEffect(() => {
    if (spaces.length>0 && !currentSpaceId) {
      const myMember = members.find(m=>m.uid===user?.uid||m.email===user?.email);
      if (!isAdmin && myMember?.spaceId) {
        setCurrentSpaceId(myMember.spaceId);
        setCurrentPage('space-tasks');
      } else if (isAdmin) {
        setCurrentSpaceId(spaces[0].id);
      }
    }
  }, [spaces, members, user, isAdmin]);

  if (authLoading) {
    return (
      <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,#1e1b4b,#4f46e5)'}}>
        <div style={{textAlign:'center',color:'#fff'}}>
          <div className="spinner" style={{width:40,height:40,borderWidth:3,borderTopColor:'#fff',borderColor:'rgba(255,255,255,.3)',margin:'0 auto 12px'}}/>
          <div style={{fontSize:14,opacity:.7}}>{T('loading')}</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Toast/>
        <LoadingOverlay/>
        <AuthPage lang={lang} setLang={setLang} spaces={spaces}/>
      </>
    );
  }

  const myMember = members.find(m=>m.uid===user.uid||m.email===user.email);
  const mySpaceId = myMember?.spaceId || currentSpaceId;
  const myMemberId = myMember?.id || '';

  // Determine title
  const currentSpace = spaces.find(s=>s.id===currentSpaceId);
  let pageTitle = T('dashboard');
  if (currentPage==='dashboard') pageTitle = T('dashboard');
  else if (currentPage==='space-tasks') pageTitle = `${currentSpace?.name||''} — ${T('tasks')}`;
  else if (currentPage==='space-members') pageTitle = `${currentSpace?.name||''} — ${T('members')}`;
  else if (currentPage==='space-data') pageTitle = `${currentSpace?.name||''} — ${T('data')}`;
  else if (currentPage==='data') pageTitle = T('data');
  else if (currentPage==='manage-spaces') pageTitle = T('spaces');
  else if (currentPage==='settings') pageTitle = T('settings');

  // For members page: only show members in same space
  const visibleMembers = (spaceId: string) => isAdmin
    ? members.filter(m=>m.spaceId===spaceId)
    : members.filter(m=>m.spaceId===mySpaceId&&m.spaceId===spaceId);

  async function handleLogout() {
    await signOut(auth);
    setUser(null);
    setCurrentPage('dashboard');
  }

  return (
    <div style={{minHeight:'100vh',background:'#f5f6fa'}}>
      <Toast/>
      <LoadingOverlay/>
      <ConfirmDialog lang={lang}/>

      <Sidebar
        lang={lang} spaces={spaces} currentPage={currentPage} setCurrentPage={setCurrentPage}
        currentSpaceId={currentSpaceId} setCurrentSpaceId={setCurrentSpaceId}
        isAdmin={isAdmin} open={sidebarOpen} setOpen={setSidebarOpen}
        user={user} members={members}
      />

      <div className="main">
        <Topbar
          lang={lang} setLang={setLang} title={pageTitle}
          onHamburger={()=>setSidebarOpen(p=>!p)}
          user={user} isAdmin={isAdmin} onLogout={handleLogout}
          showNewTask={currentPage==='space-tasks'}
          onNewTask={()=>{/* handled in page */}}
        />

        {/* Pages */}
        <div style={{flex:1}}>
          {currentPage==='dashboard' && (
            <DashboardPage
              lang={lang} tasks={tasks} members={members} spaces={spaces}
              isAdmin={isAdmin} myMemberId={myMemberId} mySpaceId={mySpaceId}
            />
          )}

          {currentPage==='space-tasks' && currentSpace && (
            <SpaceTasksPage
              lang={lang} space={currentSpace}
              tasks={tasks}
              members={visibleMembers(currentSpaceId)}
              isAdmin={isAdmin} myMemberId={myMemberId}
              webhookUrl={config.webhookUrl}
            />
          )}

          {currentPage==='space-members' && currentSpace && (
            <SpaceMembersPage
              lang={lang} space={currentSpace}
              members={members.filter(m=>m.spaceId===currentSpaceId)}
              isAdmin={isAdmin}
            />
          )}

          {currentPage==='space-data' && currentSpace && (
            <DataPage lang={lang} spaceId={currentSpaceId} folders={folders} isAdmin={isAdmin}/>
          )}

          {currentPage==='data' && (
            <DataPage lang={lang} spaceId={isAdmin?undefined:mySpaceId} folders={folders} isAdmin={isAdmin}/>
          )}

          {currentPage==='manage-spaces' && isAdmin && (
            <ManageSpacesPage lang={lang} spaces={spaces}/>
          )}

          {currentPage==='settings' && isAdmin && (
            <SettingsPage lang={lang}/>
          )}

          {currentPage==='settings' && !isAdmin && (
            <div className="fade-in" style={{padding:40,textAlign:'center'}}>
              <div style={{fontSize:48,marginBottom:12}}>🔒</div>
              <div style={{fontSize:15,fontWeight:700,color:'#374151'}}>{T('adminOnly')}</div>
              <div style={{fontSize:13,color:'#9ca3af',marginTop:4}}>{T('adminOnlyMsg')}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
