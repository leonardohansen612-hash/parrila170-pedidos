import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { initializeApp } from 'firebase/app'
import {
  addDoc,
  collection,
  doc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore'
import {
  Bell,
  CheckCircle2,
  Clock3,
  Fullscreen,
  Loader2,
  Plus,
  RotateCcw,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react'
import './styles.css'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const hasFirebase = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
)

let db = null
if (hasFirebase) {
  const app = initializeApp(firebaseConfig)
  db = getFirestore(app)
}

const fmt = (n) => String(n).padStart(3, '0')
const timeFmt = (iso) => iso ? new Date(iso).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}) : '—'
const isToday = (iso) => {
  if (!iso) return false
  const d = new Date(iso)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
}

function Logo({compact=false}) {
  return <img className={compact ? 'logo compact' : 'logo'} src="/logo-parrilla170.png" alt="Parrilla 170" />
}

function useOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [connected, setConnected] = useState(false)
  const ordersRef = useRef([])

  useEffect(() => {
    ordersRef.current = orders
  }, [orders])

  useEffect(() => {
    if (!db) {
      const loadDemo = () => {
        const demo = JSON.parse(localStorage.getItem('p170-demo-orders') || '[]')
        setOrders(demo)
        setLoading(false)
      }
      loadDemo()
      const onStorage = (e) => {
        if (e.key === 'p170-demo-orders') loadDemo()
      }
      window.addEventListener('storage', onStorage)
      return () => window.removeEventListener('storage', onStorage)
    }

    const q = query(collection(db, 'orders'), orderBy('created_at', 'desc'), limit(150))
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setOrders(snapshot.docs.map(d => ({id:d.id, ...d.data()})))
        setConnected(true)
        setLoading(false)
      },
      (error) => {
        console.error('Firebase listener error:', error)
        setConnected(false)
        setLoading(false)
      }
    )

    return unsubscribe
  }, [])

  const persistDemo = (next) => {
    localStorage.setItem('p170-demo-orders', JSON.stringify(next))
    setOrders(next)
  }

  const createOrder = async (orderNumber) => {
    const now = new Date().toISOString()
    const item = {
      order_number: Number(orderNumber),
      status: 'waiting',
      call_token: 0,
      created_at: now,
      called_at: null,
      delivered_at: null,
    }

    if (db) {
      const ref = await addDoc(collection(db, 'orders'), item)
      return {id:ref.id, ...item}
    }

    const demoItem = {id:String(Date.now()), ...item}
    persistDemo([demoItem, ...ordersRef.current])
    return demoItem
  }

  const patchOrder = async (id, patch) => {
    if (db) {
      await updateDoc(doc(db, 'orders', id), patch)
      return
    }
    persistDemo(ordersRef.current.map(o => o.id === id ? {...o, ...patch} : o))
  }

  return {orders, loading, connected, createOrder, patchOrder}
}

