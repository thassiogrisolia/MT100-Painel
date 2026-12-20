/** Rótulos e distribuição visual; nunca altera o KM ou o cadastro dos pontos. */
export function compactLabel(members,kind,narrow=false){
 const names=members.map(p=>p[0]),name=names[0]||'';
 const numbers=names.map(n=>n.match(/\d+/)?.[0]).filter(Boolean);
 let label=name;
 if(kind==='SAT'&&members.length>1)label='SAT '+numbers.join('/');
 if(kind==='Altura')label=name.replace(/ [SN]$/,'');
 if(kind==='Câmera')label=name.replace('SpeedDome ','Câm. ').replace(/ [SN]$/,'').replace('Balança','bal.').replace('Km ','');
 if(kind==='Redutor')label=numbers.length?'RED '+numbers[0]+(numbers.length>1?'–'+numbers.at(-1):''):'Redutor';
 if(kind==='Rádio')label=name==='Repetidora'?'Rep. P1':name.replace('Torre 1 · Repetidora','T1 · Rep.').replace('Torre do KM ','Torre ').replace('Torre da P12','Torre P2');
 if(narrow)label=label.replace('Torre ','T. ').replace('Câm. ','C. ').replace('Conserva','Apoio');
 const limit=narrow?10:16,letters=Array.from(label);
 return letters.length>limit?letters.slice(0,limit-1).join('')+'…':label;
}

export function layoutPoints(items,width,pad=21){
 const available=Math.max(1,width-pad*2),gap=6;
 const points=items.map(p=>({...p,width:Math.min(available,Math.max(30,p.width))})).sort((a,b)=>a.anchorX-b.anchorX);
 const clusters=[];
 for(const p of points){
  const cluster=clusters.at(-1),first=cluster?.items[0];
  const samePlace=first&&p.anchorX-first.anchorX<=44&&(!Number.isFinite(p.km)||!Number.isFinite(first.km)||p.km-first.km<=2.5);
  if(samePlace)cluster.items.push(p);else clusters.push({items:[p]});
 }
 for(const c of clusters){
  const count=c.items.length,preferred=count<=4?Math.min(2,count):Math.min(4,count);
  c.rows=Math.ceil(count/preferred);
  c.columns=Math.ceil(count/c.rows);
  const limit=Math.max(1,(available-gap*(c.columns-1))/c.columns);
  c.widths=Array.from({length:c.columns},()=>0);
  c.items.forEach((p,index)=>{p.column=Math.floor(index/c.rows);p.localRow=index%c.rows;p.width=Math.min(limit,p.width);c.widths[p.column]=Math.max(c.widths[p.column],p.width);});
  c.width=c.widths.reduce((n,w)=>n+w,0)+gap*(c.columns-1);
  c.anchorX=(c.items[0].anchorX+c.items.at(-1).anchorX)/2;
 }
 for(const c of clusters){
  const starts=[];let left=Math.max(pad,Math.min(width-pad-c.width,c.anchorX-c.width/2));
  for(const w of c.widths){starts.push(left);left+=w+gap;}
  for(const p of c.items){
   p.displayX=starts[p.column]+c.widths[p.column]/2;
  }
 }
 // Priorizar o KM: deslocamento lateral de até meia largura do ícone,
 // reaproveitando fileiras em vez de afastar um equipamento do seu local.
 const occupied=[];
 for(const p of points){
  const nearby=Math.max(p.anchorX-18,Math.min(p.anchorX+18,p.displayX));
  p.displayX=Math.max(pad+p.width/2,Math.min(width-pad-p.width/2,nearby));
  p.stemX=p.displayX;p.left=p.displayX-p.width/2;
  let row=0;
  while(occupied[row]?.some(q=>p.left<q.left+q.width+gap&&p.left+p.width+gap>q.left))row++;
  (occupied[row]??=[]).push(p);p.row=row;
 }
 return {points,rows:occupied.length};
}
