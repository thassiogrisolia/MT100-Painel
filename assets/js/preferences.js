import {getPreference, setPreference} from './user-preferences.js';
import {$} from './utils.js';
import {hideIPs} from './privacy.js';

export function setTheme(theme){document.body.classList.toggle('theme-dark',theme==='dark');document.body.classList.toggle('theme-light',theme!=='dark');$('light-btn').classList.toggle('active',theme!=='dark');$('dark-btn').classList.toggle('active',theme==='dark');try{setPreference('monitor-v4-theme',theme)}catch(e){}}
export function showImages(yes){document.body.classList.toggle('hide-images',!yes);$('show-images').checked=yes;try{setPreference('monitor-v4-images',yes?'yes':'no')}catch(e){}}

export function restorePreferences(defaultTheme='light'){
let savedPrivacy='no';try{savedPrivacy=getPreference('monitor-v5-hide-ips')||'no'}catch(e){}hideIPs(savedPrivacy==='yes');
let savedTheme=defaultTheme,savedImages='yes';try{savedTheme=getPreference('monitor-v4-theme')||defaultTheme;savedImages=getPreference('monitor-v4-images')||'yes'}catch(e){}setTheme(savedTheme);showImages(savedImages!=='no');
}
