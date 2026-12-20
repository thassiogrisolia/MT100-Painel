/** Espelho do retigráfico original: catálogo autenticado, navegação local, nenhuma mutação. */
import {svg as icon} from './icons.js';
import {getPreference,setPreference} from './user-preferences.js';
import {getStatus,statusLabel,getDownText} from './utils.js';
import {layoutPoints} from './retigrafico-layout.js';
import {makeBoards,corridorSections,corridorNotice,corridorTowns,boardContains,projectKM,sourceKM,accumulatedKM,rulerKM,MT480_CONNECTION} from './retigrafico-corridors.js';
import {placesForBoard,annexesFor,roadTone,pendingUrban,accessNotice,PLACE_SOURCES} from './retigrafico-places.js';
import {initConcessionMap} from './retigrafico-map.js';
export function initRetigrafico({notify}){
 const root=document.getElementById('retigrafico-host');
 if(!root||root.dataset.ready)return;
 root.dataset.ready='true';
 let roads=[], catalog=null, stopped=false, states=[], stale=true, catalogKey=null;
 const meta=new WeakMap();
 const refRoutes=new WeakMap();
 // View selection lasts for this page/PiP; every new page starts integrated.
 // Existing persisted preferences remain compatible with V8.22 rollback.
 const viewModes=new Map();
 const routeOf=(s,p)=>record(p)?.route||refRoutes.get(p)||s.road.id;
 const position=(s,p)=>projectKM(s.b,routeOf(s,p),p[1]);
 const included=(s,p)=>boardContains(s.b,routeOf(s,p),p[1]);
 const sourceLocation=(s,p)=>{if(s.road.id==='100')return 'MT-100 · '+exact(p[1]);const km=accumulatedKM(s.b,routeOf(s,p),p[1]);return 'Cadastro MT-'+routeOf(s,p)+' · '+exact(p[1])+' · '+(km==null?'Acumulado do eixo não confirmado para o ramal':'Acumulado ≈ '+fmt(km)+' km');};
 let activeRoute=null;
 let boards=[];
 const el=(selector,scope=root)=>scope.querySelector(selector)||(scope===root?mapNode?.querySelector(selector):null);
 let mapNode=null;
 const esc=v=>String(v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const fmt=n=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3,useGrouping:false}).format(n);
 const exact=(n)=>Number.isInteger(n)?'KM '+n:'KM '+Math.floor(n)+'+'+String(Math.round((n%1)*1000)).padStart(3,'0');
 const colors={SAT:'sat',Redutor:'red',Altura:'altura','Câmera':'camera',PMV:'pmv','Rádio':'radio',Apoio:'apoio'};
 const names={SAT:'SAT',Redutor:'Redutor de velocidade',Altura:'Detector de altura','Câmera':'Câmera',PMV:'PMV','Rádio':'Rádio / torre',Apoio:'Apoio'};
 const groupLabels={SAT:'SATs',Redutor:'redutores',Altura:'detectores de altura','Câmera':'câmeras',PMV:'painéis de mensagem','Rádio':'equipamentos de rádio',Apoio:'pontos de apoio',repetidora:'repetidoras',torre:'torres'};
 const structure=p=>p[2]!=='local'?'':/^BSO(?: |$)/.test(p[0])?'bso':/^P\d+$/.test(p[0])?'praca':'';
 const family=p=>p[2]==='Rádio'?(p[0].startsWith('Torre')?'torre':'repetidora'):p[2];
 const symbols={SAT:'sat',Redutor:'speed',Altura:'height','Câmera':'camera',PMV:'pc','Rádio':'radio',Apoio:'house',local:'road'};
 const glyph=k=>'<span aria-hidden="true" class="glyph" style="--color:var(--'+(colors[k]||'route')+')">'+icon(symbols[k]||'road')+'</span>';
 const note=(msg='')=>{const n=el('[data-map-note]');n.textContent=msg;n.hidden=!msg;};
 const record=p=>meta.get(p);
 const mapStatus=p=>{
  const item=record(p);
  if(!item)return {key:'reference',label:''};
  if(!item.linked)return {key:'map',label:item.missing_link?'Vínculo não encontrado no cadastro ativo':'Apenas no retigráfico'};
  const d=states.find(x=>x.id===item.device_id);
  if(!d)return {key:'pending',label:'Vinculado · aguardando status'};
  if(!(d.address_configured??Boolean(d.ip)))return {key:'noip',label:'Sem IP'};
  if(stale)return {key:'unknown',label:'Leitura indisponível'};
  return {key:getStatus(d),label:statusLabel(d)+(getStatus(d)==='offline'&&d.down_since?' · há '+getDownText(d.down_since):'')};
 };
 const led=p=>{const state=mapStatus(p);return record(p)?.linked?'<span class="rt-led" data-state="'+state.key+'" aria-hidden="true"></span>':'';};
 function install(data,routeId=activeRoute||'100'){
  catalog=data;
  roads=data.roads.map(r=>{
   for(const p of r.refs||[])refRoutes.set(p,r.id);
   for(const b of r.blocks)for(const p of b.refs||[])refRoutes.set(p,b.key);
   const routeKeys=new Set(r.blocks.map(b=>b.key));
   return {...r,devices:data.points.filter(p=>routeKeys.has(p.route)&&p.visible!==false).map(p=>{
    const view=[p.name,p.meter/1000,p.kind,p.detail,p.lane,p.approximate];meta.set(view,p);return view;
   })};
  });
  activeRoute=null;
  showRoute(routeId);
 }
 function showRoute(id,force=false){
  const road=roads.find(r=>r.id===id);
  if(!road||activeRoute===id&&!force)return;
  mapPanel.dataset.road=id;
  activeRoute=id;
  geographicMap.select(id);
  for(const s of boards)s.observer.disconnect();
  boards=[];
  (mapNode||root).querySelectorAll('[data-route]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.route===id)));
  let mode=viewModes.get(id)||'integrated';
  if(!['integrated','individual'].includes(mode)&&!corridorSections(id).some(s=>s.id===mode))mode='integrated';
  el('[data-caption]').innerHTML='<b>Via Brasil MT-'+esc(id)+(id==='100'?' · Divisa MT/MS → Alto Araguaia':' · '+(mode==='integrated'?'Corredor integrado':'Por rodovia'))+'</b><div class="rt-view-controls"><div class="rt-mode-switch"'+(id==='100'?' hidden':'')+'>'+['integrated','individual'].map(key=>'<button type="button" data-corridor-mode="'+key+'" aria-pressed="'+(mode===key)+'">'+(key==='integrated'?'Corredor contínuo':'Por rodovia')+'</button>').join('')+'</div><label'+(id==='100'?' hidden':'')+'>Visualização <select data-corridor-view><option value="integrated">Visão geral — corredor</option><option value="individual">Todas por rodovia</option>'+corridorSections(id).map(s=>'<option value="'+s.id+'">'+esc(s.name)+'</option>').join('')+'</select></label><span class="rt-municipalities">Municípios / localidades: '+esc(corridorTowns(id).join(' · '))+'</span></div><details class="rt-source-note"><summary>Referências quilométricas e conexões</summary>'+esc(corridorNotice(id))+'</details>';
  const view=el('[data-corridor-view]');view.value=mode;view.addEventListener('change',()=>{viewModes.set(id,view.value);showRoute(id,true);});
  if(accessNotice(id)){const access=document.createElement('details');access.className='rt-source-note';access.innerHTML='<summary>Perímetro legal e expansão — fontes e situação da conferência</summary>'+esc(accessNotice(id));el('[data-caption]').append(access);}
  if(pendingUrban(id).length){const pending=document.createElement('p');pending.className='rt-urban-pending';pending.textContent='Delimitação legal em conferência: '+pendingUrban(id).join(' · ')+'.';el('[data-caption]').append(pending);}
  (mapNode||root).querySelectorAll('[data-corridor-mode]').forEach(button=>button.addEventListener('click',()=>{viewModes.set(id,button.dataset.corridorMode);showRoute(id,true);}));
  el('[data-legend]').innerHTML=Object.keys(colors).map(k=>'<span>'+glyph(k)+esc(names[k])+'</span>').join('');
  el('[data-legend]').hidden=!road.devices.length;
  el('[data-footer]').innerHTML=road.devices.length?
   '<span class="status"></span>Status vinculado à última coleta publicada pelo CPD.':
   '<span class="status"></span>'+(catalog.referenceOnly?'Referências quilométricas. Aguardando catálogo autenticado do CPD.':'Nenhum equipamento cadastrado nesta rodovia. Praças e bases são referências das planilhas.');
  const container=el('[data-boards]');
  container.replaceChildren();
  for(const b of makeBoards(road,mode)){
   const node=document.createElement('section');
   node.className='board'; node.dataset.key=b.key||road.id; node.setAttribute('aria-label',b.name);
   const bounds=id==='100'?'KM 0 a '+fmt(b.max)+' · régua única':b.isBranch?'Conexão lateral com a MT-358 em Tangará da Serra · 3,8 km · não integra o eixo principal':b.integrated?'Acumulado referencial ≈ 0 a '+fmt(b.max)+' km'+(b.branch?' · Rede total: '+fmt(b.total)+' km (inclui ramal)':''):'Régua local: '+fmt(b.geometry[0].localFrom)+' → '+fmt(b.geometry[0].localTo)+(b.historical?' · documento de 2021':'');
   const refs=[...(road.refs||[]),...road.blocks.flatMap(block=>block.refs||[])];
   const windows=b.windows.map(([a,z],i)=>'<option value="'+i+'">'+fmt(a)+'–'+fmt(z)+'</option>').join('');
   node.innerHTML='<div class="bar"><div><div class="bname">'+esc(b.name)+'</div><div class="bmeta">'+esc(bounds)+(b.length?' · Extensão informada: '+fmt(b.length)+' km':'')+'</div></div><div class="controls"><button type="button" data-map-zoom="in" aria-label="Ampliar trecho">+</button><button type="button" data-map-zoom="out" aria-label="Reduzir ampliação">−</button><label>Trecho <select data-window aria-label="Trecho em '+esc(b.name)+'"><option value="all">Visão geral</option>'+windows+'</select></label><label class="sr">Selecionar quilômetro</label><select data-km aria-label="Selecionar quilômetro em '+esc(b.name)+'"></select></div></div><div class="plot"><div data-drawing></div><div class="pmv-ghost" data-drop-ghost hidden aria-hidden="true"><span class="pmv-ghost-pin"></span><span data-drop-label></span></div><div class="tip" hidden><div class="tip-head"><span data-tip-title></span><button class="close cursor-interaction" type="button" aria-label="Fechar detalhe" hidden>×</button></div><div class="tip-list"></div><div class="tip-foot"></div></div></div><section class="pmv-panel" data-pmv-panel aria-label="Movimentações do PMV" hidden></section>';
   container.append(node);
   const info=document.createElement('div');info.className='rt-place-info';info.setAttribute('data-place-info','');info.setAttribute('role','status');info.textContent='Clique em uma cidade ou BSO/SAU para consultar a referência e os limites disponíveis.';node.append(info);
   const s={road,b,node,refs,wnd:'all',pin:null,focus:null,hover:null,marker:null,scale:null};
   node.addEventListener('click',event=>{if(event.target.closest('[data-branch-open]')){viewModes.set(id,'480');showRoute(id,true);return;}if(event.target.closest('[data-branch]')){
    const branchRecords=[...s.refs,...road.devices].filter(p=>boardContains(b.branchView,routeOf(s,p),p[1]));
    info.innerHTML='<strong>MT-480 — Contorno Norte de Tangará da Serra</strong><div class="rt-branch-details"><span>Extensão concedida: <b>3,8 km</b> · Referência local: <b>KM 0,0 a 3,8</b></span><span>Conexão com a MT-358: <b>≈ KM '+fmt(Math.round(b.connection.localKM*10)/10)+' local / ≈ KM '+fmt(Math.round(b.connection.accumulatedKM*10)/10)+' acumulado</b></span><span>Início: latitude −14,630304 · longitude −57,533828</span><span>Final: latitude −14,607914 · longitude −57,516973 · entroncamento com a MT-480</span><span>Projeção referencial sobre a malha SINFRA, calibrada entre marcos contratuais. Não é marco quilométrico oficial nem levantamento topográfico.</span><span>Desvio inicial ao eixo: 4,8 m. A geometria atual não contém o próprio contorno de 3,8 km; desenho ampliado e fora de escala. Não foi comprovada segunda ligação ao eixo concedido.</span><a class="rt-place-source" target="_blank" rel="noopener noreferrer" href="'+esc(b.connection.source)+'">6º Termo Aditivo SINFRA — tabela contratual, página 5</a>'+(branchRecords.length?'<span>Registros no ramal: '+branchRecords.length+'</span><ul>'+branchRecords.map(p=>'<li>'+esc(p[0])+' · KM local '+fmt(projectKM(b.branchView,routeOf(s,p),p[1]))+'</li>').join('')+'</ul>':'')+'<button type="button" data-branch-open class="rt-branch-open">Ver somente MT-480</button></div>';

    return;
   }const button=event.target.closest('[data-place]');if(!button)return;const place=s.places?.find(p=>p.id===button.dataset.place);if(!place)return;info.textContent=place.name+' · '+(place.kind==='urban'?(place.boundaryType==='legal'?'Perímetro legal municipal. ':'Faixa urbana contratual (PER). '):place.kind==='facility'?'Base de atendimento. ':'Referência de acesso. ')+place.basis+(place.legalBasis?' Situação legal: '+place.legalBasis:'');for(const key of new Set([place.sourceKey||(place.kind==='facility'?'bases246':'mt'+id),place.extraSourceKey,place.legalSourceKey].filter(Boolean))){const url=PLACE_SOURCES[key];if(!url)continue;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=key===place.legalSourceKey?'Legislação municipal':'Fonte oficial';a.className='rt-place-source';info.append(' · ',a);}});
   const wsel=el('[data-window]',node), ksel=el('[data-km]',node);
   wsel.value=s.wnd;
   wsel.addEventListener('change',()=>{closeEditor(s);s.wnd=wsel.value;s.zoom=null;s.pin=null;s.hover=null;s.focus=null;s.marker=null;draw(s);});
   for(const button of node.querySelectorAll('[data-map-zoom]'))button.addEventListener('click',()=>{
    closeEditor(s);const span=Math.min(b.max-b.min,Math.max(1,(s.scale.hi-s.scale.lo)*(button.dataset.mapZoom==='in'?.5:2))),center=s.pin??(s.scale.lo+s.scale.hi)/2;
    const low=Math.max(b.min,Math.min(b.max-span,center-span/2));s.zoom=[low,low+span];s.pin=null;s.hover=null;s.focus=null;s.marker=null;draw(s);
   });
   ksel.addEventListener('change',()=>{closeEditor(s);s.pin=ksel.value===''?null:Number(ksel.value);s.hover=null;s.focus=null;s.marker=null;update(s);announce(s);});
   el('.close',node).addEventListener('click',()=>{dismiss(s);ksel.focus();});
   node.addEventListener('keydown',e=>{if(e.key==='Escape'){if(s.editor)closeEditor(s,true);else dismiss(s);e.stopPropagation();}});
   const plot=el('.plot',node);
   plot.addEventListener('pointerleave',()=>{if(s.hover!==null){s.hover=null;if(s.pin===null&&s.focus===null)s.marker=null;update(s);}});
   plot.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||!s.scale||s.drag||s.editor)return;
    const target=e.target.closest('[data-point]');
    if(target){setHover(s,Number(target.dataset.point),target.dataset.markerId);return;}
    if(e.target.closest('.road-hit'))setHover(s,hit(s,e));else setHover(s,null);
   });
   plot.addEventListener('click',e=>{
    if(s.suppressClick&&e.detail!==0){s.suppressClick=false;return;}
    if(e.target.closest('[data-pmv-action]'))return;
    if(s.editor)closeEditor(s);
    const target=e.target.closest('[data-point]');
    if(!target&&!e.target.closest('.road-hit'))return;
    const km=target?Number(target.dataset.point):hit(s,e);
    s.focus=null;
    const marker=target?.dataset.markerId||null;
    if(s.pin===km&&s.marker===marker){dismiss(s);return;}
    s.pin=km;s.hover=null;s.marker=marker;update(s);announce(s);if(e.detail===0&&target?.dataset.pmvId)el('[data-pmv-action=move]',node)?.focus();
   });
   plot.addEventListener('focusin',e=>{
    const target=e.target.closest('[data-point]');
    if(target&&s.pin===null&&!s.editor){s.focus=Number(target.dataset.point);s.marker=target.dataset.markerId;update(s);}
   });
   plot.addEventListener('focusout',e=>{
    if(e.target.closest('[data-point]')){s.focus=null;if(s.pin===null&&!s.editor&&!s.drag){s.marker=null;update(s);}}
   });
   s.observer=new ResizeObserver(()=>{if(Math.round(plot.clientWidth)!==s.scale?.width)draw(s);});
   s.observer.observe(plot);boards.push(s);draw(s);
  }
 }
 const closeEditor=()=>{},draftGhost=()=>{};
 function dismiss(s){s.pin=null;s.focus=null;s.hover=null;s.marker=null;update(s);el('[data-announcer]').textContent='Detalhe fechado.';}
 function announce(s){if(s.pin!==null)el('[data-announcer]').textContent=el('[data-tip-title]',s.node).textContent+' '+el('.tip-list',s.node).innerText;}
 function setHover(s,k,marker=null){if(s.pin!==null||s.focus!==null)return;if(s.hover!==k||s.marker!==marker){s.hover=k;s.marker=marker;update(s);}}
 function hit(s,e){
  const {pad,width,lo,hi}=s.scale;
  const x=e.clientX-el('.plot',s.node).getBoundingClientRect().left;
  return Math.min(Math.floor(hi),Math.max(Math.ceil(lo),Math.floor(lo+(x-pad)*(hi-lo)/(width-2*pad)+1e-7)));
 }
 function draw(s){
  const {road,b,node}=s;
  const single=road.id==='100';
  const plot=el('.plot',node), drawing=el('[data-drawing]',node);
  const width=Math.round(plot.clientWidth);
  if(width<170)return;
  const [lo,hi]=s.zoom||(s.wnd==='all'?[b.min,b.max]:b.windows[Number(s.wnd)]);
  const pad=21, x=k=>pad+(k-lo)*(width-2*pad)/(hi-lo);
  const min=Math.ceil(lo),max=Math.floor(hi);
  s.scale={lo,hi,pad,width,x};
  const ksel=el('[data-km]',node);
  if(ksel.dataset.range!==lo+'-'+hi){
   ksel.dataset.range=lo+'-'+hi;
   ksel.innerHTML='<option value="">Ir ao KM</option>'+Array.from({length:max-min+1},(_,i)=>{const value=min+i,r=rulerKM(b,value);return '<option value="'+value+'">'+esc(r.road+' · KM '+fmt(r.local)+(r.historical?' (2021)':'')+(single?'':r.accumulated==null?' · Acumulado não confirmado':' · Acum. ≈ '+fmt(r.accumulated)))+'</option>';}).join('');
  }
  // Legacy bands have coordinates on their own catalogue ruler. Project rather
  // than silently treating them as kilometres of another highway.
  const projectBands=items=>items.flatMap(([from,to,label])=>b.geometry.filter(section=>section.source===road.id).flatMap(section=>{
   const a=Math.max(from,section.from),z=Math.min(to,section.to);if(z<=a)return [];
   const project=k=>b.integrated?section.offset+(k-section.from)/(section.to-section.from)*section.length:b.min+(k-section.from)/(section.to-section.from)*(b.max-b.min);
   return [[project(a),project(z),label]];
  }));
  const lt=projectBands(road.lot), sg=[],hasbands=lt.length;
  const places=placesForBoard(road.id,b);
  for(const annex of annexesFor(road.id)){
   const plaza=s.refs.find(p=>p[0]===annex.plaza&&included(s,p));
   if(plaza)places.push({...annex,anchor:position(s,plaza),approximate:!!plaza[5]});
  }
  const visiblePlaces=places.filter(p=>p.kind==='urban'?p.end>lo&&p.start<hi:p.anchor>=lo&&p.anchor<=hi).map(p=>p.kind==='urban'?{...p,anchor:(Math.max(lo,p.start)+Math.min(hi,p.end))/2}:p);
  s.places=places;
  const placeLayout=layoutPoints(visiblePlaces.map((p,index)=>({index,km:p.anchor,anchorX:x(p.anchor),width:Math.min(174,p.name.length*5.7+26)})),width,pad);
  for(const p of placeLayout.points)Object.assign(visiblePlaces[p.index],{displayX:p.displayX,labelWidth:p.width,labelRow:p.row});
  const allPoints=[...s.refs,...road.devices];
  const sorted=allPoints.map((p,id)=>({p,id,km:position(s,p),px:x(position(s,p))})).filter(({p,km})=>included(s,p)&&km>=lo&&km<=hi&&!(p[2]==='local'&&!structure(p)&&places.some(place=>place.kind==='access'&&Math.abs(place.anchor-km)<.001))).sort((a,b)=>a.km-b.km);
  const gap=width<=460?44:34;
  const points=[], lastByFamily=new Map();
  for(const m of sorted){
   const separate=m.p[2]==='local'||m.p[2]==='PMV', key=family(m.p);
   const g=separate?null:lastByFamily.get(key);
   if(g&&m.px-g.members[0].px<gap&&m.km-g.members[0].km<=3){
    g.members.push(m);
    g.km=(g.members[0].km+m.km)/2;
    g.px=x(g.km);
   }else{
    const mark={...m,members:[m]};
    points.push(mark);
    if(!separate)lastByFamily.set(key,mark);
   }
  }
  points.sort((a,b)=>a.km-b.km);
  const equipment=points.filter(m=>m.p[2]!=='local');
  const layout=layoutPoints(equipment.map((m,index)=>({index,km:m.km,anchorX:m.px,width:30})),width,pad);
  for(const p of layout.points)Object.assign(equipment[p.index],{displayX:p.displayX,stemX:p.stemX,row:p.row});
  const rowHeight=30;
  const placesHeight=placeLayout.rows*26;
  const branchVisible=b.integrated&&b.branch&&b.connection.accumulatedKM>=lo&&b.connection.accumulatedKM<=hi;
  const roadTop=58+placesHeight+(branchVisible?90:0)+rowHeight*Math.max(1,layout.rows), roadBottom=roadTop+70, ruler=roadBottom+22;
  const bandStart=ruler+(single?29:66);
  const height=bandStart+(hasbands?28:12);
  for(const m of points){
   if(m.row!==undefined)m.y=roadTop-17-rowHeight*m.row;
   else if(structure(m.p))m.y=(roadTop+roadBottom)/2;
   else m.y=roadTop-17;
  }
  s.scale.roadTop=roadTop;
  const line=(a,y,z,end,cls='',extra='')=>'<line x1="'+a+'" y1="'+y+'" x2="'+z+'" y2="'+end+'" class="'+cls+'" '+extra+'/>';
  const t=(px,py,content,anchor='middle',cls='')=>'<text x="'+px+'" y="'+py+'" text-anchor="'+anchor+'" class="'+cls+'">'+esc(content)+'</text>';
  const rect=(a,y,w,h,fill,r=0,ex='')=>'<rect x="'+a+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+ex+'/>';
  const ticks=[lo];
  const step=[1,2,5,10,15,20,25,30,40,50,75,100,150].find(v=>v>=((hi-lo)/Math.max(2,Math.floor((width-2*pad)/52))))||200;
  for(let k=Math.ceil(lo/step)*step;k<hi;k+=step)if(x(k)-pad>42&&width-pad-x(k)>42)ticks.push(k);
  ticks.push(hi);
  const cumulative=single||b.accumulatedUnknown?'':ticks.map(k=>line(x(k),ruler+32,x(k),ruler+39,'','stroke="var(--route)"')+
    t(x(k),ruler+53,fmt(rulerKM(b,k).accumulated),k===lo?'start':k===hi?'end':'middle','rt-cumulative-tick')).join('');
  const gr=ticks.map(k=>line(x(k),roadTop,x(k),ruler,'','stroke="var(--graticule)"')).join('');
  const sectionAxis=b.geometry.map((section,index)=>{
   const begin=b.integrated?section.offset:b.min,end=b.integrated?section.offset+section.length:b.max;
   const a=Math.max(begin,lo),z=Math.min(end,hi);if(z<=a)return '';
   const span=x(z)-x(a),labels=span>120?[a,z]:[(a+z)/2];
   const marks=single?ticks.map(value=>line(x(value),ruler-5,x(value),ruler+3,'','stroke="var(--route)"')+t(x(value),ruler+18,fmt(value),value===lo?'start':value===hi?'end':'middle','rt-local-tick')).join(''):labels.map((value,i)=>{
    const fraction=(value-begin)/(end-begin),native=section.localFrom+fraction*(section.localTo-section.localFrom);
    const shift=labels.length===1?0:i===0&&a>lo?8:i===1&&z<hi?-8:0;
    return line(x(value),ruler-5,x(value),ruler+3,'','stroke="var(--route)"')+t(x(value)+shift,ruler+18,fmt(native),labels.length===1?'middle':i===0?'start':'end','rt-local-tick');
   }).join('');
   const divider=begin>lo&&begin<hi?line(x(begin),29,x(begin),ruler+28,'rt-transition','stroke="var(--route)" stroke-dasharray="3 4"')+t(x(begin),ruler+18,'→','middle','rt-local-tick'):'';
   const sectionIndex=corridorSections(road.id).findIndex(item=>item.id===section.id);
   return marks+divider+rect(x(a),8,span,19,roadTone(road.id,sectionIndex),3,'data-road-band="'+esc(section.id)+'"')+(span>56?t((x(a)+x(z))/2,21,section.name+(section.historical?' *':''),'middle','band'):'');
  }).join('');
  const rulerLabels=t(pad,ruler-9,single?'KM · MT-100':'KM local'+(b.geometry.some(section=>section.historical)?' * 2021':''),'start','rt-axis-title')+(single?'':t(pad,ruler+31,b.accumulatedUnknown?'KM acumulado: não confirmado para o ramal':'KM acumulado ≈','start','rt-axis-title'));
  const facilities=points.filter(m=>structure(m.p));
  const facilityWidths=new Map(facilities.map((m,i)=>{
   const preferred=structure(m.p)==='praca'?38:m.p[0].length>3?46:40;
   const before=i?m.px-facilities[i-1].px:Infinity;
   const after=i+1<facilities.length?facilities[i+1].px-m.px:Infinity;
   return [m.p,Math.floor(Math.min(preferred,before-2,after-2,2*(m.px-2),2*(width-m.px-2)))];
  }));
  const facilityWidth=m=>facilityWidths.get(m.p);
  const lane=road.arrows?['←  Pista Sul','Pista Norte  →']:['Pista Sul','Pista Norte'];
  // Put both direction labels in one open stretch of pavement.
  const gaps=[];
  let cursor=pad;
  for(const m of facilities){
   const left=m.px-facilityWidth(m)/2-5;
   if(left>cursor)gaps.push([cursor,left]);
   cursor=Math.max(cursor,m.px+facilityWidth(m)/2+5);
  }
  if(width-pad>cursor)gaps.push([cursor,width-pad]);
  const ranked=gaps.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
  const mid=ranked.find(([a,b])=>width/2-a>=49&&b-width/2>=49);
  const opening=mid||ranked[0];
  const room=opening?opening[1]-opening[0]:0;
  const laneX=mid?width/2:opening?(opening[0]+opening[1])/2:width/2;
  const laneText=room>=88?lane:room>=53?['Sul','Norte']:room>=17?['S','N']:[];
  const track=rect(pad,roadTop,width-pad*2,roadBottom-roadTop,'var(--road)',6)+
   line(pad+1,roadTop+35,width-pad-1,roadTop+35,'','stroke="var(--sat)" stroke-opacity=".84" stroke-dasharray="9 7"')+
   (laneText.length?t(laneX,roadTop+22,laneText[0],'middle','lane')+t(laneX,roadTop+56,laneText[1],'middle','lane'):'');
  const labels='';
  function bands(items,y,typ){
   return items.map(([a,z,label],i)=>{
    a=Math.max(a,lo);z=Math.min(z,hi);
    if(z<=a)return '';
    const px=x(a), w=x(z)-px;
    const opacity=typ==='lot'?.22+((i%3)*.09):.10+((i%3)*.07);
    const short=label;
    const fill='var(--route)';
    return rect(px+.4,y,Math.max(0,w-.8),15,fill,2,'opacity="'+opacity+'"')+(w>short.length*6+8?t(px+w/2,y+11.5,short,'middle','band'):'');
   }).join('');
  }
  const refs=points.filter(m=>m.p[2]==='local'&&!structure(m.p)).map(m=>line(m.px,m.y+9,m.px,roadBottom,'','stroke="var(--route)" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="2 4"')).join('');
  const stems=points.filter(m=>m.p[2]!=='local').map(m=>{
   const style='stroke="var(--'+colors[m.p[2]]+')" stroke-width="1.5" stroke-opacity=".65"';
   const extent=m.members.length>1?line(m.members[0].px,roadTop-3,m.members.at(-1).px,roadTop-3,'',style):'';
   return line(m.stemX,m.y+9,m.px,roadTop-2,'',style)+extent;
  }).join('');
  const controls=points.map(({p,px,displayX,y,km,members})=>{
   const local=p[2]==='local', grouped=members.length>1, kind=structure(p);
   const badge=grouped?'<span class="group-count" aria-hidden="true">'+members.length+'</span>':'';
   const text=kind?'<span class="pavimento-topo" aria-hidden="true"></span><span class="pavimento-nome">'+esc(p[0])+'</span><span class="pavimento-base" aria-hidden="true"></span>':local?'<span class="local-tag">'+esc(p[0])+'</span>':glyph(p[2])+badge+(grouped?'':led(p));
   const name=kind==='praca'?'Praça de pedágio '+p[0]:p[0];
   const title=grouped?members.length+' '+groupLabels[family(p)]+' · '+exact(members[0].km)+' a '+exact(members.at(-1).km):name+' · '+sourceLocation(s,p)+(p[4]?' · Pista '+p[4]:'');
   const pavement=kind?' data-structure="'+kind+'"':'';
   const dimensions=kind?';--estrutura-largura:'+facilityWidth({p})+'px':'';
   return '<button class="point'+(kind?' in-road':!local?' icon-only':'')+' cursor-interaction" data-kind="'+(local?'referencia':'equipamento')+'" data-point="'+Math.floor(km)+'" data-marker-id="'+members.map(m=>m.id).join(',')+'"'+pavement+' type="button" aria-label="'+esc(title)+'" style="left:'+(local?px:displayX)+'px;top:'+y+'px'+dimensions+'">'+text+'</button>';
  }).join('');
  const lot=lt.length?bands(lt,bandStart,'lot'):'';
  const seg=sg.length?bands(sg,bandStart+(lt.length?21:0),'seg'):'';
  const urban=places.filter(p=>p.kind==='urban'&&p.end>lo&&p.start<hi).map(p=>{
   const a=x(Math.max(lo,p.start)),z=x(Math.min(hi,p.end));
   return rect(a,roadTop,z-a,70,'var(--rt-urban)',0,'class="rt-urban-zone" data-urban-id="'+esc(p.id)+'" data-from="'+p.start+'" data-to="'+p.end+'" opacity=".21"')+rect(a,roadBottom+3,z-a,6,'var(--rt-urban)',1)+line(a,roadTop,a,roadBottom+9,'','stroke="var(--rt-urban)" stroke-dasharray="3 3"')+line(z,roadTop,z,roadBottom+9,'','stroke="var(--rt-urban)" stroke-dasharray="3 3"');
  }).join('');
  const placesLeaders=visiblePlaces.map(p=>line(p.displayX,56+p.labelRow*26,x(p.anchor),roadTop,'','stroke="var(--rt-place-line)" stroke-width="1"')).join('');
  const placesControls=visiblePlaces.map(p=>'<button type="button" data-place="'+esc(p.id)+'" class="rt-place-tag '+(p.kind==='facility'?'rt-place-facility':'')+'" aria-label="'+esc(p.name+' · '+(p.kind==='urban'?(p.boundaryType==='legal'?'perímetro legal municipal':'faixa urbana contratual do PER'):p.kind==='facility'?'BSO/SAU anexa à '+p.plaza:'referência de acesso')+(p.approximate?' · projeção aproximada':''))+'" title="'+esc(p.basis)+'" style="left:'+p.displayX+'px;top:'+(44+p.labelRow*26)+'px;width:'+p.labelWidth+'px">'+esc(p.name)+(p.approximate?' ≈':'')+'</button>').join('');

  let branchDrawing='',branchControl='';
  if(branchVisible){
   const anchor=x(b.connection.accumulatedKM),tagWidth=Math.min(260,width-42),right=anchor+74+tagWidth<width-pad;
   const tagLeft=Math.max(pad,Math.min(width-pad-tagWidth,right?anchor+74:anchor-tagWidth-74));
   const tagTop=60+placesHeight,endX=right?tagLeft+8:tagLeft+tagWidth-8,y=tagTop+60,sign=right?1:-1;
   const path='M '+anchor+' '+roadTop+' L '+anchor+' '+(y+22)+' Q '+anchor+' '+y+' '+(anchor+sign*22)+' '+y+' L '+endX+' '+y;
   branchDrawing='<g class="rt-branch-road" data-branch-svg aria-hidden="true"><path d="'+path+'" fill="none" stroke="#C6AC7F" stroke-width="20" stroke-linejoin="round"/><path d="'+path+'" fill="none" stroke="var(--road)" stroke-width="15" stroke-linejoin="round"/><path d="'+path+'" fill="none" stroke="#E8CF8E" stroke-width="1.8" stroke-dasharray="7 5"/><path d="'+path+'" fill="none" stroke="transparent" stroke-width="30" data-branch="480" style="cursor:pointer"/><circle cx="'+anchor+'" cy="'+roadTop+'" r="4" fill="#C6AC7F"/></g>';
   branchControl='<button type="button" class="rt-branch-tag" data-branch="480" aria-label="MT-480 — Contorno Norte. Ramal complementar de 3,8 km. Abrir detalhes." style="left:'+tagLeft+'px;top:'+tagTop+'px;width:'+tagWidth+'px"><strong>MT-480 — Contorno Norte</strong><span>KM local 0 a 3,8 · Ramal complementar</span><small>Conexão ≈ KM 163,6 · desenho fora de escala</small></button>';
  }
  drawing.innerHTML='<svg width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+(single?'Régua única de ':'Régua local e acumulada de ')+esc(b.name)+'">'+labels+gr+track+urban+refs+stems+placesLeaders+branchDrawing+line(pad,ruler,width-pad,ruler,'','stroke="var(--route)" stroke-width="2"')+(single?'':line(pad,ruler+36,width-pad,ruler+36,'','stroke="var(--route)"'))+sectionAxis+cumulative+rulerLabels+lot+seg+'<line data-guide x1="0" y1="'+roadTop+'" x2="0" y2="'+(ruler+(single?22:58))+'" stroke="var(--route)" stroke-width="2" opacity=".8" hidden pointer-events="none"/>'+rect(pad,roadTop,width-2*pad,ruler+(single?22:58)-roadTop,'transparent',0,'class="road-hit"')+'</svg>'+controls+placesControls+branchControl+'<div class="rt-urban-legend"><i></i> Faixa urbana contratual (PER) · ≈ projeção referencial. Não substitui o perímetro legal municipal e a expansão. Clique no nome para consultar as fontes.</div>';
  update(s);
  draftGhost(s);
 }
 function itemsAt(s,k){
  const all=[...s.refs,...s.road.devices];
  if(s.marker!==null&&s.marker!==undefined)return s.marker.split(',').map(id=>all[Number(id)]).filter(Boolean);
  return all.filter(p=>included(s,p)&&Math.floor(position(s,p))===k&&position(s,p)>=s.scale.lo&&position(s,p)<=s.scale.hi).sort((a,b)=>position(s,a)-position(s,b));
 }
 function update(s){
  if(!s.scale)return;
  const {node,road,b,scale}=s, tip=el('.tip',node), guide=el('[data-guide]',node), select=el('[data-km]',node);
  const k=s.pin??s.focus??s.hover;
  select.value=s.pin===null?'':String(s.pin);
  if(k===null){tip.hidden=true;guide.setAttribute('hidden','');return;}
  const items=itemsAt(s,k);
  const selected=s.marker!==null&&s.marker!==undefined?items[0]:null;
  const grouped=selected&&items.length>1;
  const px=scale.x(grouped?(position(s,selected)+position(s,items.at(-1)))/2:selected?position(s,selected):k);
  guide.setAttribute('x1',px);guide.setAttribute('x2',px);guide.removeAttribute('hidden');
  el('[data-tip-title]',node).textContent=('Concessão MT-'+road.id+' · ')+(grouped?items.length+' '+groupLabels[family(selected)]:selected?sourceLocation(s,selected):(road.id==='100'?'KM ':b.integrated?'Acumulado ≈ ':'Régua de visualização ')+fmt(k)+' km');
  el('.tip-list',node).innerHTML=items.length?items.map(p=>'<div class="tip-item">'+glyph(p[2])+'<div><b>'+esc(p[0])+'</b><div class="tip-small">'+esc(sourceLocation(s,p)+(p[4]?' · Pista '+p[4]:'')+(p[5]?' · Ref. aproximada':''))+(p[3]?'<br>'+esc(p[3]):'')+(record(p)?'<br><span data-rt-tip-status="'+esc(record(p).id)+'">'+esc(mapStatus(p).label)+'</span>':'')+'</div></div></div>').join(''):
   (road.devices.length?'Nenhum ponto mapeado neste KM.':catalog.referenceOnly?'Cadastro de equipamentos ainda não recebido do CPD.':'Equipamentos ainda não cadastrados.');
  el('.tip-foot',node).innerHTML='';
  if(s.pin!==null){
   const footer=el('.tip-foot',node);
   for(const p of items.filter(item=>structure(item))){
    const ref=catalog.references?.[routeOf(s,p)+':'+p[0]];
    if(!ref)continue;
    const button=document.createElement('button');
    button.type='button';button.className='pmv-secondary';
    button.textContent=ref.kind==='plaza'?'Ir para o painel da praça':'Ir para a topologia';
    button.addEventListener('click',()=>{
     const target=ref.kind==='plaza'?Array.from(document.querySelectorAll('.plaza[data-plaza-id]')).find(n=>n.dataset.plazaId===ref.id):
      document.getElementById('topology-panel');
     if(!target){notify('O painel vinculado ainda não está disponível.');return;}
     if(pipWindow&&!pipWindow.closed){closePiP();window.focus();}
     target.scrollIntoView({block:'start',behavior:'smooth'});
    });
    footer.append(button);
   }
  }
  const pinned=s.pin!==null;
  tip.classList.toggle('pinned',pinned);el('.close',node).hidden=!pinned;
  tip.hidden=false;
  const box=tip.offsetWidth;
  tip.style.left=Math.max(8,Math.min(scale.width-box-8,px+10))+'px';
  tip.style.top=(scale.roadTop-2)+'px';
 }
 root.querySelectorAll('[data-route]').forEach(btn=>btn.addEventListener('click',()=>showRoute(btn.dataset.route)));
 const mapPanel=el('[data-map-panel]'), mapBody=el('[data-map-content]');
 mapNode=mapPanel;
 const themeButton=el('[data-map-theme]'), hideButton=el('[data-map-hide]'), pipButton=el('[data-map-pip]');
 const geographicMap=initConcessionMap({root,panel:mapPanel,onSelect:id=>showRoute(id)});
 const originalParent=mapPanel.parentNode, originalNext=mapPanel.nextSibling;
 let pipWindow=null;
 function setTheme(dark){
  mapPanel.dataset.theme=dark?'dark':'light';
  themeButton.setAttribute('aria-pressed',String(dark));
  themeButton.setAttribute('aria-label',dark?'Ativar tema claro no retigráfico':'Ativar tema escuro no retigráfico');
  themeButton.title=dark?'Ativar tema claro':'Ativar tema escuro';
  themeButton.dataset.tooltip=themeButton.title;
 }
 function setCollapsed(collapsed){
  mapBody.hidden=collapsed;
  if(collapsed)mapPanel.setAttribute('data-collapsed','');else mapPanel.removeAttribute('data-collapsed');
  hideButton.setAttribute('aria-expanded',String(!collapsed));
  hideButton.textContent=collapsed?'Mostrar':'Ocultar';
  if(!collapsed)for(const b of boards)draw(b);
  geographicMap.resize();
 }
 function setPiPButton(active){
  const label=active?'Fechar PiP':'Destacar em PiP';
  pipButton.setAttribute('aria-pressed',String(active));
  pipButton.setAttribute('aria-label',label);
  pipButton.title=label;
 }
 function restorePanel(){
  originalParent.insertBefore(mapPanel,originalNext);
  setPiPButton(false);
  for(const b of boards)draw(b);
 }
 let pipBusy=false, pipGeneration=0;
 function closePiP(){pipGeneration++;if(pipWindow&&!pipWindow.closed)pipWindow.close();}
 async function togglePiP(){
  if(pipWindow&&!pipWindow.closed){closePiP();return;}
  if(pipBusy)return;
  if(!window.isSecureContext||!window.documentPictureInPicture?.requestWindow){notify('PiP exige um navegador compatível e HTTPS.');return;}
  pipBusy=true;const generation=pipGeneration;
  try{
   const opening=window.documentPictureInPicture.requestWindow({width:960,height:520});
   const win=await opening;
   if(stopped||generation!==pipGeneration){win.close();return;}
   pipWindow=win;
   win.addEventListener('pagehide',()=>{if(pipWindow===win){pipWindow=null;restorePanel();}},{once:true});
   setCollapsed(false);
   const doc=win.document;doc.title='Via Brasil · Retigráfico';
   doc.body.style.margin='0';doc.body.style.background='#0b1828';
   const css=doc.createElement('link');css.rel='stylesheet';css.href=new URL('../css/retigrafico.css',import.meta.url).href;doc.head.append(css);
   const favicon=doc.createElement('link');favicon.rel='icon';favicon.href=new URL('../favicon.svg',import.meta.url).href;doc.head.append(favicon);
   const host=doc.createElement('div');host.setAttribute('data-retigrafico-host','');host.setAttribute('data-pip-window','');
   doc.body.append(host);host.append(mapPanel);
   setPiPButton(true);
   for(const b of boards)draw(b);
  }catch{if(pipWindow&&!pipWindow.closed)pipWindow.close();notify('Não foi possível abrir o PiP.');}
  finally{pipBusy=false;}
 }
 const themeKey='monitor-retigrafico-theme', visibleKey='monitor-retigrafico-visible-v825';
 setTheme(getPreference(themeKey)==='dark');
 setCollapsed(getPreference(visibleKey)==='no');
 themeButton.addEventListener('click',()=>{const dark=mapPanel.dataset.theme!=='dark';setTheme(dark);setPreference(themeKey,dark?'dark':'light');});
 hideButton.addEventListener('click',()=>{const hide=!mapBody.hidden;setCollapsed(hide);setPreference(visibleKey,hide?'no':'yes');});
 pipButton.addEventListener('click',togglePiP);
 document.addEventListener('click',e=>{if(e.target.closest('[data-pip-open]'))closePiP();},true);
 window.addEventListener('pagehide',closePiP);
 function refreshStatus(nextStates=states,nextStale=stale){
  states=Array.isArray(nextStates)?nextStates:[];stale=nextStale;
  for(const b of boards){
   if(b.drag||b.editor)continue;
   const all=[...b.refs,...b.road.devices];
   for(const mark of b.node.querySelectorAll('[data-marker-id]')){
    const p=all[Number(mark.dataset.markerId)],l=mark.querySelector('.rt-led');
    if(l&&p)l.dataset.state=mapStatus(p).key;
   }
   for(const label of b.node.querySelectorAll('[data-rt-tip-status]')){
    const p=b.road.devices.find(item=>record(item)?.id===label.dataset.rtTipStatus);
    if(p)label.textContent=mapStatus(p).label;
   }
  }
 }
 function render(data,nextStates,nextStale){
  if(stopped)return;
  states=Array.isArray(nextStates)?nextStates:[];stale=nextStale;
  const clean={...data,can_edit:false};
  const key=JSON.stringify([clean.referenceOnly,clean.revision,clean.roads,clean.points,clean.references]);
  if(key!==catalogKey){install(clean);catalogKey=key;}
  root.hidden=false;
  note(clean.referenceOnly?'Cadastro operacional do retigráfico ainda não recebido. Exibindo somente a geometria e referências quilométricas originais.':'');
  geographicMap.resize();refreshStatus(states,stale);
 }
 return {render,refreshStatus,closePiP,unavailable(){note('Retigráfico indisponível nesta leitura.');},destroy(){stopped=true;closePiP();geographicMap.destroy();for(const b of boards)b.observer.disconnect();states=[];catalog=null;root.replaceChildren();root.hidden=true;}};
}
