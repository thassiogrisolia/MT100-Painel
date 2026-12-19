export const $=id=>document.getElementById(id);
export const IP=/^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
export function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));}
export const statusLabel=d=>({online:'Online',offline:'Offline inesperado',resting:'Repouso previsto',locating:'Localizando IP',unknown:'Leitura indisponível',pending:'Aguardando leitura',noip:'Sem IP'})[getStatus(d)];
export const getStatus=d=>d.solar_state?({online:'online',offline:'offline',resting:'resting',locating:'locating'}[d.solar_state]||'locating'):!(d.address_configured??Boolean(d.ip))?'noip':d.collection_error?'unknown':d.online===true?'online':d.online===false?'offline':'pending';
export const getDownText=stamp=>{if(!stamp)return '--:--:--';let s=Math.max(0,Math.floor((globalThis.snapshotTime-new Date(stamp).getTime())/1000));return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
export const groupSum=items=>({total:items.length,online:items.filter(d=>getStatus(d)==='online').length,offline:items.filter(d=>getStatus(d)==='offline').length,noip:items.filter(d=>getStatus(d)==='noip').length,pending:items.filter(d=>getStatus(d)==='pending').length,unknown:items.filter(d=>getStatus(d)==='unknown').length});

export function normalizeIPInput(value){const text=String(value??'').trim();if(!/^[0-9]{1,3}(\.[0-9]{1,3}){3}$/.test(text))return text;const parts=text.split('.').map(Number);return parts.every(n=>n<=255)?parts.join('.'):text;}
