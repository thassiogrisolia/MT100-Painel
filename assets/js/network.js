import {$} from './utils.js';
let netData=null,netLastUpdate=Date.now();

export function humanBytes(n){if(n===null||!Number.isFinite(Number(n)))return '—';let x=Number(n);let u=['B','KB','MB','GB','TB'];let i=0;while(x>=1024&&i<u.length-1){x/=1024;i++}return x.toLocaleString('pt-BR',{maximumFractionDigits:i?2:0})+' '+u[i]}
export function humanRate(bps){if(bps===null||!Number.isFinite(Number(bps)))return '—';let x=Number(bps);let u=['bit/s','Kbit/s','Mbit/s','Gbit/s'];let i=0;while(x>=1000&&i<u.length-1){x/=1000;i++}return x.toLocaleString('pt-BR',{maximumFractionDigits:2})+' '+u[i]}
export function drawNetworkChart(history){let samples=(history||[]).slice(-60);const chart=$('net-chart');if(!samples.length){chart.innerHTML='<path d="M0 45H240" stroke="currentColor" opacity=".2"/>';return}
const max=Math.max(1,...samples.flatMap(d=>[Math.max(0,d.down_bps||0),Math.max(0,d.up_bps||0)]));const toPoints=key=>samples.map((d,i)=>[(i/(Math.max(1,samples.length-1))*240).toFixed(1),(42-((Math.max(0,d[key]||0)/max)*35)).toFixed(1)].join(',')).join(' ');
chart.innerHTML=`<path d="M0 43H240" stroke="currentColor" opacity=".16"/><polyline points="${toPoints('down_bps')}" fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-linejoin="round"/><polyline points="${toPoints('up_bps')}" fill="none" stroke="var(--green)" stroke-width="1.8" stroke-linejoin="round"/>`}
export function networkNotice(title,summary,details){
 $('network-alert').classList.add('visible');
 $('network-alert-title').textContent=title;
 $('network-alert-summary').textContent=' — '+summary;
 $('network-alert-details').textContent=details||'';
}
export function renderNetwork(data){
 if(!data){networkNotice('Aguardando coleta','Servidor ainda não retornou os dados.','Aguarde uma nova amostra (até 5 segundos).');return;}
 netData=data;netLastUpdate=Date.now();
 $('network-iface').textContent=data.available?`Interface: ${data.interface} • servidor do CPD`:
   'Interface sem dados — veja o diagnóstico';
 $('network-iface').title=data.error||data.source||'Tráfego desta interface de rede';
 $('net-down').textContent=data.available?humanRate(data.download_bps):'—';
 $('net-up').textContent=data.available?humanRate(data.upload_bps):'—';
 $('net-total').textContent=data.available?humanBytes(data.total_bytes):'—';
 drawNetworkChart(Array.isArray(data.history)?data.history:[]);
 renderNetworkUptime();
 if(!data.available){
   networkNotice('Banda indisponível','Sem amostra do CPD','');
 }else{
   $('network-alert').classList.remove('visible');
   $('network-alert-details').hidden=true;
   $('network-alert-toggle').textContent='Ver diagnóstico';
 }
}
const netConnected=true;
export function renderNetworkUptime(){if(!netData||!netConnected)return;let s=Math.max(0,Math.floor((netData.session_seconds||0)+0));$('net-uptime').textContent=`${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`}
