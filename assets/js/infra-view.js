import {getStatus} from './utils.js';
import {store} from './state.js';
import {privateText,ipsHidden} from './privacy.js';
export function infraGroupKey(name){let hash=14695981039346656037n;for(const char of String(name))hash=BigInt.asUintN(64,(hash^BigInt(char.codePointAt(0)))*1099511628211n);return 'g'+hash.toString(16);}
export const normalized=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
export function infraPlace(device){return device.site||'unassigned'}
export function filterInfra(items,filters){const query=normalized(filters.query).trim();return items.filter(d=>{const state=getStatus(d);if(filters.status==='offline'&&state!=='offline'||filters.status==='noip'&&state!=='noip'||filters.status==='resting'&&state!=='resting'||filters.status==='unavailable'&&!['unknown','pending','locating'].includes(state))return false;if(filters.site!=='all'&&infraPlace(d)!==filters.site)return false;const text=normalized(privateText([d.name,d.group,d.site,d.brand,d.model,d.note,store.canViewIPs&&!ipsHidden()?d.ip:'',infraPlace(d)==='unassigned'?'Sem local informado':infraPlace(d)].filter(Boolean).join(' ')));return !query||text.includes(query);});}
