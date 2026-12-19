/** Contratos de leitura do espelho; nenhuma escrita ou acesso ao CPD. */
export const SYNC_MINUTES=15;
export const ALLOWED_SYNC_MINUTES=Object.freeze([5,10,15,30,60]);
export function validateLive(live,uid,now=Date.now()){
  const sent=live?.sent?.toMillis?.(),until=live?.expires?.toMillis?.();
  if(live?.uid!==uid||live.enabled!==true||!ALLOWED_SYNC_MINUTES.includes(live.minutes)||
     !Number.isFinite(sent)||!Number.isFinite(until)||until<=now||sent>now+60000||
     until<=sent||until>sent+live.minutes*180000||now>=sent+live.minutes*180000||
     !/^[a-f0-9]{64}$/.test(live.revision)||typeof live.payload!=='string'){
    const error=Error('Publicação indisponível');error.code='permission-denied';throw error;
  }
  return {sent,until};
}
export function snapshotWindow(live,previous,now=Date.now(),monotonic=performance.now()){
  const {sent,until}=validateLive(live,live.uid,now);
  const deadline=monotonic+Math.max(0,Math.min(until-now,live.minutes*180000));
  return {sent,until,deadline:previous?.sent===sent?Math.min(previous.deadline,deadline):deadline};
}
export function windowExpired(shown,now=Date.now(),monotonic=performance.now()){
  return !shown||now>=shown.until||monotonic>=shown.deadline;
}
