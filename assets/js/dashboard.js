import {store} from './state.js';
import {laneMcs,barrierBars,laneMcsHtml,plazaMcsHtml,mcsLegend} from './mcs-view.js';
import {$, safe as escapeHTML, getStatus, getDownText, groupSum, statusLabel} from './utils.js';
import {privateText} from './privacy.js';
const displayIP = (d,options={}) => (options.canViewIPs??store.canViewIPs) ? (d.ip||'Sem IP') : '';
const safe = value => escapeHTML(privateText(value));
import {svg, META,  itemIcon, tinyName} from './icons.js';
import {sortGroupIndex,visibleInfra,infraFiltered,groupCollapsed,infraToolbarHtml,syncInfraTools} from './infrastructure.js';
import {infraGroupKey} from './infra-view.js';
const outageControl=()=>'', SOLAR_GROUP='Dataloggers — Usinas Solares',solarLocateHtml=outageControl,generatorHoursButton=outageControl,generatorRowButton=outageControl,reducerHeadButton=outageControl,reducerBadge=outageControl,cftvButton=outageControl,cameraRatio=outageControl;
export function render(){
const visible=store.devices.filter(d=>d.visible!==false);
const total=groupSum(visible);
$('sum-online').textContent=total.online;$('sum-offline').textContent=total.offline;$('sum-noip').textContent=total.noip;
renderInfrastructure(false);
$('plaza-manager-toolbar').innerHTML=store.road&&store.canEdit?'<button class="btn" type="button" data-road-action="create">+ Nova praça de pedágio</button>':'';
$('plazas').innerHTML=(store.road?.plazas||[]).map(p=>plazaHtml(p,{readOnly:true})).join('');
updateTimes();
document.dispatchEvent(new Event('monitor-rendered'));
}
export function renderInfrastructure(notify=true){
 const items=store.devices.filter(d=>d.area==='Infra'&&d.visible!==false),sum=groupSum(items),container=$('infra');
 if(!container.querySelector('#infra-groups'))container.innerHTML='<div class="panel-title"></div><div class="infra-inner">'+infraToolbarHtml()+'<div class="drag-note"></div><div id="infra-groups"></div></div>';
 container.querySelector('.panel-title').innerHTML=`<div class="left-title">${svg('motorway','large')}<div><h2>INFRAESTRUTURA</h2><small>RODOVIA E APOIO — ${sum.total} DISPOSITIVOS</small></div></div><div class="panel-status"><span><i class="dot online"></i>${sum.online}</span><span><i class="dot offline"></i>${sum.offline}</span><span><i class="dot noip"></i>${sum.noip}</span></div>`;
 const matched=new Set(visibleInfra(items).map(d=>d.id)),groups=[];
 for(const device of items){let group=groups.find(g=>g.name===device.group);if(!group){group={name:device.group,items:[],allItems:[]};groups.push(group);}group.allItems.push(device);if(matched.has(device.id))group.items.push(device);}
 groups.sort((a,b)=>sortGroupIndex(a.name)-sortGroupIndex(b.name));
 $('infra-groups').innerHTML=groups.filter(g=>g.items.length).map(groupHtml).join('')||'<p class="infra-empty">Nenhum dispositivo corresponde aos filtros atuais.</p>';
 syncInfraTools(items);if(notify)document.dispatchEvent(new Event('monitor-rendered'));
}
export function groupHtml(group){
 const metadata=META[group.name]||['info','Equipamentos'],items=group.allItems||group.items,sum=groupSum(items),key=infraGroupKey(group.name),hidden=groupCollapsed(group),filtered=infraFiltered();
 const headingClass=group.name===SOLAR_GROUP?'solar-heading':group.name==='Geradores'?'generator-heading':group.name==='Redutores de Velocidade'?'reducer-heading':group.name==='NVR/DVR'?'cftv-heading':'';
 const headingButton=group.name===SOLAR_GROUP?solarLocateHtml():group.name==='Geradores'?generatorHoursButton():group.name==='Redutores de Velocidade'?reducerHeadButton():group.name==='NVR/DVR'?cftvButton():'';
 const resting=items.filter(d=>getStatus(d)==='resting').length,locating=items.filter(d=>getStatus(d)==='locating').length;
 const summary=[sum.offline?sum.offline+' offline':'',sum.noip?sum.noip+' sem IP':'',sum.unknown?sum.unknown+' sem leitura':'',sum.pending?sum.pending+' aguardando':'',resting?resting+' em repouso':'',locating?locating+' localizando IP':''].filter(Boolean).join(' · ')||'Todos online';
 return `<section class="infra-group ${hidden?'infra-group-collapsed':''}" data-group="${safe(group.name)}" data-group-key="${key}"><div class="group-head"><div class="group-icon">${svg(metadata[0])}</div>${headingClass?'<div class="group-info '+headingClass+'">':''}<button type="button" class="${headingClass?'':'group-info '}infra-group-toggle" data-infra-toggle="${key}" aria-expanded="${!hidden}" aria-controls="infra-items-${key}"><span><strong${group.name==='Redutores de Velocidade'?' title="'+safe(group.name)+'"':''}>${safe(group.name)}</strong><small>${safe(metadata[1])}</small><span class="infra-group-summary ${sum.offline?'has-failures':''} ${resting===items.length&&items.length?'all-resting':''}">${safe(summary)}</span></span><span class="infra-chevron" aria-hidden="true">${hidden?'▸':'▾'}</span></button>${headingClass?headingButton+'</div>':''}<div class="group-actions"><div class="group-count" title="${sum.online} online, ${sum.offline} offline, ${sum.noip} sem IP">${sum.online} / ${sum.total} online${filtered?`<small>${group.items.length} exibido(s)</small>`:''}</div><button class="group-move" data-move="up" data-group-name="${safe(group.name)}" title="Subir grupo" aria-label="Subir ${safe(group.name)}" ${filtered?'disabled':''}>↑</button><button class="group-move" data-move="down" data-group-name="${safe(group.name)}" title="Descer grupo" aria-label="Descer ${safe(group.name)}" ${filtered?'disabled':''}>↓</button><span class="drag-handle" draggable="${!filtered}" data-drag="${safe(group.name)}" title="Arraste para reorganizar" aria-label="Arraste ${safe(group.name)}">⠿</span></div></div><div class="infra-items" id="infra-items-${key}" ${hidden?'hidden':''}>${infraItems(group)}</div></section>`;
}
function infraItems(group){
  if(group.name!=='Impressoras')return group.items.map(infraDeviceHtml).join('');
  const sites=[...new Set([...group.items.map(d=>d.site||'Outras')])];
  return sites.map(site=>{const items=group.items.filter(d=>(d.site||'Outras')===site);return items.length?`<section class="infra-site" data-site="${safe(site)}"><h3 class="infra-site-title">${safe(site)}</h3>${items.map(infraDeviceHtml).join('')}</section>`:'';}).join('');
}
function infraDeviceHtml(d){let st=getStatus(d);return `<div class="infra-device ${st}" data-device="${safe(d.id)}" title="${safe(d.name+' • '+(d.note||'')+' • '+(displayIP(d)))}"><span class="infra-name ${d.group==='Geradores'?'generator-hours-name':d.group==='Redutores de Velocidade'?'reducer-name':''}">${d.group==='Geradores'?'<span>'+safe(d.name)+'</span>'+generatorRowButton(d.id,d.name):d.group==='Redutores de Velocidade'?'<span>'+safe(d.name)+'</span>'+reducerBadge(d.id):safe(d.name)}</span><span class="infra-extra">${d.group==='NVR/DVR'?cameraRatio(d.id):safe(d.note||'')}</span><span class="infra-extra ip">${safe(displayIP(d))}</span><i class="dot ${st}"></i>${st==='offline'?`<span class="offline-timer">Offline há <span class="live-timer" data-since="${safe(d.down_since)}">--:--:--</span> • ${safe(d.ip)}</span>`:''}${st==='unknown'?'<span class="collection-warning">Leitura indisponível</span>':''}${d.solar_state?`<span class="solar-state ${st}">${st==='resting'?svg('moon','solar-moon'):''}${safe(statusLabel(d))}</span>`:''}${outageControl(d)}</div>`}
export function laneDevice(d,options={}){const st=getStatus(d);return `<div class="dev-row ${st}" data-device="${safe(d.id)}" title="${safe(d.name)} — ${safe(displayIP(d,options))} — ${st==='online'?'Online':st==='offline'?'Offline':st==='unknown'?'Leitura indisponível':st==='pending'?'Aguardando':'Sem IP'}${d.note?' • '+safe(d.note):''}"><span class="dev-icon">${svg(itemIcon(d))}</span><span class="dev-name">${safe(tinyName(d.name))}</span><span class="dev-ip">${safe(displayIP(d,options))}</span><i class="dot ${st}"></i>${st==='offline'?`<span class="offline-timer">Offline há <span class="live-timer" data-since="${safe(d.down_since)}">--:--:--</span></span>`:''}${st==='unknown'?'<span class="collection-warning">Leitura indisponível</span>':''}${options.readOnly?'':outageControl(d)}</div>`}
export function updateTimes(){document.querySelectorAll('.live-timer').forEach(e=>e.textContent=getDownText(e.dataset.since));const d=new Date(globalThis.snapshotTime);$('clock').textContent=d.toLocaleTimeString('pt-BR',{hour12:false});$('date').textContent=d.toLocaleDateString('pt-BR');if(store.shownDetail){let x=store.devices.find(d=>d.id===store.shownDetail);if(x){const element=$('detail-elapsed');if(element){
 const state=getStatus(x),label=state==='offline'?'Offline há '+getDownText(x.down_since):x.solar_state?statusLabel(x):state==='online'?'Online':state==='unknown'?'Leitura indisponível':state==='pending'?'Aguardando primeira leitura':'Sem IP';
 element.classList.toggle('resting',state==='resting');
 element.innerHTML=(state==='resting'?svg('moon','solar-moon'):'')+safe(label);
}}}}


