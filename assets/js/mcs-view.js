/** Apresentação MCS: somente o modelo normalizado e já autorizado pelo backend. */
import {safe} from './utils.js';
import {store} from './state.js';
const stateNames={ok:'OK confirmado',alarm_reported:'Barreira obstruída',communication_alarm_reported:'Falha de comunicação',obstructed:'Obstrução reportada',communication_lost:'Perda de comunicação confirmada',unknown:'Estado não confirmado'};
const isReported=value=>['alarm_reported','communication_alarm_reported'].includes(value.state);
const alarmName=condition=>condition==='communication_lost'?'falha de comunicação reportada':'obstrução reportada';
const tagNames={current:'OK',outdated:'Desat.',invalid:'Data/versão inválida',unavailable:'Sem leitura'};
const fmt=value=>{const date=new Date(value);return value&&Number.isFinite(date.getTime())?date.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'Sem leitura';};
export function laneMcs(plaza,lane,data=store.mcs){
 return data?.plazas?.find(p=>p.plaza_id===plaza)?.lanes.find(l=>l.lane_id===lane)||null;
}
function defaults(type){return Object.fromEntries((type==='AU'?['boe','bos']:type==='MI'?['bos']:[]).map(k=>[k,{state:'unknown'}]));}
function barrierDescription(value){
 if(value.reading_stale)return 'Leitura antiga — última consulta: '+fmt(value.collected_at)+'.';
 if(value.state==='unknown')return ['no_reading','no_update'].includes(value.reason)?'Sem consulta válida e atual para esta via':stateNames.unknown;
 if(value.assumed)return 'Funcionamento presumido: nenhum alarme identificado para esta barreira na última consulta válida. Não é confirmação elétrica.'+(value.collected_at?' Consulta: '+fmt(value.collected_at):'');
 if(isReported(value))return (value.alarms?.length?value.alarms:[{code:value.observed_code,condition:value.state==='communication_alarm_reported'?'communication_lost':'obstructed',reported_at:value.observed_at}]).map(alarm=>'Alarme '+alarm.code+' — '+alarmName(alarm.condition)+(alarm.reported_at?' em '+fmt(alarm.reported_at):'; horário indisponível')).join('. ')+'. Estado atual não confirmado.';
 return stateNames[value.state]||stateNames.unknown;
}
export function barrierBars(data,type){
 const values=data?.barriers||defaults(type);
 return Object.entries(values).map(([key,value])=>`<span class="mcs-bar mcs-${safe(key)} mcs-${safe(value.state)}" title="${value.simulated?'SIMULAÇÃO — ':''}${key.toUpperCase()}: ${safe(barrierDescription(value))}"><i></i><small>${key.toUpperCase()}</small></span>`).join('');
}
export function laneMcsHtml(data,type){
 const values=data?.barriers||defaults(type),tag=data?.taglist||{status:'unavailable'},simulated=tag.simulated;
 const barrier=Object.entries(values).map(([key,value])=>`<span class="mcs-condition mcs-${safe(value.state)}" title="${safe(barrierDescription(value))}"><i>${value.state==='ok'?'✓':value.state==='unknown'?'?':['obstructed','alarm_reported'].includes(value.state)?'!':'×'}</i>${key.toUpperCase()} (${key==='boe'?'Entrada':'Saída'})</span>${isReported(value)?`<small class="mcs-alarm-meta" title="${safe(barrierDescription(value))}"><b>${safe(stateNames[value.state])}</b>Alarme ${safe(value.observed_code)} · ${value.observed_at?fmt(value.observed_at):'Sem horário'}</small>`:''}`).join('')||'<span class="mcs-manual">Sem BO<br>(manual)</span>';
 const historical=tag.reading_stale?'Leitura antiga — coletas pausadas ou aguardando nova consulta':tag.source_time_pending?'Fuso/data de ativação MCS pendente de confirmação':tag.historical?'Último confirmado — histórico':tag.status==='current'&&tag.activated_today===false?'Dia anterior — dentro do prazo':tag.status==='outdated'?'Prazo máximo excedido':tagNames[tag.status]||'Sem leitura';
 return `<div class="mcs-lane-info ${simulated?'mcs-simulated':''}"><div class="mcs-lane-barriers"><small>${simulated?'SIMULADO · ':''}BARREIRAS</small>${barrier}</div><div class="mcs-taglist" title="${safe(historical)} — limite ${tag.limit_hours||12}h"><small>${simulated?'SIMULADO · ':''}TAGLIST</small><div><strong>${tag.version?'v'+safe(tag.version):'—'}</strong><span class="mcs-tag-badge mcs-tag-${safe(tag.status)}">${safe(tag.reading_stale?'Antiga':tag.source_time_pending?'Fuso pendente':tagNames[tag.status]||'Sem leitura')}</span></div><time>${fmt(tag.activation_at)}${tag.historical?' · histórico':''}</time>${tag.status==='current'&&tag.activated_today===false?'<small>Dia anterior · dentro do prazo</small>':''}</div></div>`;
}
export function plazaMcsHtml(id,data=store.mcs){
 const plaza=data?.plazas?.find(p=>p.plaza_id===id),s=plaza?.summary;
 if(!s)return '<div class="mcs-plaza-summary mcs-summary-unknown"><b>TAGLIST DA PRAÇA</b><small>Sem leitura</small></div>';
 const status=s.unavailable?'unknown':s.outdated?'outdated':s.versions_divergent?'divergent':'current';
 const title=s.outdated===s.total&&s.total?'TAGLIST DESATUALIZADA':'TAGLIST DA PRAÇA';
 return `<div class="mcs-plaza-summary mcs-summary-${status}"><div class="mcs-summary-mark">${status==='current'?'✓':status==='unknown'?'?':'!'}</div><div><b>${plaza.simulated?'SIMULAÇÃO · ':''}${title}</b><small>Maior versão observada: ${s.highest_observed_version?'v'+safe(s.highest_observed_version):'—'} · Última ativação: ${fmt(s.latest_activation)}</small></div><div class="mcs-summary-counts"><span>${s.updated}/${s.total} vias atualizadas (≤ ${s.limit_hours}h)</span><span>${s.same_version}/${s.total} com a mesma versão${s.outdated?' · '+s.outdated+' desat.':''}${s.unavailable?' · '+s.unavailable+' sem leitura':''}</span></div></div>`;
}
export function unavailableMcs(data){
 if(!data)return null;
 return {...data,plazas:(data.plazas||[]).map(p=>({...p,summary:{...p.summary,updated:0,outdated:0,unavailable:p.summary.total,highest_observed_version:null,latest_activation:null,same_version:0},lanes:p.lanes.map(l=>({...l,barriers:Object.fromEntries(Object.entries(l.barriers).map(([key,v])=>[key,{...v,state:'unknown',reason:'no_update',assumed:false,current_confirmed:false,collected_at:null}])),taglist:{...l.taglist,status:'unavailable',historical:true,stale:true}}))}))};
}
export function mcsLegend(hours=12){return `<div class="mcs-legend"><b>Legenda:</b><span>Barreiras: <i class="mcs-legend-ok">●</i> OK presumido sem alarme / confirmado por estado explícito · <i class="mcs-legend-warning">●</i> Obstrução · <i class="mcs-legend-failure">●</i> Falha de comunicação reportada · <i>●</i> Sem leitura/estado confirmado</span><span>TAGLIST: OK ≤ ${hours}h · Desat. &gt; ${hours}h · Igualdade de versões é avaliada separadamente</span></div>`;}
