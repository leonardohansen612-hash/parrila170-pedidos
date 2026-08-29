import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { initializeApp } from 'firebase/app'
import { addDoc, collection, doc, getFirestore, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { ClipboardList, Flame, Smartphone, UserRound, ShoppingCart, Plus, Minus, Send, CheckCircle2, ChefHat, Clock3, UtensilsCrossed, X, Search, RefreshCcw, Printer, Settings, ReceiptText, CalendarDays } from 'lucide-react'
import './styles.css'

const PRODUCTS = [
  { id:'pulled', name:'Pulled Pork', price:34.99, category:'Pratos', station:'cozinha' },
  { id:'tabua', name:'Tábua Texana', price:199, category:'Pratos', station:'cozinha' },
  { id:'linguica', name:'Linguiça defumada', price:29.99, category:'Pratos', station:'cozinha' },
  { id:'brisket', name:'Brisket', price:59, category:'Pratos', station:'cozinha' },
  { id:'sobrecoxa', name:'Sobrecoxa Defumada', price:29.99, category:'Pratos', station:'cozinha' },
  { id:'parmegianna', name:'Parmegianna', price:49, category:'Pratos', station:'cozinha' },
  { id:'feijoada', name:'Feijoada', price:69, category:'Pratos', station:'cozinha' },
  { id:'burguer170', name:'Burguer 170', price:39, category:'Lanches', station:'cozinha' },
  { id:'texchicken', name:'Tex Chicken', price:49, category:'Lanches', station:'cozinha' },
  { id:'texdog', name:'Tex Dog', price:29.99, category:'Lanches', station:'cozinha' },
  { id:'coleslawpork', name:'Coleslaw Pork', price:49, category:'Lanches', station:'cozinha' },
  { id:'combo', name:'Feijão, arroz e farofa', price:14.99, category:'Adicionais', station:'cozinha' },
  { id:'mac', name:'Mac & Cheese • substituição', price:4, category:'Adicionais', station:'cozinha' },
  { id:'farofa', name:'Farofa', price:2, category:'Adicionais', station:'cozinha' },
  { id:'milho', name:'Milho salteado', price:3, category:'Adicionais', station:'cozinha' },
  { id:'picles', name:'Picles', price:3, category:'Adicionais', station:'cozinha' },
  { id:'chimi', name:'Chimichurri', price:2, category:'Adicionais', station:'cozinha' },
  { id:'american', name:'American Cheese', price:4, category:'Adicionais', station:'cozinha' },
  { id:'coleslawlanche', name:'Coleslaw Lanche', price:4, category:'Adicionais', station:'cozinha' },
  { id:'maionese', name:'Maionese Artesanal', price:3, category:'Adicionais', station:'cozinha' },
  { id:'bacon', name:'Bacon', price:5, category:'Adicionais', station:'cozinha' },
  { id:'extra', name:'Hambúrguer Extra', price:14, category:'Adicionais', station:'cozinha' },
]

const money = v => v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const params = new URLSearchParams(location.search)
const initialMode = params.get('mode') || null
const initialTable = params.get('mesa') || ''

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}
const firebaseEnabled = Object.values(firebaseConfig).every(Boolean)
let db = null
if (firebaseEnabled) db = getFirestore(initializeApp(firebaseConfig))

const demoSeed = [
  { id:'demo1', number:101, table:'07', customer:'Mesa 07', source:'garcom', status:'novo', total:88, createdAt:Date.now()-120000, items:[{name:'Brisket',qty:1,price:59},{name:'Linguiça defumada',qty:1,price:29}], notes:'Brisket ao ponto.' },
  { id:'demo2', number:100, table:'03', customer:'Mesa 03', source:'cliente', status:'preparo', total:54, createdAt:Date.now()-420000, items:[{name:'Burguer 170',qty:1,price:39},{name:'Bacon',qty:1,price:5},{name:'Hambúrguer Extra',qty:1,price:10}], notes:'' },
]

