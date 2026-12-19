import {getPreference, setPreference} from './user-preferences.js';
/** Privacidade visual; os endereços originais continuam disponíveis ao monitor. */
let hidden = false;
export const ipsHidden = () => hidden;
export function privateText(value){
  const text = String(value ?? '');
  return hidden ? text.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '') : text;
}
export function hideIPs(yes){
  hidden = Boolean(yes);
  const flag=document.getElementById('hide-ips');
  if(flag)flag.checked=hidden;
  document.body.classList.toggle('hide-ips', hidden);
  try{setPreference('monitor-v5-hide-ips',hidden?'yes':'no');}catch(error){}
  document.dispatchEvent(new Event('ip-privacy-change'));
}
