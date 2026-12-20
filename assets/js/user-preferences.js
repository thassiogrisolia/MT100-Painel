let values={};
export const install=v=>{values={...v}};
export const getPreference=k=>values[k];
export const setPreference=(k,v)=>{values[k]=v};