function useOrders(){
  const [orders,setOrders] = useState(()=>{
    const saved = localStorage.getItem('p170_orders')
    return saved ? JSON.parse(saved) : demoSeed
  })
  useEffect(()=>{
    if (!firebaseEnabled) {
      localStorage.setItem('p170_orders', JSON.stringify(orders))
      return
    }
    const q = query(collection(db,'orders'),orderBy('createdAt','desc'))
    return onSnapshot(q, snap => setOrders(snap.docs.map(d=>({id:d.id,...d.data()}))))
  },[])
  const createOrder = async payload => {
    if(firebaseEnabled){
      await addDoc(collection(db,'orders'), {...payload, createdAt:serverTimestamp()})
    } else {
      const nextNumber = Math.max(100,...orders.map(o=>Number(o.number)||0))+1
      setOrders(cur=>[{...payload,id:crypto.randomUUID(),number:nextNumber,createdAt:Date.now()},...cur])
    }
  }
  const changeStatus = async (id,status) => {
    if(firebaseEnabled) await updateDoc(doc(db,'orders',id),{status})
    else setOrders(cur=>cur.map(o=>o.id===id?{...o,status}:o))
  }
  return {orders,createOrder,changeStatus}
}

function Header({mode,onHome}){
  const labels={admin:'Notebook / Caixa',garcom:'Garçom',cliente:'Cliente'}
  return <header className="topbar">
    <button className="brand" onClick={onHome}>
      <img src="/logo-parrilla170.jpeg" alt="Parrilla 170"/>
      <div><strong>Parrilla 170</strong><span>Pedidos • V1</span></div>
    </button>
    {mode && <div className="mode-pill">{labels[mode]}</div>}
  </header>
}

function Home({setMode}){
  return <div className="home-wrap">
    <div className="hero-card">
      <img className="hero-logo" src="/logo-parrilla170.jpeg" alt="Parrilla 170" />
      <h1>Sistema de Pedidos</h1>
      <p>Escolha como deseja acessar.</p>
      <div className="role-grid">
        <button onClick={()=>setMode('admin')} className="role-card"><ClipboardList/><strong>Notebook / Caixa</strong><span>Acompanhar pedidos e alterar status.</span></button>
        <button onClick={()=>setMode('garcom')} className="role-card"><Smartphone/><strong>Garçom</strong><span>Abrir mesa e lançar pedidos rapidamente.</span></button>
        <button onClick={()=>setMode('cliente')} className="role-card"><UserRound/><strong>Cliente</strong><span>Pedido direto pelo QR Code da mesa.</span></button>
      </div>
    </div>
    {!firebaseEnabled && <div className="demo-note"><Flame/> Modo demonstração local ativo. Ao configurar o Firebase, os dispositivos passam a sincronizar em tempo real.</div>}
  </div>
}

