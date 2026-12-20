/** Diagrama lógico: conexões descrevem relações, indicadores descrevem ICMP. */
import {$} from './utils.js';
import {privateText, ipsHidden} from './privacy.js';
import {store} from './state.js';
const outageControl=()=>'';

const NS = 'http://www.w3.org/2000/svg';
const BOXES = {
  hq: [285, 12, 230, 80], wan: [418, 104, 80, 18],
  provider: [170, 142, 500, 72],
  'starlink-p11': [66, 178, 100, 64], 'starlink-p12': [634, 178, 100, 64],
  p11: [15, 260, 235, 190], bso: [280, 278, 240, 172], p12: [550, 260, 235, 190]
};
const PATHS = {
  'hq-wan': 'M400 92V112', 'wan-provider': 'M400 112V150',
  'provider-main': 'M330 183H230V332H280', 'provider-backup': 'M470 183H570V332H520',
  'p11-main': 'M40 356V390H76', 'p11-backup': 'M40 390V427H76',
  'p12-main': 'M575 356V390H611', 'p12-backup': 'M575 390V427H611',
  'starlink-p11-link': 'M116 242V260', 'starlink-p12-link': 'M684 242V260'
};
const LOCAL_LINKS = {p11: ['p11-main', 'p11-backup'], p12: ['p12-main', 'p12-backup']};

function svgElement(tag, attributes = {}, text) {
  const element = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (text !== undefined) element.textContent = privateText(text);
  return element;
}

function equipmentIcon(kind, x, y, size = 34) {
  const icon = svgElement('g', {transform: `translate(${x} ${y}) scale(${size / 34})`, class: `topology-icon topology-icon-${kind}`, 'aria-hidden': 'true'});
  if (kind === 'server') {
    for (const top of [1, 12, 23]) {
      icon.append(svgElement('rect', {x: 4, y: top, width: 26, height: 9, rx: 1.5}));
      icon.append(svgElement('path', {d: `M9 ${top + 4.5}h8`, class: 'topology-icon-detail'}));
    }
  } else if (kind === 'router') {
    icon.append(svgElement('path', {d: 'M8 2v13M26 2v13', class: 'topology-icon-antenna'}));
    icon.append(svgElement('rect', {x: 1, y: 15, width: 32, height: 14, rx: 2}));
    for (const cx of [8, 17, 26]) icon.append(svgElement('circle', {cx, cy: 22, r: 2.5, class: 'topology-icon-detail'}));
  } else {
    icon.append(svgElement('path', {d: 'M3 3C8 1 22 6 30 14C20 23 9 19 3 3Z'}));
    icon.append(svgElement('path', {d: 'M4 3L30 14M18 17l-7 13h18M20 19l5 11M14 24h10', class: 'topology-icon-antenna'}));
  }
  return icon;
}

function providerCloud() {
  const cloud = svgElement('g', {transform: 'translate(160 0)', class: 'topology-cloud'});
  cloud.append(svgElement('path', {d: 'M25 65C6 66 0 47 12 35C9 18 31 7 47 14C62-3 91 4 98 21C120 14 140 33 133 49C135 61 123 67 108 67Z'}));
  cloud.append(svgElement('path', {d: 'M70 24v8M70 32l-11 9M70 32l11 9', class: 'topology-cloud-network'}));
  for (const [cx, cy] of [[70, 22], [59, 42], [81, 42]]) cloud.append(svgElement('circle', {cx, cy, r: 3.5, class: 'topology-cloud-network'}));
  cloud.append(svgElement('text', {x: 70, y: 58, 'text-anchor': 'middle'}, 'Wi-Fi Telecom'));
  return cloud;
}

function statusOf(point) {
  if (!(point.address_configured??Boolean(point.ip))) return 'noip';
  if (point.collection_error) return 'unknown';
  return point.online === true ? 'online' : point.online === false ? 'offline' : 'pending';
}

function statusText(point) {
  const status = statusOf(point);
  if (status === 'noip') return 'SEM IP';
  if (status === 'pending') return 'AGUARDANDO';
  if (status === 'unknown') return 'LEITURA INDISPONÍVEL';
  if (status === 'offline') return 'SEM RESPOSTA ICMP';
  return Number.isFinite(point.latency_ms) && point.latency_ms >= 0
    ? `ONLINE · ${point.latency_ms.toLocaleString('pt-BR')} ms` : 'ONLINE';
}

function describe(point) {
  const lines = [point.name, point.locality, store.canViewIPs?(point.ip || 'IP não configurado'):'', statusText(point)];
  if (point.checked_at) lines.push('Verificação: ' + new Date(point.checked_at).toLocaleString('pt-BR'));
  if (point.last_response_at) lines.push('Última resposta válida: ' + new Date(point.last_response_at).toLocaleString('pt-BR'));
  if (statusOf(point) === 'offline') lines.push('Sem resposta a partir deste monitor; não comprova que o equipamento esteja desligado.');
  return privateText(lines.join('\n'));
}