function Admin() {
  const {orders, loading, connected, createOrder, patchOrder} = useOrders()
  const [num, setNum] = useState('')
  const [busy, setBusy] = useState(null)
  const today = useMemo(() => orders.filter(o => isToday(o.created_at)), [orders])
  const waiting = today.filter(o => o.status === 'waiting')
  const called = today.filter(o => o.status === 'called')
  const delivered = today.filter(o => o.status === 'delivered')

  const add = async (e) => {
    e.preventDefault()
    const n = Number(num)
    if (!Number.isInteger(n) || n < 0 || n > 999) return alert('Digite um número entre 000 e 999.')
    if (today.some(o => o.order_number === n && o.status !== 'delivered')) return alert('Esse número já está ativo hoje.')
    setBusy('new')
    try {
      await createOrder(n)
      setNum('')
    } catch (err) {
      console.error(err)
      alert('Não foi possível adicionar o pedido. Confira a configuração do Firebase.')
    } finally {
      setBusy(null)
    }
  }

  const call = async (o) => {
    setBusy(o.id)
    try {
      await patchOrder(o.id, {
        status: 'called',
        called_at: new Date().toISOString(),
        call_token: Date.now(),
      })
    } catch (err) {
      console.error(err)
      alert('Não foi possível chamar o pedido. Confira a conexão com o Firebase.')
    } finally {
      setBusy(null)
    }
  }

  const deliver = async (o) => {
    setBusy(o.id)
    try {
      await patchOrder(o.id, {
        status: 'delivered',
        delivered_at: new Date().toISOString(),
      })
    } catch (err) {
      console.error(err)
      alert('Não foi possível finalizar o pedido. Confira a conexão com o Firebase.')
    } finally {
      setBusy(null)
    }
  }

  return <div className="admin-page">
    <header className="admin-head">
      <div className="brand-row"><Logo compact/><div><h1>Painel de Chamadas</h1><p>Parrilla 170 • Retirada de pedidos</p></div></div>
      <div className={`connection ${connected ? 'on':'off'}`}>
        {connected ? <Wifi size={16}/> : <WifiOff size={16}/>} {connected ? 'Firebase conectado' : hasFirebase ? 'Conectando ao Firebase…' : 'Modo demonstração'}
      </div>
    </header>

    {!hasFirebase && <div className="demo-banner"><strong>Modo demonstração.</strong> Para sincronizar notebook e TV, configure o Firebase e as variáveis na Vercel.</div>}

    <section className="stats">
      <Stat label="Aguardando" value={waiting.length} icon={<Clock3/>}/>
      <Stat label="Chamados" value={called.length} icon={<Bell/>}/>
      <Stat label="Entregues hoje" value={delivered.length} icon={<CheckCircle2/>}/>
    </section>

    <section className="new-order card">
      <div><h2>Novo pedido</h2><p>Digite o número que saiu no pedido/comprovante.</p></div>
      <form onSubmit={add}>
        <input inputMode="numeric" pattern="[0-9]*" maxLength="3" value={num} onChange={e=>setNum(e.target.value.replace(/\D/g,''))} placeholder="037" autoFocus/>
        <button className="btn primary" disabled={busy==='new'}>{busy==='new'?<Loader2 className="spin"/>:<Plus/>} Adicionar</button>
      </form>
    </section>

    <section className="card orders-card">
      <div className="section-title"><div><h2>Pedidos de hoje</h2><p>Chame quando o pedido estiver pronto.</p></div><span>{today.length} pedidos</span></div>
      {loading ? <div className="empty"><Loader2 className="spin"/> Carregando…</div> : today.length===0 ? <div className="empty">Nenhum pedido cadastrado hoje.</div> :
      <div className="orders-list">{today.map(o => <div className={`order-row status-${o.status}`} key={o.id}>
        <div className="order-num">{fmt(o.order_number)}</div>
        <div className="order-meta"><strong>{o.status==='waiting'?'Aguardando':o.status==='called'?'Chamado':'Entregue'}</strong><span>{o.status==='delivered' ? `Entregue ${timeFmt(o.delivered_at)}` : o.called_at ? `Chamado ${timeFmt(o.called_at)}` : `Criado ${timeFmt(o.created_at)}`}</span></div>
        <div className="order-actions">
          {o.status==='waiting' && <button className="btn call" onClick={()=>call(o)} disabled={busy===o.id}><Bell/> Chamar</button>}
          {o.status==='called' && <><button className="btn recall" onClick={()=>call(o)} disabled={busy===o.id}><RotateCcw/> Chamar novamente</button><button className="btn deliver" onClick={()=>deliver(o)} disabled={busy===o.id}><CheckCircle2/> Entregue</button></>}
          {o.status==='delivered' && <span className="done"><CheckCircle2/> Finalizado</span>}
        </div>
      </div>)}</div>}
    </section>
  </div>
}

function Stat({label,value,icon}) {
  return <div className="stat"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>
}