function Cart({cart,setCart,notes,setNotes,onSend,table,setTable,customer,setCustomer,mode}){
  const total=cart.reduce((s,i)=>s+i.price*i.qty,0)
  const change=(id,d)=>setCart(cur=>cur.map(i=>i.id===id?{...i,qty:i.qty+d}:i).filter(i=>i.qty>0))
  return <aside className="cart-panel">
    <div className="cart-title"><ShoppingCart/><div><strong>Pedido</strong><span>{cart.reduce((s,i)=>s+i.qty,0)} itens</span></div></div>
    <div className="customer-fields">
      <label>Mesa / Comanda<input value={table} onChange={e=>setTable(e.target.value)} placeholder="Ex.: 12"/></label>
      {mode!=='cliente' && <label>Nome / identificação<input value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Opcional"/></label>}
    </div>
    <div className="cart-items">
      {!cart.length && <div className="empty-cart"><UtensilsCrossed/><span>Adicione itens ao pedido</span></div>}
      {cart.map(i=><div className="cart-item" key={i.id}>
        <div className="cart-main"><strong>{i.name}</strong><span>{money(i.price*i.qty)}</span></div>
        <div className="qty"><button onClick={()=>change(i.id,-1)}><Minus/></button><b>{i.qty}</b><button onClick={()=>change(i.id,1)}><Plus/></button></div>
      </div>)}
    </div>
    <label className="notes">Observações<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Ex.: sem cebola, carne ao ponto..."/></label>
    <div className="cart-footer"><div><span>Total</span><strong>{money(total)}</strong></div><button className="send-btn" disabled={!cart.length||!table.trim()} onClick={onSend}><Send/>Enviar pedido</button></div>
  </aside>
}

function Ordering({mode,createOrder}){
  const [cat,setCat]=useState('Pratos')
  const [cart,setCart]=useState([])
  const [table,setTable]=useState(initialTable)
  const [customer,setCustomer]=useState('')
  const [notes,setNotes]=useState('')
  const [sent,setSent]=useState(false)
  const cats=['Pratos','Lanches','Adicionais']
  const add=p=>setCart(cur=>{
    const found=cur.find(i=>i.id===p.id)
    return found?cur.map(i=>i.id===p.id?{...i,qty:i.qty+1}:i):[...cur,{...p,qty:1}]
  })
  const submit=async()=>{
    const total=cart.reduce((s,i)=>s+i.price*i.qty,0)
    await createOrder({table,customer:customer||`Mesa ${table}`,source:mode,status:'novo',total,items:cart.map(({id,name,price,qty,station})=>({id,name,price,qty,station:station||'cozinha'})),notes})
    setSent(true); setCart([]); setNotes(''); if(mode!=='cliente') setTable('')
  }
  if(sent) return <div className="success-screen"><CheckCircle2/><h2>Pedido enviado!</h2><p>{mode==='cliente'?'Seu pedido já foi enviado para a Parrilla 170.':'Pedido registrado com sucesso.'}</p><button onClick={()=>setSent(false)}>Novo pedido</button></div>
  return <div className="ordering-layout">
    <main className="menu-area">
      <div className="menu-head"><div><h2>{mode==='cliente'?'Faça seu pedido':'Novo pedido'}</h2><p>Toque nos produtos para adicionar.</p></div></div>
      <div className="categories">{cats.map(c=><button className={cat===c?'active':''} onClick={()=>setCat(c)} key={c}>{c}</button>)}</div>
      <div className="product-grid">{PRODUCTS.filter(p=>p.category===cat).map(p=><button className="product-card" key={p.id} onClick={()=>add(p)}><div className="product-icon">{p.category==='Adicionais'?<Plus/>:<Flame/>}</div><strong>{p.name}</strong><span>{money(p.price)}</span><small>Adicionar +</small></button>)}</div>
    </main>
    <Cart {...{cart,setCart,notes,setNotes,table,setTable,customer,setCustomer,onSend:submit,mode}} />
  </div>
}


const qz=window.qz
const DEFAULT_PRINT_CONFIG={cozinha:'',bar:'',caixa:'',auto:true}
const loadPrintConfig=()=>{try{return {...DEFAULT_PRINT_CONFIG,...JSON.parse(localStorage.getItem('p170_print_config')||'{}')}}catch{return DEFAULT_PRINT_CONFIG}}
const savePrintConfig=c=>localStorage.setItem('p170_print_config',JSON.stringify(c))
const orderDate=o=>{const d=o?.createdAt?.toDate?o.createdAt.toDate():new Date(o?.createdAt||Date.now());return d}
const sameDay=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate()
const line=(left,right='',width=42)=>{left=String(left);right=String(right);const n=Math.max(1,width-left.length-right.length);return left+' '.repeat(n)+right}
const stationLabel=s=>({cozinha:'COZINHA',bar:'BAR',caixa:'CAIXA'}[s]||s.toUpperCase())
function orderTicket(order,station){
  const items=(order.items||[]).filter(i=>station==='caixa'||(i.station||'cozinha')===station)
  const out=[]
  out.push('PARRILLA 170',stationLabel(station),'==========================================')
  out.push(`PEDIDO #${order.number||'—'}   MESA/COMANDA ${order.table||'—'}`)
  if(order.customer) out.push(`CLIENTE: ${order.customer}`)
  out.push(`HORA: ${stamp(order.createdAt)}`,'------------------------------------------')
  items.forEach(i=>out.push(`${i.qty}x ${i.name}${station==='caixa'?`  ${money(i.qty*i.price)}`:''}`))
  if(order.notes) out.push('------------------------------------------',`OBS: ${order.notes}`)
  if(station==='caixa') out.push('------------------------------------------',line('TOTAL',money(Number(order.total)||0)))
  out.push('==========================================','','')
  return out.join('\n')
}
function closingTicket(orders){
  const now=new Date();const today=orders.filter(o=>sameDay(orderDate(o),now));
  const total=today.reduce((s,o)=>s+(Number(o.total)||0),0);const items={}
  today.forEach(o=>(o.items||[]).forEach(i=>{const k=i.name;items[k]=(items[k]||0)+Number(i.qty||0)}))
  const out=['PARRILLA 170','FECHAMENTO DO DIA',now.toLocaleDateString('pt-BR'),'==========================================',line('Pedidos',today.length),line('Faturamento',money(total)),'------------------------------------------','ITENS VENDIDOS']
  Object.entries(items).sort((a,b)=>b[1]-a[1]).forEach(([n,q])=>out.push(line(n,q)))
  out.push('==========================================',`Impresso: ${now.toLocaleString('pt-BR')}`,'','','')
  return out.join('\n')
}
async function qzConnect(){if(!qz) throw new Error('QZ Tray library não carregada');if(!qz.websocket.isActive()) await qz.websocket.connect();return true}
async function printRaw(printer,text){
  if(!printer) throw new Error('Impressora não configurada')
  await qzConnect(); const cfg=qz.configs.create(printer,{encoding:'UTF-8'}); await qz.print(cfg,[text])
}
function browserPrint(text){
  const w=window.open('','_blank','width=430,height=700'); if(!w)return
  w.document.write(`<pre style="font:14px monospace;white-space:pre-wrap">${text.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</pre><script>window.onload=()=>window.print()<\/script>`);w.document.close()
}
async function smartPrint(printer,text){try{await printRaw(printer,text)}catch(e){browserPrint(text);throw e}}

function PrintSettings({orders,onClose}){
 const [cfg,setCfg]=useState(loadPrintConfig);const [printers,setPrinters]=useState([]);const [msg,setMsg]=useState('')
 const discover=async()=>{try{await qzConnect();setPrinters(await qz.printers.find());setMsg('QZ Tray conectado.')}catch(e){setMsg('QZ Tray não conectado. Você ainda pode usar a impressão do navegador.') }}
 useEffect(()=>{discover()},[])
 const set=(k,v)=>{const n={...cfg,[k]:v};setCfg(n);savePrintConfig(n)}
 const test=async station=>{const txt=`PARRILLA 170\nTESTE ${stationLabel(station)}\n${new Date().toLocaleString('pt-BR')}\n\n`;try{await smartPrint(cfg[station],txt);setMsg(`Teste enviado para ${stationLabel(station)}.`)}catch(e){setMsg(`Abri a impressão do navegador. Para impressão direta, configure o QZ Tray e a impressora.`)}}
 const closeDay=async()=>{const txt=closingTicket(orders);try{await smartPrint(cfg.caixa,txt);setMsg('Fechamento enviado para o caixa.')}catch(e){setMsg('Fechamento aberto para impressão no navegador.')}}
 return <div className="modal"><div className="settings-box"><button className="close" onClick={onClose}><X/></button><h2><Printer/> Impressão</h2><p>Configure as impressoras térmicas por setor. Com QZ Tray instalado, o envio pode ser direto; sem ele, o sistema abre a impressão do navegador.</p>{['cozinha','bar','caixa'].map(st=><div className="printer-row" key={st}><strong>{stationLabel(st)}</strong><select value={cfg[st]} onChange={e=>set(st,e.target.value)}><option value="">Selecionar impressora</option>{printers.map(p=><option key={p} value={p}>{p}</option>)}</select><button onClick={()=>test(st)}>Teste</button></div>)}<label className="auto-check"><input type="checkbox" checked={cfg.auto} onChange={e=>set('auto',e.target.checked)}/> Imprimir automaticamente novos pedidos na cozinha/bar e via no caixa</label><div className="settings-actions"><button onClick={discover}><RefreshCcw/>Detectar impressoras</button><button className="primary" onClick={closeDay}><CalendarDays/>Imprimir fechamento do dia</button></div>{msg&&<div className="print-msg">{msg}</div>}</div></div>
}

const STATUS = {
  novo:{label:'Novos',icon:Clock3},
  preparo:{label:'Em preparo',icon:ChefHat},
  pronto:{label:'Prontos',icon:CheckCircle2},
  entregue:{label:'Entregues',icon:UtensilsCrossed},
}
function stamp(v){
  if(!v) return '--:--'
  const d=v?.toDate?v.toDate():new Date(v)
  return d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
}
function Admin({orders,changeStatus,createOrder,setMode}){
  const [search,setSearch]=useState('');const [quick,setQuick]=useState(false);const [printOpen,setPrintOpen]=useState(false)
  const filtered=useMemo(()=>orders.filter(o=>`${o.number} ${o.table} ${o.customer}`.toLowerCase().includes(search.toLowerCase())),[orders,search])
  const next={novo:'preparo',preparo:'pronto',pronto:'entregue'}
  useEffect(()=>{
    if(!firebaseEnabled)return; const cfg=loadPrintConfig(); if(!cfg.auto)return
    const printed=JSON.parse(localStorage.getItem('p170_printed')||'[]'); const fresh=orders.filter(o=>o.status==='novo'&&o.id&&!printed.includes(o.id)&&orderDate(o).getTime()>Date.now()-120000)
    fresh.forEach(async o=>{for(const st of ['cozinha','bar','caixa']){const has=st==='caixa'||(o.items||[]).some(i=>(i.station||'cozinha')===st);if(has&&cfg[st]){try{await printRaw(cfg[st],orderTicket(o,st))}catch{}}}localStorage.setItem('p170_printed',JSON.stringify([...printed,o.id].slice(-500)))})
  },[orders])
  const manualPrint=async(o,st)=>{const cfg=loadPrintConfig();try{await smartPrint(cfg[st],orderTicket(o,st))}catch{}}
  return <div className="admin-wrap">
    <div className="admin-actions"><div className="search"><Search/><input placeholder="Buscar pedido, mesa ou cliente" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="admin-buttons"><button className="secondary" onClick={()=>setPrintOpen(true)}><Settings/>Impressão / Fechamento</button><button className="primary" onClick={()=>setQuick(true)}><Plus/>Novo pedido</button></div></div>
    {!firebaseEnabled && <div className="demo-strip"><RefreshCcw/> Demonstração local • configure o Firebase para sincronizar notebook, garçom e cliente.</div>}
    <div className="kanban">{Object.entries(STATUS).map(([key,meta])=>{const Icon=meta.icon;const list=filtered.filter(o=>o.status===key);return <section className="column" key={key}><div className="column-head"><div><Icon/><strong>{meta.label}</strong></div><span>{list.length}</span></div><div className="cards">{list.map(o=><article className="order-card" key={o.id}><div className="order-top"><div><b>#{o.number||'—'}</b><span>Mesa {o.table}</span></div><time>{stamp(o.createdAt)}</time></div><div className="source">{o.source==='cliente'?'Pedido do cliente':'Lançado pela equipe'}</div><div className="order-items">{o.items?.map((i,idx)=><div key={idx}><span>{i.qty}× {i.name}</span><b>{money(i.qty*i.price)}</b></div>)}</div>{o.notes&&<div className="order-notes">“{o.notes}”</div>}<div className="order-total"><span>Total</span><strong>{money(Number(o.total)||0)}</strong></div><div className="print-mini"><button onClick={()=>manualPrint(o,'cozinha')}><Printer/>Cozinha</button><button onClick={()=>manualPrint(o,'bar')}><Printer/>Bar</button><button onClick={()=>manualPrint(o,'caixa')}><ReceiptText/>Caixa</button></div>{key!=='entregue'&&<button className="advance" onClick={()=>changeStatus(o.id,next[key])}>{key==='novo'?'Iniciar preparo':key==='preparo'?'Marcar como pronto':'Entregar pedido'} →</button>}</article>)}{!list.length&&<div className="empty-column">Nenhum pedido</div>}</div></section>})}</div>
    {quick&&<div className="modal"><div className="modal-box"><button className="close" onClick={()=>setQuick(false)}><X/></button><Ordering mode="garcom" createOrder={async p=>{await createOrder(p);setQuick(false)}}/></div></div>}
    {printOpen&&<PrintSettings orders={orders} onClose={()=>setPrintOpen(false)}/>} 
  </div>
}

function App(){
  const [mode,setMode]=useState(initialMode)
  const {orders,createOrder,changeStatus}=useOrders()
  return <><Header mode={mode} onHome={()=>{history.pushState({},'',location.pathname);setMode(null)}}/>{!mode?<Home setMode={m=>{setMode(m);history.replaceState({},'',`?mode=${m}${m==='cliente'&&initialTable?`&mesa=${initialTable}`:''}`)}}/>:mode==='admin'?<Admin {...{orders,changeStatus,createOrder,setMode}}/>:<Ordering mode={mode} createOrder={createOrder}/>}</>
}

createRoot(document.getElementById('root')).render(<App/>)