export function createTopologyView() {
  const svg = $('topology-svg');
  const tooltip = $('topology-tooltip');
  const rows = new Map();
  let signature = null;
  let latestPayload = null;
  let lastCanEdit = store.canEdit;
  document.addEventListener('monitor-rendered', () => {
    if (lastCanEdit !== store.canEdit) {
      lastCanEdit = store.canEdit;
      if (latestPayload) render(latestPayload);
    }
  });

  function build(payload) {
    rows.clear();
    svg.replaceChildren();
    svg.append(svgElement('title', {}, 'Topologia lógica Via Brasil MT-100'));
    const links = svgElement('g', {class: 'topology-links'});
    for (const link of payload.links) {
      if (!PATHS[link.id]) continue;
      if (Object.values(LOCAL_LINKS).some(ids => ids.includes(link.id))) continue;
      const group = svgElement('g', {'data-link-id': link.id, class: `topology-link topology-link-${link.kind}`});
      group.append(svgElement('title', {}, link.label));
      group.append(svgElement('path', {d: PATHS[link.id], fill: 'none'}));
      links.append(group);
    }
    const spine = svgElement('g', {class: 'topology-spine'});
    spine.append(svgElement('title', {}, 'Comunicação lógica entre praças, BSO e provedor; não indica rota ativa.'));
    spine.append(svgElement('path', {d: 'M250 332H280M520 332H550M400 214V278', fill: 'none'}));
    links.append(spine);
    svg.append(links);
    const points = new Map(payload.points.map(point => [point.id, point]));
    for (const site of payload.sites) {
      if (!BOXES[site.id]) continue;
      const [x, y, width, height] = BOXES[site.id];
      const node = svgElement('g', {transform: `translate(${x} ${y})`, class: `topology-node topology-node-${site.id}`, 'data-site-id': site.id});
      node.append(svgElement('title', {}, `${site.name} · ${site.locality}`));
      node.append(svgElement('rect', {width, height, rx: 9}));
      for (const id of LOCAL_LINKS[site.id] || []) {
        const link = payload.links.find(item => item.id === id);
        if (!link) continue;
        const route = svgElement('g', {transform: `translate(${-x} ${-y})`, 'data-link-id': id, class: `topology-link topology-link-${link.kind} topology-local-link`});
        route.append(svgElement('title', {}, link.label));
        route.append(svgElement('path', {d: PATHS[id], fill: 'none'}));
        node.append(route);
      }
      if (site.id === 'wan') {
        node.append(svgElement('text', {x: 0, y: 12, class: 'topology-wan'}, 'WAN lógica'));
      } else {
        const starlink = site.id.startsWith('starlink');
        const provider = site.id === 'provider';
        const hq = site.id === 'hq';
        if (provider) {
          node.append(providerCloud());
        } else if (starlink) {
          node.append(equipmentIcon('dish', 32, 0, 36));
        } else if (hq) {
          node.append(equipmentIcon('server', 20, 27, 36));
          node.append(svgElement('text', {x: 78, y: 24, class: 'topology-site-name'}, 'Sede - Cuiabá'));
        } else {
          const name = site.id === 'p11' ? 'P11' : site.id === 'p12' ? 'P12' : 'BSO / SAU';
          const description = site.id === 'bso' ? 'Base de Serviços Operacionais' : 'Praça de Pedágio ' + (site.id === 'p11' ? '01' : '02');
          const locality = site.id === 'p11' ? '(Alto Taquari - MT)' : site.id === 'p12' ? '(Alto Araguaia - MT)' : '(Alto Taquari)';
          node.append(svgElement('text', {x: width / 2, y: 24, 'text-anchor': 'middle', class: 'topology-site-name'}, name));
          node.append(svgElement('text', {x: width / 2, y: 42, 'text-anchor': 'middle', class: 'topology-locality'}, description));
          node.append(svgElement('text', {x: width / 2, y: 57, 'text-anchor': 'middle', class: 'topology-locality'}, locality));
        }
        site.points.forEach((id, index) => {
          const point = points.get(id);
          if (!point) return;
          const xRow = provider ? (index === 0 ? 26 : 340) : 0;
          const yRow = provider ? 14 : starlink ? 48 : hq ? 44 : 88 + index * (site.id === 'bso' ? 44 : 38);
          const labelX = provider ? 0 : starlink ? 50 : hq ? 78 : 68;
          const row = svgElement('g', {transform: `translate(${xRow} ${yRow})`, tabindex: 0, role: 'img', 'data-point-id': id, class: 'topology-point'});
          const title = svgElement('title');
          const dotX = provider ? (index === 0 ? -15 : 135) : starlink ? 97 : width - 17;
          const dot = svgElement('circle', {cx: dotX, cy: 8, r: 5, class: 'topology-dot'});
          const labelValue = provider && ['MT-100 · ATQ', 'Anel · SRA'].includes(point.label)
            ? (index === 0 ? 'MT100 → ATQ' : 'MT100 → SRA (BKP)') : String(point.label||point.name||'Equipamento');
          const labelText = labelValue.length > 21 ? labelValue.slice(0, 20) + '…' : labelValue;
          const label = svgElement('text', {x: labelX, y: 0, 'text-anchor': starlink ? 'middle' : 'start', class: 'topology-point-label'}, labelText);
          const ip = svgElement('text', {x: labelX, y: 15, 'text-anchor': starlink ? 'middle' : 'start', class: 'topology-ip'});
          const status = svgElement('text', {x: labelX, y: 29, class: 'topology-point-status'});
          if (!starlink && !provider && !hq && (index === 0 || site.id === 'bso')) {
            row.append(equipmentIcon(point.category === 'servidor' ? 'server' : 'router', 19, -10, 35));
          }
          const noteHost = svgElement('foreignObject', {x: dotX-5, y: -23, width: 24, height: 24, class: 'topology-note-host'});
          const noteControl = document.createElement('div');
          noteControl.className = 'topology-note-control';
          noteHost.append(noteControl);
          row.append(title, dot, label, ip, status, noteHost);
          const entry = {row, title, dot, ip, status, point, noteControl};
          const show = event => { if(event.target.closest('[data-outage-note]'))return; tooltip.textContent = describe(entry.point); tooltip.hidden = false; };
          row.addEventListener('mouseenter', show);
          row.addEventListener('focus', show);
          row.addEventListener('mouseleave', () => {tooltip.hidden = true;});
          row.addEventListener('blur', () => {tooltip.hidden = true;});
          node.append(row);
          rows.set(id, entry);
        });
      }
      svg.append(node);
    }
  }

  function render(payload) {
    latestPayload = payload;
    if (!Array.isArray(payload?.points) || !Array.isArray(payload.sites) || !Array.isArray(payload.links)) throw Error('Resposta de topologia inválida');
    store.topologyPoints=payload.points.map(point=>({...point,id:'topology:'+point.id}));
    const nextSignature = JSON.stringify([ipsHidden(), payload.sites, payload.links, payload.points.map(({id, name, label, locality}) => ({id, name, label, locality}))]);
    if (nextSignature !== signature) {build(payload); signature = nextSignature;}
    for (const point of payload.points) {
      const entry = rows.get(point.id);
      if (!entry) continue;
      entry.point = point;
      const status = statusOf(point);
      entry.row.dataset.status = status;
      entry.row.setAttribute('aria-label', describe(point));
      entry.title.textContent = describe(point);
      entry.ip.textContent = store.canViewIPs?privateText(point.ip || (point.category === 'starlink' ? '' : 'Não configurado')):'';
      entry.row.style.display = point.visible === false ? 'none' : '';
      entry.status.textContent = statusText(point);
      entry.noteControl.innerHTML = outageControl({...point, id:'topology:'+point.id});
    }
    const total = payload.points.filter(point => (point.address_configured??Boolean(point.ip))).length;
    const online = payload.points.filter(point => (point.address_configured??Boolean(point.ip)) && point.online === true && !point.collection_error).length;
    $('topology-summary').textContent = `${online} / ${total} com resposta ICMP`;
    $('topology-updated').textContent = payload.last_scan
      ? 'Verificado às ' + new Date(payload.last_scan).toLocaleTimeString('pt-BR') : 'Aguardando primeira varredura';
    $('topology-alert').textContent = !payload.ping_available
      ? 'Ping indisponível no computador monitorador.' : !payload.config_loaded
      ? 'Endereços não configurados. Use o arquivo local da topologia.' : '';
    if(payload.points.some(point=>(point.address_configured??Boolean(point.ip))&&point.collection_error))$('topology-alert').textContent='Leitura indisponível em pontos da topologia. Falha de coleta não confirma queda dos equipamentos.';
    $('topology-panel').classList.remove('topology-stale');
    document.dispatchEvent(new Event('monitor-rendered'));
  }

  function unavailable(error) {
    $('topology-panel').classList.add('topology-stale');
    $('topology-alert').textContent = 'Sem comunicação com a topologia; os dados anteriores podem estar desatualizados. ' + String(error.message || error);
  }
  return {render, unavailable, refreshPrivacy:()=>{tooltip.hidden=true;if(latestPayload)render(latestPayload);}};
}