function TV() {
  const {orders, loading, connected} = useOrders()
  const [soundOn, setSoundOn] = useState(false)
  const [flash, setFlash] = useState(false)
  const prevToken = useRef(null)
  const audioCtxRef = useRef(null)

  const today = useMemo(() => orders.filter(o => isToday(o.created_at)), [orders])
  const called = useMemo(() => today.filter(o => o.status === 'called').sort((a,b) => new Date(b.called_at) - new Date(a.called_at)), [today])
  const delivered = useMemo(() => today.filter(o => o.status === 'delivered').sort((a,b) => new Date(b.delivered_at) - new Date(a.delivered_at)), [today])
  const current = called[0]

  const ensureAudio = async () => {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!audioCtxRef.current) audioCtxRef.current = new Ctx()
    if (audioCtxRef.current.state === 'suspended') await audioCtxRef.current.resume()
    return audioCtxRef.current
  }

  const ding = async () => {
    if (!soundOn) return
    const ctx = await ensureAudio()
    const now = ctx.currentTime
    ;[659.25, 783.99, 987.77].forEach((freq,i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now + i*0.14)
      gain.gain.exponentialRampToValueAtTime(0.24, now + i*0.14 + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i*0.14 + 0.5)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i*0.14)
      osc.stop(now + i*0.14 + 0.55)
    })
  }

  const activateSound = async () => {
    setSoundOn(true)
    const ctx = await ensureAudio()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.27)
  }

  useEffect(() => {
    if (!current) return
    const token = `${current.id}-${current.call_token}-${current.called_at}`
    if (prevToken.current !== null && prevToken.current !== token) {
      ding()
      setFlash(true)
      const t = setTimeout(() => setFlash(false), 1200)
      prevToken.current = token
      return () => clearTimeout(t)
    }
    prevToken.current = token
  }, [current?.id, current?.call_token, current?.called_at, soundOn])

  const fullscreen = async () => {
    try { await document.documentElement.requestFullscreen() } catch {}
  }

  return <div className={`tv-page ${flash?'flash':''}`}>
    <div className="tv-top"><Logo compact/><div className="tv-status">{connected?<><span className="dot"></span> AO VIVO</>:<><span className="dot offdot"></span> {hasFirebase?'CONECTANDO':'DEMO'}</>}</div></div>
    <main className="tv-main">
      <div className="eyebrow">PEDIDO PRONTO</div>
      <div className="hero-number">{current ? fmt(current.order_number) : '---'}</div>
      <div className="pickup">{current ? 'RETIRE NO BALCÃO' : loading ? 'CARREGANDO...' : 'AGUARDANDO PRÓXIMO PEDIDO'}</div>
      <div className="tv-columns">
        <div className="tv-panel"><h2>ÚLTIMOS CHAMADOS</h2><div className="number-grid">{called.slice(0,5).map(o=><div className="mini called-mini" key={o.id}><strong>{fmt(o.order_number)}</strong><span>{timeFmt(o.called_at)}</span></div>)}{called.length===0&&<div className="muted">—</div>}</div></div>
        <div className="tv-panel"><h2>JÁ ENTREGUES</h2><div className="number-grid">{delivered.slice(0,5).map(o=><div className="mini delivered-mini" key={o.id}><strong>{fmt(o.order_number)}</strong><span>{timeFmt(o.delivered_at)}</span></div>)}{delivered.length===0&&<div className="muted">—</div>}</div></div>
      </div>
    </main>
    <div className="tv-controls">
      <button onClick={activateSound} className={soundOn?'active':''}><Volume2/> {soundOn?'Som ativado':'Ativar som'}</button>
      <button onClick={fullscreen}><Fullscreen/> Tela cheia</button>
    </div>
    {!soundOn && <button className="sound-overlay" onClick={activateSound}><Volume2 size={42}/><strong>ATIVAR SOM DA TV</strong><span>Clique uma vez antes de iniciar o atendimento</span></button>}
  </div>
}

function Home() {
  return <div className="home"><Logo/><h1>Sistema de chamada de pedidos</h1><p>Escolha a tela que deseja abrir.</p><div className="home-actions"><a href="/admin">Abrir Admin</a><a href="/tv">Abrir TV</a></div><small>Versão 1.2 • Firebase</small></div>
}

const path = window.location.pathname.replace(/\/$/,'')
createRoot(document.getElementById('root')).render(path === '/admin' ? <Admin/> : path === '/tv' ? <TV/> : <Home/>)
