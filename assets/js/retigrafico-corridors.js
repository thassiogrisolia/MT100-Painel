/** Visual projection only. Never changes a catalogue coordinate or a device ID. */
export const CORRIDOR_SOURCES={
 transfer246:'https://www.detran.mt.gov.br/documents/363190/12155993/Termo%2Bde%2BTransfer%C3%AAncia%2Bassinado.pdf/7b7fdb40-a200-b58a-0c26-7ae2b4d880cb',
 network246:'https://mt246.com.br/a-concessao/',
 network320:'https://mt320.com.br/a-rodovia/',
 regulator:'https://www.ager.mt.gov.br/contratos',
};
// Derived projection, not an official surveyed kilometre. Source/method in docs/mt480-v8.26.md.
export const MT480_CONNECTION=Object.freeze({
 localKM:60.39676202077514,accumulatedKM:163.62007092353144,approximate:true,
 start:Object.freeze({latitude:-14.630304,longitude:-57.533828}),
 end:Object.freeze({latitude:-14.607914,longitude:-57.516973}),
 residualMeters:4.838028729051978,secondMainConnectionConfirmed:false,
 source:'https://www.sinfra.mt.gov.br/documents/363190/17052262/Sexto%2BTermo%2BAditivo%2B-%2BContrato%2Bde%2BConcess%C3%A3o%2Bn%C2%BA%2B007.2021.01.06%2B-%2BSINFRA-PRO-2023-02110.13_SINFRA-CAP-2024-22614.pdf/5156f20d-78db-363a-4ccd-c1848e37ee70?t=1710784970181'
});
const segments={
 '100':[{id:'100',name:'MT-100',source:'100',from:0,to:91.4,offset:0,length:91.4,localFrom:0,localTo:91.4}],
 '246':[
  {id:'246',name:'MT-246',source:'246',from:0,to:85.2,offset:0,length:85.2,localFrom:375.6,localTo:286.3,historical:true},
  {id:'343',name:'MT-343',source:'246',from:85.2,to:103.7,offset:85.2,length:18.5,localFrom:231.1,localTo:248.9,historical:true},
  {id:'358',name:'MT-358',source:'246',from:103.7,to:229.4,offset:103.7,length:125.7,localFrom:0,localTo:126.7,historical:true,endExclusive:true},
  {id:'480',name:'MT-480 · Contorno Norte',source:'246',from:229.4,to:233.2,offset:0,length:3.8,localFrom:0,localTo:3.8,historical:true,branch:true},
 ],
 '320':[
  {id:'320',name:'MT-320',source:'320',from:93,to:247,offset:0,length:153.02,localFrom:93,localTo:247},
  {id:'208',name:'MT-208',source:'208',from:113,to:149,offset:153.02,length:35.66,localFrom:113,localTo:149},
 ],
};
const towns={
 '100':['Alto Taquari','Alto Araguaia'],
 '246':['Jangada','Rosário do Oeste','Currupira (povoado)','Barra do Bugres','Assari (distrito)','Nova Olímpia','Tangará da Serra','Itanorte (distrito)'],
 '320':['Nova Santa Helena','Colíder','Nova Canaã do Norte','Vila Del Rey (povoado)','Carlinda','Alta Floresta'],
};
const notices={
 '100':'Régua operacional preservada: 0–91,4 km. A AGER informa 91,5 km e aditivos incluem contornos: diferença documental em revisão. Faixas municipais e lotes são referências da base existente; não alteram equipamentos.',
 '246':'Projeção referencial do croqui legado, não levantamento topográfico. Rodovias e conexão do ramal validadas em fontes oficiais. Marcos locais da tabela de transferência de 2021 diferem dos marcos atuais divulgados; permanecem identificados como históricos. Praças aproximadas e coordenadas do cadastro foram preservadas.',
 '320':'Conexão MT-320 → MT-208 em Carlinda. Marcos locais da base preservados. A régua acumulada é uma projeção proporcional nas extensões informadas de 153,02 + 35,66 km; não substitui levantamento quilométrico. Fontes publicam 188,2/188,69 km: divergência registrada.',
};
const round=value=>Math.round(value*1000)/1000;
export const corridorSections=id=>(segments[id]||[]).map(s=>({...s}));
export const corridorNotice=id=>notices[id]||'';
export const corridorTowns=id=>[...(towns[id]||[])];
export function sectionAt(board,source,km){
 const candidates=board.geometry.filter(s=>s.source===source);
 return candidates.find((s,i)=>km>=s.from-1e-6&&(km<s.to-1e-6||i===candidates.length-1&&!s.endExclusive&&km<=s.to+1e-6))||null;
}
export function boardContains(board,source,km){return !!sectionAt(board,source,km);}
export function projectKM(board,source,km){
 const s=sectionAt(board,source,km);if(!s)return NaN;
 const fraction=(km-s.from)/(s.to-s.from);
 return round(board.integrated?s.offset+fraction*s.length:Math.min(s.localFrom,s.localTo)+fraction*Math.abs(s.localTo-s.localFrom));
}
export function sourceKM(board,source,value,original){
 const s=sectionAt(board,source,original);if(!s)return NaN;
 const begin=board.integrated?s.offset:Math.min(s.localFrom,s.localTo),length=board.integrated?s.length:Math.abs(s.localTo-s.localFrom);
 return round(s.from+Math.max(0,Math.min(1,(value-begin)/length))*(s.to-s.from));
}
export function accumulatedKM(board,source,km){const s=sectionAt(board,source,km);return s&&!s.branch?round(s.offset+(km-s.from)/(s.to-s.from)*s.length):null;}
export function localKM(s,cumulative){const f=(cumulative-s.offset)/s.length;return round(s.localFrom+f*(s.localTo-s.localFrom));}
export function rulerKM(board,value){
 const s=board.integrated?board.geometry.find((s,i)=>value>=s.offset-1e-6&&(value<s.offset+s.length-1e-6||i===board.geometry.length-1)):board.geometry[0];
 if(!s)return null;
 const fraction=board.integrated?(value-s.offset)/s.length:(value-board.min)/(board.max-board.min);
 return {road:s.name,local:round(s.localFrom+fraction*(s.localTo-s.localFrom)),accumulated:s.branch?null:round(s.offset+fraction*s.length),historical:!!s.historical};
}
export function makeBoards(road,mode='integrated'){
 const list=corridorSections(road.id),main=list.filter(s=>!s.branch);
 if(!list.length)return road.blocks;
 if(mode==='individual')return list.flatMap(section=>makeBoards(road,section.id));
 if(mode!=='integrated'){
  const section=list.find(s=>s.id===mode);if(!section)return makeBoards(road,'integrated');
  const min=Math.min(section.localFrom,section.localTo),max=Math.max(section.localFrom,section.localTo);
  return [{key:'individual-'+section.id,name:section.name+(section.historical?' · marcos históricos (2021)':''),min,max,
   windows:windows(min,max),geometry:[section],integrated:false,cities:corridorTowns(road.id),historical:section.historical,accumulatedUnknown:!!section.branch}];
 }
 const max=Math.max(...main.map(s=>s.offset+s.length));
 const branch=list.find(s=>s.branch);
 const boards=[{key:'corridor-'+road.id,name:road.id==='100'?'MT-100':'Via Brasil MT-'+road.id+' · corredor integrado',min:0,max,windows:windows(0,max),
  geometry:main,integrated:true,cities:corridorTowns(road.id),branch,branchView:branch?makeBoards(road,branch.id)[0]:null,connection:branch?MT480_CONNECTION:null,total:list.reduce((n,s)=>n+s.length,0)}];
 return boards;
}
function windows(min,max){const out=[];for(let from=min;from<max;from+=30)out.push([round(from),round(Math.min(from+30,max))]);return out;}
