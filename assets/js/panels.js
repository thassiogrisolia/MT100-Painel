import {getPreference, setPreference} from './user-preferences.js';
/** Controles independentes; ocultar mantém o cabeçalho disponível para reabrir. */
export function initPanels(){
  const band=document.getElementById('bandwidth-panel');
  const left=document.createElement('div');left.className='overview-left';
  band.before(left);left.append(band);
  const infra=document.getElementById('infra'),home=infra.parentElement;
  const place=document.createComment('Posição original da infraestrutura');infra.before(place);
  let collapsed={};
  try{const saved=JSON.parse(getPreference('monitor-section-visibility')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))collapsed=saved;}catch(error){}
  function addToggle(container,key,label,body){
    if(!container.querySelector('[data-section-toggle]')){
      const button=document.createElement('button');button.type='button';button.className='section-toggle';
      button.dataset.sectionToggle=key;button.setAttribute('aria-label','Ocultar ou mostrar '+label);
      container.append(button);
    }
    const button=container.querySelector('[data-section-toggle]'),hidden=collapsed[key]===true;
    button.textContent=hidden?'Mostrar':'Ocultar';button.setAttribute('aria-expanded',String(!hidden));
    button.setAttribute('aria-controls',body.id);body.hidden=hidden;
    return hidden;
  }
  function syncSections(){
    const header=infra.querySelector('.panel-title');
    if(header){
      const body=infra.querySelector('.infra-inner');body.id='infra-body';
      const hidden=addToggle(header,'infra','Infraestrutura',body);
      infra.classList.toggle('section-collapsed',hidden);
      infra.classList.toggle('infra-docked',hidden);
      if(hidden&&infra.parentElement!==left)left.append(infra);
      if(!hidden&&infra.parentElement!==home)place.after(infra);
      home.classList.toggle('infra-docked-layout',hidden);
    }
    document.querySelectorAll('.plaza').forEach((panel,index)=>{
      const key='plaza:'+(panel.dataset.plazaId||'legacy-'+index),body=panel.querySelector('.plaza-content');
      body.id='plaza-body-'+(panel.dataset.plazaId||'legacy-'+index);
      const actions=panel.querySelector('.plaza-head-actions')||panel.querySelector('.plaza-head');
      panel.classList.toggle('section-collapsed',addToggle(actions,key,panel.querySelector('h2').textContent,body));
    });
  }
  document.addEventListener('monitor-rendered',syncSections);
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-section-toggle]');if(!button)return;
    collapsed[button.dataset.sectionToggle]=collapsed[button.dataset.sectionToggle]!==true;
    try{setPreference('monitor-section-visibility',JSON.stringify(collapsed));}catch(error){}
    syncSections();
  });
  let layouts={};try{const saved=JSON.parse(getPreference('monitor-panel-layout')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))layouts=saved;}catch(error){}
  const saveLayout=()=>setPreference('monitor-panel-layout',JSON.stringify(layouts));
  for(const id of ['topology-panel','bandwidth-panel']){
    const panel=document.getElementById(id);
    const collapsedTitle=document.createElement('h2');collapsedTitle.className='panel-collapse-title';
    collapsedTitle.textContent=panel.getAttribute('aria-label').toLocaleUpperCase('pt-BR');
    const controls=document.createElement('div');controls.className='panel-controls';
    const hide=document.createElement('button');
    hide.type='button';hide.textContent='Ocultar';
    hide.setAttribute('aria-label','Ocultar ou mostrar '+panel.getAttribute('aria-label'));
    hide.setAttribute('aria-expanded','true');
    hide.setAttribute('aria-controls',id+'-body');
    delete layouts[id+':expanded'];
    hide.onclick=()=>{const hidden=panel.classList.toggle('panel-collapsed');hide.textContent=hidden?'Mostrar':'Ocultar';hide.setAttribute('aria-expanded',String(!hidden));layouts[id+':collapsed']=hidden;saveLayout();};
    if(layouts[id+':collapsed']){panel.classList.add('panel-collapsed');hide.textContent='Mostrar';hide.setAttribute('aria-expanded','false');}
    controls.append(hide);panel.prepend(controls);panel.prepend(collapsedTitle);
  }
}