export function plazaHtml(plaza,options={}){
  const devices=(options.devices||store.devices).filter(d=>(d.plaza_id===plaza.id||d.area===plaza.area)&&d.visible!==false),sum=groupSum(devices);
  const south=plaza.lanes.filter(l=>l.direction==='sul').length,north=plaza.lanes.length-south;
  return `<section class="panel plaza" data-plaza-id="${safe(plaza.id)}"><div class="plaza-head"><div class="heading">${svg('plaza','large')}<div>${options.readOnly?'':`<button type="button" class="plaza-config-heading" data-road-action="manage" data-plaza-id="${safe(plaza.id)}" title="Configurar nome, localização e vias">`}<h2>${safe(plaza.name.toLocaleUpperCase('pt-BR'))} — KM ${safe(plaza.km)} (${safe(plaza.city)})</h2>${options.readOnly?'':'</button>'}<div class="subtitle">${south} VIAS SUL &nbsp; | &nbsp; ${north} VIAS NORTE</div></div></div>${plazaMcsHtml(plaza.id,options.mcs??store.mcs)}<div class="plaza-head-actions">${options.readOnly?'':`<button class="btn" type="button" data-road-action="manage" data-plaza-id="${safe(plaza.id)}">⚙ Configurar praça</button>`}<div class="plaza-totals"><span class="pill"><i class="dot online"></i>${sum.online} online</span><span class="pill"><i class="dot offline"></i>${sum.offline} offline</span><span class="pill"><i class="dot noip"></i>${sum.noip} sem IP</span></div></div></div><div class="plaza-content"><div class="lane-wrap"><div class="lane-grid configurable-lanes" style="--lane-columns:${Math.max(1,Math.min(6,plaza.lanes.length))}">${plaza.lanes.map(lane=>configuredLaneHtml(plaza,lane,options)).join('')}</div></div>${mcsLegend((options.mcs??store.mcs)?.limit_hours||12)}</div></section>`;
}
export function configuredLaneHtml(plaza,lane,options={}){
  let items=(options.devices||store.devices).filter(d=>(d.lane_id===lane.id||(d.area===plaza.area&&d.lane===lane.number))&&d.visible!==false);
  if(options.order==='status')items=[...items].sort((a,b)=>['offline','unknown','pending','online','noip'].indexOf(getStatus(a))-['offline','unknown','pending','online','noip'].indexOf(getStatus(b)));
  const sum=groupSum(items);
  const mcs=laneMcs(plaza.id,lane.id,options.mcs??store.mcs);
  const state=sum.offline?'offline':sum.online?'online':sum.unknown?'unknown':sum.pending?'pending':'noip';
  const label=state==='offline'?`${sum.offline} falha${sum.offline===1?'':'s'}`:state==='online'?`${sum.online} online`:state==='unknown'?'Sem leitura':state==='pending'?'Verificando':'Sem IP';
  return `<section class="lane-card ${sum.online===0&&sum.offline===0?'all-empty':''}" data-lane-id="${safe(lane.id)}"><div class="lane-direction direction ${safe(lane.direction)}"><span class="label">${svg('arrow')} SENTIDO ${safe(lane.direction.toLocaleUpperCase('pt-BR'))}</span></div><div class="lane-top"><strong>VIA ${safe(lane.number)} - ${safe(lane.type)}</strong><span class="lane-badge ${state}"><i class="dot ${state}"></i>${label}</span></div><div class="scene mcs-scene ${state==='offline'?'offline':''}" role="img" aria-label="Ilustração de cabine de pedágio da via ${safe(lane.number)}">${barrierBars(mcs,lane.type)}</div>${laneMcsHtml(mcs,lane.type)}<div class="body-rows">${laneDevices(items,lane.evasion,lane.direction,options)}</div></section>`;
}

function laneDevices(items,evasion=false,direction='sul',options={}){
  const standard=items.filter(device=>device.subsystem!=='evasion');
  const extra=items.filter(device=>device.subsystem==='evasion');
  return standard.map(device=>laneDevice(device,options)).join('')+((evasion||extra.length)?`<section class="lane-evasion" aria-label="Dispositivos de Evasão"><h3 class="evasion-label direction ${direction==='norte'?'norte':'sul'}"><span class="label">Evasão</span></h3>${extra.map(device=>laneDevice(device,options)).join('')}</section>`:'');
}
