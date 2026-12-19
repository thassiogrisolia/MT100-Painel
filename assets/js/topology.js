/** Diagrama lógico: conexões descrevem relações, indicadores descrevem ICMP. */
import {$} from './utils.js';
import {privateText, ipsHidden} from './privacy.js';
import {store} from './state.js';
function statusOf(point) {
  if (!(point.address_configured??Boolean(point.ip))) return 'noip';
  if (point.collection_error) return 'unknown';
  return point.online === true ? 'online' : point.online === false ? 'offline' : 'pending';
}

function statusText(point) {
  const status = statusOf(point);
  if (status === 'noip') return 'SEM IP';
  if (status === 'pending') return 'AGUARDANDO';
  if (status === 'unknown') return 'LEITURA INDISPONÍVEL';
  if (status === 'offline') return 'SEM RESPOSTA ICMP';
  return Number.isFinite(point.latency_ms) && point.latency_ms >= 0
    ? `ONLINE · ${point.latency_ms.toLocaleString('pt-BR')} ms` : 'ONLINE';
}

function describe(point) {
  const lines = [point.name, point.locality, store.canViewIPs?(point.ip || 'IP não configurado'):'', statusText(point)];
  if (point.checked_at) lines.push('Verificação: ' + new Date(point.checked_at).toLocaleString('pt-BR'));
  if (point.last_response_at) lines.push('Última resposta válida: ' + new Date(point.last_response_at).toLocaleString('pt-BR'));
  if (statusOf(point) === 'offline') lines.push('Sem resposta a partir deste monitor; não comprova que o equipamento esteja desligado.');
  return privateText(lines.join('\n'));
}

export function createTopologyView(){
 let last;
 function render(data){
 last=data;
 const panel=$('site-list'), points=new Map(data.points.filter(p=>p.visible!==false).map(p=>[p.id,p]));
 panel.replaceChildren();
 for(const site of data.sites){
 const group=document.createElement('section'),heading=document.createElement('strong');
 heading.textContent=privateText([site.name,site.locality].filter(Boolean).join(' · ')); group.append(heading);
 for(const id of site.points){
 const p=points.get(id); if(!p)continue;
 const row=document.createElement('div'),dot=document.createElement('i'),label=document.createElement('span'),state=document.createElement('small');
 dot.className='dot '+statusOf(p); label.textContent=privateText([p.label||p.name,store.canViewIPs&&!ipsHidden()?p.ip:null].filter(Boolean).join(' · '));
 state.textContent=statusText(p);row.title=describe(p);row.append(dot,label,state);group.append(row);
 }
 if(group.children.length>1)panel.append(group);
 }
 const active=[...points.values()].filter(p=>statusOf(p)!=='noip');
 $('topology-summary').textContent=active.filter(p=>statusOf(p)==='online').length+' / '+active.length+' com resposta ICMP';
 $('topology-alert').textContent=data.ping_available?'':'Ping indisponível';
 $('routes').textContent=privateText((data.links||[]).map(l=>l.label).filter(Boolean).join(' • '));
 }
 function unavailable(){last=null;$('site-list').replaceChildren();$('routes').textContent='';$('topology-summary').textContent='Sem leitura';$('topology-alert').textContent='Topologia indisponível'}
 return {render,unavailable,refreshPrivacy(){if(last)render(last)}};
}