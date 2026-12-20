import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut,
  setPersistence,browserLocalPersistence} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,getDocFromServer} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {config} from './config.js';
import {store} from './assets/js/state.js';
import {render,renderInfrastructure} from './assets/js/dashboard.js';
import {initInfrastructure} from './assets/js/infrastructure.js';
import {initPanels} from './assets/js/panels.js';
import {restorePreferences,setTheme,showImages} from './assets/js/preferences.js';
import {hideIPs} from './assets/js/privacy.js';
import {createTopologyView} from './assets/js/topology.js';
import {renderNetwork} from './assets/js/network.js';
import {install} from './assets/js/user-preferences.js';
import {validateLive,snapshotWindow,windowExpired} from './policy.js';
import {initRetigrafico} from './assets/js/retigrafico.js';
import {mapCatalog} from './assets/js/retigrafico-catalog.js';

const $=id=>document.getElementById(id);
// Defesa visual adicional: o CPD também deve publicar sem endereços.
function withoutAddresses(value){
  if(Array.isArray(value))return value.map(withoutAddresses);
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([k])=>k.toLowerCase()!=='ip').map(([k,v])=>[k,withoutAddresses(v)]));
  return typeof value==='string'?value.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g,'[oculto]'):value;
}
if(window.top!==window.self)throw Error('frame');
const app=initializeApp(config), auth=getAuth(app), db=getFirestore(app);
await setPersistence(auth,browserLocalPersistence);
let epoch=0, revision, catalog, timer, pending=false, shown, topology, retigraph;
function lock(message){
  retigraph?.closePiP();
  document.body.classList.remove('open');
  $('message').textContent=message;
  shown=null;
  if(revision){
    document.querySelector('main').replaceChildren();
    document.querySelector('header.topbar').replaceChildren();
    catalog=revision=null;
    location.reload();
  }
}
$('enter').onclick=async()=>{
  try{await signInWithPopup(auth,new GoogleAuthProvider());}
  catch{$('message').textContent='Não foi possível entrar. Confira se o navegador permite a janela de login.';}
};
$('exit').onclick=async()=>{
  epoch++;clearTimeout(timer);retigraph?.closePiP();
  document.body.classList.remove('open');
  await signOut(auth);
};
function freshness(){
  if(!shown)return;
  const now=Date.now();
  if(windowExpired(shown)){lock('Autorização expirada.');return;}
  const age=Math.max(0,now-(shown.valid?shown.scan:shown.sent),now-shown.sent)/60000;
  const delayed=age>shown.minutes+Math.min(5,shown.minutes/3) || shown.disconnected;
  const stale=age>=shown.minutes*2 || !shown.valid;
  retigraph?.refreshStatus(store.devices,stale||shown.disconnected);
  const label=stale?'Dados desatualizados':delayed?'Sincronização atrasada':'Atualizado';
  $('mirror').dataset.state=stale?'old':delayed?'late':'ok';
  $('message').textContent=label+' · '+catalog.user+' · Envio '+new Date(shown.sent).toLocaleString('pt-BR')
    +' · '+(shown.disconnected?'Sem conexão':('Ciclo de '+shown.minutes+' min'))+(catalog.include_ips===true?' · Aguardando publicação sem IPs':'');
  $('updated').textContent=shown.valid?'Coleta há '+Math.floor(age)+' min':'Coleta sem confirmação';
  $('connection-warning').classList.toggle('visible',stale||shown.disconnected);
  $('connection-warning').textContent='Última leitura conhecida. A situação atual dos equipamentos é desconhecida.';
}
function paint(data,live){
  const timing=snapshotWindow(live,shown);
  store.canViewIPs=false;store.canEdit=false;
  if(!topology){
    install(catalog.preferences);
    restorePreferences();
    hideIPs(true);
    initInfrastructure(()=>renderInfrastructure());
    initPanels();
    topology=createTopologyView();
    retigraph=initRetigrafico({notify:message=>{ $('message').textContent=message; }});
    $('light-btn').onclick=()=>setTheme('light');
    $('dark-btn').onclick=()=>setTheme('dark');
    $('show-images').onchange=e=>showImages(e.target.checked);
    $('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  }
  const scan=Date.parse(data.last_scan), sent=live.sent.toMillis();
  const valid=Number.isFinite(scan)&&scan<=sent+60000&&data.ping_available;
  shown={scan,sent,valid,minutes:live.minutes,...timing};
  globalThis.snapshotTime=valid?scan:sent;
  store.devices=catalog.devices.map(d=>({...d,...data.states[d.id]}));
  store.road=catalog.road;store.mcs=data.mcs||null;
  render();
  if(data.topology)topology.render(data.topology);
  else topology.unavailable(Error('Sem leitura do CPD'));
  renderNetwork(data.network);
  try{retigraph?.render(mapCatalog(catalog),store.devices,!valid);}catch(error){retigraph?.unavailable();console.warn('Retigráfico indisponível',error.name);}
  $('date').textContent=new Date(sent).toLocaleDateString('pt-BR');
  $('clock').textContent=new Date(sent).toLocaleTimeString('pt-BR');
  document.body.classList.add('open');
  freshness();
}
async function read(key){
  const snap=await getDocFromServer(doc(db,'external',key));
  if(!snap.exists())throw Error('Sem leitura');
  return snap.data();
}
async function sync(id){
  if(id!==epoch||!auth.currentUser||pending)return;
  clearTimeout(timer);pending=true;
  try{
    const live=await read('live');
    if(id!==epoch)return;
    validateLive(live,auth.currentUser.uid);
    if(revision!==live.revision){
      const fixed=await read('catalog');
      if(id!==epoch)return;
      if(fixed.revision!==live.revision||fixed.uid!==live.uid)throw Error('Nova revisão');
      catalog=withoutAddresses(JSON.parse(fixed.payload));revision=fixed.revision;
    }
    if(id!==epoch||!auth.currentUser)return;
    validateLive(live,auth.currentUser.uid);
    if(shown?.sent!==live.sent.toMillis()){
      try {paint(withoutAddresses(JSON.parse(live.payload)),live);}
      catch {retigraph?.closePiP();document.body.classList.remove('open');shown=null;$('message').textContent='Falha ao montar painel. Recarregue a página.';}
    }
    else {Object.assign(shown,snapshotWindow(live,shown));shown.disconnected=false;freshness();}
  }catch(e){
    if(id!==epoch)return;
    if(['permission-denied','unauthenticated'].includes(e.code)){
      lock('Acesso negado ou publicação expirada.');return;
    }
    if(shown){shown.disconnected=true;freshness();}
    else $('message').textContent='Leitura indisponível. Nova tentativa em um minuto.';
  }finally{
    pending=false;
    if(auth.currentUser)timer=setTimeout(()=>sync(epoch),60000);
  }
}
onAuthStateChanged(auth,user=>{
  const id=++epoch;clearTimeout(timer);
  $('enter').hidden=!!user;$('exit').hidden=!user;
  if(!user)lock('Entre com sua conta Google autorizada.');
  else {$('message').textContent='Verificando autorização…';sync(id);}
});
setInterval(freshness,10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){freshness();sync(epoch);}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
