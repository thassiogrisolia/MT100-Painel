import {MAP_GEOMETRY} from './retigrafico-map-data.js';
import {getPreference,setPreference} from './user-preferences.js';

const VISIBLE='monitor-retigrafico-map-visible-v825', WIDTH='monitor-retigrafico-map-width';
const COLORS={'100':'#69B39B','246':'#EAB61D','320':'#55879C'};
const NAMES={'100':'MT-100 · Divisa MT/MS → Alto Araguaia','246':'MT-246 · Jangada → Itanorte','320':'MT-320 · Nova Santa Helena → Alta Floresta'};
const NS='http://www.w3.org/2000/svg';
function svgNode(tag,attrs={}){const node=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);return node;}

/** Geographic navigation shares the existing retigraph and preference service. */
export function initConcessionMap({root,panel,onSelect}){
  const layout=root.querySelector('[data-map-content]'),aside=root.querySelector('[data-geographic-panel]');
  const drawing=root.querySelector('[data-geographic-drawing]'),divider=root.querySelector('[data-geographic-divider]');
  const toggle=root.querySelector('[data-geographic-toggle]'),current=root.querySelector('[data-geographic-current]');
  const [x,y,w,h]=MAP_GEOMETRY.viewBox;
  const svg=svgNode('svg',{viewBox:[x,y,w,h].join(' '),role:'group','aria-label':'Mapa de Mato Grosso — selecione uma concessão'});
  svg.append(svgNode('path',{d:MAP_GEOMETRY.boundary,class:'rt-geo-state'}));
  svg.append(svgNode('path',{d:MAP_GEOMETRY.network,class:'rt-geo-network'}));
  const links=[];
  for(const id of ['100','246','320']){
    const link=svgNode('a',{href:'#retigrafico-host','data-geographic-route':id,'aria-label':'Abrir retigráfico '+NAMES[id]});
    link.style.setProperty('--geo-route',COLORS[id]);
    for(const kind of ['hit','halo','line'])link.append(svgNode('path',{d:MAP_GEOMETRY.corridors[id],class:'rt-geo-'+kind}));
    link.addEventListener('click',event=>{event.preventDefault();onSelect(id);});
    const label=MAP_GEOMETRY.labels.find(n=>n.road===id);
    if(label){const text=svgNode('text',{x:label.x,y:label.y,'text-anchor':label.anchor||'middle',class:'rt-geo-label'});text.textContent='MT-'+id;link.append(text);}
    svg.append(link);links.push(link);
  }
  const cityData=[{"name":"Cuiabá","x":169.47873112049047,"y":281.17011463292783,"dx":11,"dy":-6,"anchor":"start","capital":true,"coordinate":[-56.078193709999944,-15.608553649510409],"ibge":5103403},{"name":"Rondonópolis","x":212.36673653349771,"y":307.53104238931,"dx":-9,"dy":8,"anchor":"end","capital":false,"coordinate":[-54.639835319999975,-16.458235399486686],"ibge":5107602},{"name":"Sinop","x":186.5188152572946,"y":166.26752860556059,"dx":9,"dy":-5,"anchor":"start","capital":false,"coordinate":[-55.506711129999985,-11.865979499619792],"ibge":5107909},{"name":"Tangará da Serra","x":127.43641701923207,"y":250.63142868672895,"dx":-10,"dy":-12,"anchor":"end","capital":false,"coordinate":[-57.48818968999995,-14.619803899538555],"ibge":5107958},{"name":"Barra do Garças","x":283.12110318341024,"y":289.9032272676495,"dx":-3,"dy":17,"anchor":"end","capital":false,"coordinate":[-52.26690759999997,-15.890444789502455],"ibge":5101803},{"name":"Alta Floresta","x":169.33826317418084,"y":105.6150001680436,"dx":-10,"dy":-7,"anchor":"end","capital":false,"coordinate":[-56.08290465999995,-9.86842986968091],"ibge":5100250}];
  const cityLabels=[];
  const cityLayer=svgNode('g',{class:'rt-geo-cities','aria-label':'Cidades de referência'});
  for(const city of cityData){
    const group=svgNode('g',{'data-city':city.name}),labelX=city.x+city.dx,labelY=city.y+city.dy;
    const title=svgNode('title');title.textContent=city.name+(city.capital?' — capital de Mato Grosso':'');group.append(title);
    const leader=svgNode('line',{x1:city.x,y1:city.y,x2:labelX+(city.anchor==='end'?3:-3),y2:labelY-3,class:'rt-geo-city-leader'});group.append(leader);
    if(city.capital){
      const points=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?1.8:4.2;return (city.x+Math.cos(a)*r)+','+(city.y+Math.sin(a)*r)}).join(' ');
      group.append(svgNode('polygon',{points,class:'rt-geo-capital-dot'}));
    }else group.append(svgNode('circle',{cx:city.x,cy:city.y,r:2,class:'rt-geo-city-dot'}));
    const text=svgNode('text',{x:labelX,y:labelY,'text-anchor':city.anchor,class:'rt-geo-city-label'+(city.capital?' rt-geo-capital-label':'')});text.textContent=city.name;group.append(text);cityLayer.append(group);cityLabels.push({city,text,leader});
  }
  svg.append(cityLayer);
  drawing.replaceChildren(svg);
  // Only label positions move. Official seat coordinates/dots never move.
  function layoutCityLabels(actual){
    const unit=w/actual,gap=2*unit;
    const reserved=[...svg.querySelectorAll('.rt-geo-label')].map(n=>n.getBBox());
    const intersects=(a,b)=>a.x<b.x+b.width+gap&&a.x+a.width+gap>b.x&&a.y<b.y+b.height+gap&&a.y+a.height+gap>b.y;
    for(const {city,text,leader} of cityLabels){
      text.setAttribute('font-size',String((actual<260?9:10.5)*unit));
      let box;
      for(const row of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7,-8,8,-9,9,-10,10,-11,11,-12,12]){
        text.setAttribute('x',city.x+city.dx);text.setAttribute('y',city.y+city.dy+row*14*unit);
        box=text.getBBox();
        const shiftX=Math.max(4-box.x,Math.min(0,w-4-box.x-box.width));
        const shiftY=Math.max(5-box.y,Math.min(0,h-8-box.y-box.height));
        text.setAttribute('x',Number(text.getAttribute('x'))+shiftX);text.setAttribute('y',Number(text.getAttribute('y'))+shiftY);
        box=text.getBBox();
        if(!reserved.some(r=>intersects(box,r)))break;
      }
      reserved.push(box);
      leader.setAttribute('x2',Number(text.getAttribute('x'))+(city.anchor==='end'?3:-3));
      leader.setAttribute('y2',Number(text.getAttribute('y'))-3);
    }
  }
  let visible=getPreference(VISIBLE)!=='no',wanted=Number(getPreference(WIDTH))||360,frame=0,drag=null,destroyed=false;
  wanted=Math.max(180,Math.min(640,wanted));
  function maxWidth(){return Math.max(180,Math.min(640,Math.floor(layout.clientWidth-354)));}
  function resize(){
    if(destroyed)return;
    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
      if(!layout.clientWidth)return;
      const width=Math.max(180,Math.min(maxWidth(),wanted));
      layout.style.setProperty('--rt-map-width',width+'px');
      layout.dataset.geographicHidden=String(!visible);
      aside.hidden=!visible;divider.hidden=!visible;
      toggle.textContent=visible?'Ocultar mapa':'Mostrar mapa';toggle.setAttribute('aria-expanded',String(visible));
      divider.setAttribute('aria-valuenow',String(width));divider.setAttribute('aria-valuemax',String(maxWidth()));
      divider.setAttribute('aria-valuetext',width+' pixels');
      const actual=drawing.clientWidth;if(actual)svg.querySelectorAll('.rt-geo-label').forEach(n=>n.setAttribute('font-size',String(11*w/actual)));
      if(actual)layoutCityLabels(actual);
    });
  }
  function saveWidth(){setPreference(WIDTH,String(Math.round(wanted)));}
  function move(event){if(!drag||event.pointerId!==drag.id)return;wanted=Math.round(Math.max(180,Math.min(maxWidth(),drag.width+event.clientX-drag.x)));resize();}
  function end(event){
    if(!drag||event.pointerId!==drag.id)return;
    const doc=drag.doc;doc.removeEventListener('pointermove',move,true);doc.removeEventListener('pointerup',end,true);doc.removeEventListener('pointercancel',end,true);
    if(divider.hasPointerCapture?.(drag.id))divider.releasePointerCapture(drag.id);
    drag=null;layout.removeAttribute('data-resizing');saveWidth();
  }
  function start(event){
    if(event.button!==0||drag)return;event.preventDefault();
    drag={id:event.pointerId,x:event.clientX,width:aside.getBoundingClientRect().width,doc:divider.ownerDocument};
    divider.focus();divider.setPointerCapture?.(event.pointerId);layout.dataset.resizing='true';
    drag.doc.addEventListener('pointermove',move,true);drag.doc.addEventListener('pointerup',end,true);drag.doc.addEventListener('pointercancel',end,true);
  }
  function keyboard(event){
    const steps={ArrowLeft:-(event.shiftKey?5:20),ArrowRight:event.shiftKey?5:20};
    if(!(event.key in steps)&&!['Home','End'].includes(event.key))return;
    event.preventDefault();const actual=Number(divider.getAttribute('aria-valuenow'))||wanted;
    wanted=event.key==='Home'?180:event.key==='End'?maxWidth():Math.max(180,Math.min(maxWidth(),actual+steps[event.key]));
    resize();saveWidth();
  }
  function toggleMap(){visible=!visible;setPreference(VISIBLE,visible?'yes':'no');resize();}
  divider.addEventListener('pointerdown',start);divider.addEventListener('keydown',keyboard);toggle.addEventListener('click',toggleMap);
  const observer=new ResizeObserver(resize);observer.observe(layout);
  function select(id){for(const link of links)link.setAttribute('aria-current',String(link.dataset.geographicRoute===id));current.textContent=NAMES[id]||'';}
  select('100');resize();
  return {resize,select,destroy(){
    if(drag)end({pointerId:drag.id});destroyed=true;cancelAnimationFrame(frame);observer.disconnect();
    divider.removeEventListener('pointerdown',start);divider.removeEventListener('keydown',keyboard);toggle.removeEventListener('click',toggleMap);
  }};
}
