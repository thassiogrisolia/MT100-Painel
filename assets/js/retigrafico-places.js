/** Documentary references for presentation only; no catalogue or metre writes. */
import {projectKM,boardContains,corridorSections} from './retigrafico-corridors.js';
export const PLACE_SOURCES={
 mt100:'https://www.ager.mt.gov.br/documents/5177949/65705681/3%C2%B0Termo%2BAditivo%2BDo%2BContrato%2Bde%2BConcess%C3%A3o%2B01.2018%2B-%2BVIA%2BBRASIL.pdf/de99229a-f70b-620c-6935-fd431b217584?t=1718898356495',
 mt246:'https://www.ager.mt.gov.br/documents/5177949/65705681/PER%2B-%2BANEXO%2BII%2B-%2BPER%2B-%2BLOTE%2BII%2B-%2BTANGAR%C3%81%2BDA%2BSERRA%2BPDF%2B-%2BVIA%2BBRASIL%2B3%2B%281%29.pdf/7db53d99-3807-a213-5e01-62936eb67826?t=1718902006820',
 mt320:'https://www.ager.mt.gov.br/documents/5177949/65705681/3%C2%B0%2BTermo%2BAditivo%2Bdo%2BContrato%2Bde%2BConcess%C3%A3o%2B01.2019%2B-%2BVIA%2BBRASIL%2B2.pdf/8bda7d2d-6456-a524-7407-857133781845?t=1718899706186',
 bases246:'https://mt246.com.br/wp-content/uploads/2024/10/MT_AGO24_Jornal_MT246.pdf',
 compiled320:'https://www5.sefaz.mt.gov.br/documents/d/sinfra/per-ic-001-19-via-brasil-mt-320-lote-2-alta-floresta-compilado-atualizado-4-termo-aditivo-1-pdf',
 amendment246:'https://www.sedec.mt.gov.br/documents/5177949/65705681/6%C2%B0%2BTermo%2BAditivo%2B-%2BContrato%2Bde%2BConcess%C3%A3o%2Bn%C2%BA%2B007.2021.01.06%2B-%2BSINFRA-PRO-2023-02110.13_SINFRA-CAP-2024-22614%2B-%2BVIA%2BBRASIL%2B3.pdf/2cf37dbe-3694-229a-d235-5ecd6111658b?t=1718901805893',
 currupira:'https://www.diariomunicipal.com.br/amm-mt/materia/FB12E3A0',
 br163:'https://www.gov.br/antt/pt-br/assuntos/rodovias/concessionarias/lista-de-concessoes/rota-do-oeste/documentos-de-gestao/anexos-do-contrato/per-original.pdf',
 sre2026:'https://mapas.sinfra.mt.gov.br/server/rest/services/centralinfra_dbo_TBVGEOTRECHO/FeatureServer/0',
 novaSantaHelena:'https://www.novasantahelena.mt.leg.br/leis/legislacao-municipal/ano-2026/lei-1230-2026-altera-e-revoga-a-lei-1194-2025-e-delimita-novo-perimetro-urbano/at_download/file',
 itanorte:'https://www.camponovodoparecis.mt.gov.br/fotos_downloads/3642.pdf',
 altoTaquariLegal:'https://www.altotaquari.mt.gov.br/publicos/lei_n_1549-2026_-_dispOe_sobre_a_expansAo_da_area_urbana_13040537.pdf',
 altoAraguaiaLegal:'https://altoaraguaia.mt.gov.br/uploads-meuci/pmaa/files/2025/08/nova-delimitacao-da-zona-urbana-de-alto-araguaia-aprovada-68b0681b7e5bb-2025-08-28-10-307e3c15ccf9af6094dd83d347.pdf',
 jangadaLegal:'https://transparencia.jangada.mt.gov.br/Legislacao/Leis-municipais/Lei-municipal-n-7062019-1030',
 barraLegal:'https://amm.diariomunicipal.org/publicacao/152288/',
 novaOlimpiaLegal:'https://transparencia.novaolimpia.mt.gov.br/Legislacao/Leis/Lei-municipal-710-de-15-de-agosto-de-2006-2124',
 tangaraLegal:'https://sapl.tangaradaserra.mt.leg.br/norma/279',
 coliderLegal:'https://www.colider.mt.gov.br/Transparencia/fotos_downloads/12977.pdf',
 novaCanaaLegal:'https://web.archive.org/web/20171012185640id_/https://sic.tce.mt.gov.br/62/home/download/id/113357',
 novaCanaaPlano:'https://web.archive.org/web/20220319173324id_/https://sic.tce.mt.gov.br/62/home/download/id/113730',
 carlindaPerimetro:'https://www.camaracarlinda.mt.gov.br/Transparencia/fotos_downloads/673.pdf',
 carlindaExpansao:'https://www.camaracarlinda.mt.gov.br/Transparencia/fotos_downloads/2698.pdf',
 carlindaLegal:'https://www.carlinda.mt.gov.br/Legislacao/Plano-diretor-61/',
 altaFlorestaLegal:'https://sapl.altafloresta.mt.leg.br/norma/3425',
};
export const LEGAL_BOUNDARY_CRITERION='municipal_legal_including_expansion';
// Documentary progress is deliberately separate from the inherited PER geometry.
// A law's existence does not certify an unverified projection or missing annex.
const legalReferences={
 'alto-taquari':{legalSourceKey:'altoTaquariLegal',legalBasis:'Lei 1.549/2026: perímetro urbano e expansão definidos por coordenadas. Correspondência com a régua cadastral em conferência.'},
 'alto-araguaia':{legalSourceKey:'altoAraguaiaLegal',legalBasis:'Lei 3.135/2013 revoga a Lei 2.414/2008; há expansão descontínua nas Leis 4.072/2018 e 4.091/2018. O texto publicado apresenta a coordenada Norte inicial incompleta; limites legais em conferência.'},
 jangada:{legalSourceKey:'jangadaLegal',legalBasis:'Lei 706/2019 e alteração 753/2021. O arquivo público consultado cita memorial e mapa nos Anexos I/II, mas não os inclui; não comprova a posição dos limites legais nesta régua.'},
 currupira:{legalSourceKey:'currupira',legalBasis:'Lei 2.159/2014: coordenadas, distâncias e área declarada não são geometricamente consistentes no original publicado. Não foi presumida a correção do memorial.'},
 'barra-bugres':{legalSourceKey:'barraLegal',legalBasis:'LC 012/2006: perímetro municipal, incluindo expansão; conferência dos anexos e alterações posteriores ainda necessária.'},
 assari:{legalSourceKey:'barraLegal',legalBasis:'LC 012/2006: núcleo urbano e Anexo 03. A faixa contratual não substitui a delimitação legal do núcleo.'},
 'nova-olimpia':{legalSourceKey:'novaOlimpiaLegal',legalBasis:'Lei 710/2006 localizada. Há proposta de nova delimitação e expansão no PL 043/2022; projeto não é prova de lei sancionada vigente.'},
 tangara:{legalSourceKey:'tangaraLegal',legalBasis:'LC 337/2025: norma sancionada com memorial e mapa do distrito-sede. Projeção legal na régua em conferência.'},
 itanorte:{legalSourceKey:'itanorte',legalBasis:'Lei 078/1990 define o distrito; limite distrital não é comprovação do perímetro urbano, incluindo expansão.'},
 'nova-santa-helena':{legalSourceKey:'novaSantaHelena',legalBasis:'Lei 1.230/2026 revoga a Lei 1.194/2025 e redefine o polígono urbano. Correspondência legal com a régua em conferência.'},
 colider:{legalSourceKey:'coliderLegal',legalBasis:'Lei 2.860/2015: núcleo principal e área complementar ao longo da MT-320. Conferência das alterações posteriores e da projeção em andamento.'},
 'nova-canaa':{legalSourceKey:'novaCanaaLegal',legalBasis:'Lei 551/2005: memorial da ampliação recuperado do acervo oficial arquivado, com integridade conferida; a planta citada não acompanha o arquivo. Plano Diretor 1.034/2015 recuperado com mapas, cuja legenda identifica perímetro proposto. Sistema de coordenadas, alterações posteriores e projeção legal ainda em conferência.'},
 'vila-del-rey':{legalSourceKey:'carlindaLegal',legalBasis:'Referência contratual do povoado. Delimitação legal própria ou inclusão no zoneamento municipal ainda não comprovada.'},
 carlinda:{legalSourceKey:'carlindaPerimetro',legalBasis:'Lei 224/2003: memorial do perímetro e expansão sem amarração por coordenadas absolutas. Lei 1.367/2022: expansão de 2,42 ha junto à MT-208, com coordenadas WGS84/UTM21. Plano Diretor reeditado em 2026. Conjunto vigente e projeção na régua ainda em conferência; não foi presumida a localização dos marcos antigos.'},
 'alta-floresta':{legalSourceKey:'altaFlorestaLegal',legalBasis:'Há inclusões legais de áreas urbanas em 2026, inclusive Lei 3.161/2026. A faixa antiga do PER não comprova a abrangência legal municipal atual.'},
};
const places={
 '100':[
  {id:'alto-taquari',name:'Alto Taquari',source:'100',from:25.1,to:29.9,kind:'urban',basis:'3º aditivo, publicado em 03/04/2024: perímetro urbano KM 25,10–29,90.'},
  {id:'alto-araguaia',name:'Alto Araguaia',source:'100',from:88.4,to:91.5,kind:'urban',basis:'3º aditivo, publicado em 03/04/2024: perímetro urbano KM 88,40–91,50. A visualização termina no limite cadastral 91,40.'},
 ],
 '246':[
  {id:'jangada',name:'Jangada',source:'246',at:0,kind:'access',sourceKey:'sre2026',extraSourceKey:'amendment246',basis:'SINFRA/SRE 2026: perímetro urbano de Jangada no trecho 246EEMT0075, km 110,778–112,147, coincidente com a BR-163. Fica antes do início concedido (246EEMT0080, km SRE 119,311). Esta marca representa o acesso; não desloca a faixa urbana para dentro do eixo.'},
  {id:'currupira',name:'Currupira',source:'246',at:40.7,kind:'access',approximate:true,sourceKey:'amendment246',extraSourceKey:'currupira',basis:'6º aditivo: início do perímetro no km contratual 40,70, sem marco final. A Lei Municipal 2.159/2014 define um polígono, sem o par de marcos rodoviários. Ponto de início identificado; faixa urbana aguarda o marco final na mesma régua.'},
  {id:'barra-bugres',name:'Barra do Bugres',source:'246',from:80.5,to:85.2,kind:'urban',approximate:true,basis:'PER, segmento homogêneo 3: perímetro urbano MT-246/343, na régua do croqui.'},
  {id:'assari',name:'Assari',source:'246',from:102.2,to:103.7,kind:'urban',approximate:true,basis:'PER, segmento urbano 5 (MT-343/358). Projeção referencial de 1,5 km; a tabela também apresenta 1,6 km.'},
  {id:'nova-olimpia',name:'Nova Olímpia',source:'246',from:117.7,to:121.5,kind:'urban',approximate:true,basis:'PER, segmento homogêneo 7: 3,8 km de perímetro urbano. Projeção na régua do croqui preservada.'},
  {id:'tangara',name:'Tangará da Serra',source:'246',from:148.4,to:165.8,kind:'urban',approximate:true,basis:'PER, segmento homogêneo 9: 17,4 km urbanos. Projeção na régua do croqui preservada.'},
  {id:'itanorte',name:'Itanorte',source:'246',at:229.4,sectionId:'358',kind:'access',approximate:true,sourceKey:'amendment246',basis:'6º aditivo: o último segmento da MT-358 termina no entroncamento BR-364/MT-170 e é classificado rural. Marca de acesso a Itanorte no fim do eixo; o documento não delimita uma faixa urbana nesse ponto.'},
 ],
 '320':[
  {id:'nova-santa-helena',name:'Nova Santa Helena',source:'320',at:93,kind:'access',sourceKey:'novaSantaHelena',extraSourceKey:'sre2026',basis:'Perímetro municipal redefinido pela Lei 1.230/2026, com coordenadas e área de 2.472 ha; revoga a Lei 1.194/2025. SRE 2026: o trecho concedido inicia no entroncamento BR-163, km 253,309. A tabela antiga do PER não substitui o polígono municipal de 2026. Correspondência dos limites com esta régua em conferência.'},
  {id:'colider',name:'Colíder',section:'320',distanceFrom:30.7,distanceTo:38.9,documentLength:153.2,kind:'urban',approximate:true,basis:'3º aditivo de 2024: início/fim urbanos 30,70–38,90 na régua contratual. Projeção aproximada para a régua do cadastro 93–247.'},
  {id:'nova-canaa',name:'Nova Canaã do Norte',section:'320',distanceFrom:78.8,distanceTo:79.4,documentLength:153.2,kind:'urban',approximate:true,basis:'3º aditivo de 2024: início/fim urbanos 78,80–79,40 na régua contratual. Projeção aproximada para o cadastro.'},
  {id:'vila-del-rey',name:'Vila Del Rey',section:'320',distanceFrom:130.1,distanceTo:130.9,documentLength:153.2,kind:'urban',approximate:true,basis:'Povoado: 3º aditivo de 2024, faixa 130,10–130,90 contratual. Projeção aproximada para o cadastro.'},
  {id:'junction-320-208',name:'Entr. MT-320 / MT-208',source:'320',at:247,kind:'access',sourceKey:'compiled320',basis:'Conexão entre as rodovias. O perímetro de Carlinda fica adiante, na MT-208, entre os km contratuais 3,25 e 5,40; a conexão não é o limite urbano.'},
  {id:'carlinda',name:'Carlinda',section:'208',distanceFrom:3.25,distanceTo:5.4,documentLength:35,kind:'urban',approximate:true,sourceKey:'compiled320',basis:'PER compilado até o 4º aditivo, p. 149, tabela de perímetros: Carlinda, MT-208, km contratuais 3,25–5,40 (2,15 km). Projeção aproximada para a régua preservada do cadastro 113–149; não altera os equipamentos.'},
  {id:'alta-floresta',name:'Alta Floresta',section:'208',distanceFrom:30.7,distanceTo:35,documentLength:35,kind:'urban',approximate:true,basis:'3º aditivo de 2024: trecho urbano entre MT-010 e MT-325 B, distâncias 30,70–35,00. Projeção aproximada para o cadastro 113–149.'},
 ],
};
export const annexesFor=road=>road==='246'?[
 {id:'bso-246-1',name:'BSO 01 / SAU',plaza:'P2',kind:'facility',basis:'Base anexa à Praça 2, MT-343. Referência física confirmada no informativo da concessionária; usa a posição aproximada da praça no croqui.'},
 {id:'bso-246-2',name:'BSO 02 · Resgate',plaza:'P4',kind:'facility',basis:'BSO2 anexa à Praça 4, confirmada no informativo da concessionária de agosto/2024; identificação Resgate conforme referência do operador. Herda a posição aproximada da praça no croqui.'},
]:[];
export function placesForBoard(road,board){
 return (places[road]||[]).flatMap(item=>{
  let value={...item,...legalReferences[item.id],boundaryType:item.boundaryType||(item.kind==='urban'?'contractual':null)};
  if(item.section){
   const section=corridorSections(road).find(s=>s.id===item.section);
   value={...value,source:section.source,from:section.from+item.distanceFrom/item.documentLength*(section.to-section.from),to:section.from+item.distanceTo/item.documentLength*(section.to-section.from)};
  }
  const ranges=board.geometry.filter(s=>s.source===value.source&&(!value.sectionId||s.id===value.sectionId));
  if(value.kind==='urban')return ranges.flatMap(section=>{
   const from=Math.max(section.from,value.from),to=Math.min(section.to,value.to);if(to<=from)return [];
   const view=k=>board.integrated?section.offset+(k-section.from)/(section.to-section.from)*section.length:board.min+(k-section.from)/(section.to-section.from)*(board.max-board.min);
   return [{...value,id:value.id+'-'+section.id,start:view(from),end:view(to),anchor:view((from+to)/2)}];
  });
  const section=ranges.find(s=>value.at>=s.from&&value.at<=s.to);if(!section)return [];
  const fraction=(value.at-section.from)/(section.to-section.from);
  return [{...value,anchor:board.integrated?section.offset+fraction*section.length:board.min+fraction*(board.max-board.min)}];
 });
}
// The concession stays blue. The operator explicitly requested distinct road bands.
export const roadTone=(road,index)=>road==='246'?['#F2D879','#A7C2B0','#7294AE','#C6AC7F'][index%4]:road==='320'?['#7FA4B4','#B2BECD'][index%2]:'#A0CEBC';
export const pendingUrban=road=>({
 '100':['Alto Taquari','Alto Araguaia'],
 '246':['Jangada','Currupira','Barra do Bugres','Assari','Nova Olímpia','Tangará da Serra','Itanorte'],
 '320':['Nova Santa Helena','Colíder','Nova Canaã do Norte','Vila Del Rey','Carlinda','Alta Floresta'],
}[road]||[]);
export const accessNotice=road=>({
 '100':'Critério solicitado: perímetro legal municipal, incluindo expansão. Leis 1.549/2026 de Alto Taquari e 3.135/2013 de Alto Araguaia localizadas; delimitações legais em conferência. As faixas herdadas do PER são contratuais e não comprovam o perímetro legal atual.',
 '246':'Critério solicitado: perímetro legal municipal, incluindo expansão. As faixas herdadas do PER são contratuais. Jangada: o trecho urbano SRE fica antes do início concedido, mas não substitui os anexos da Lei 706/2019. Currupira: inconsistência no memorial publicado da Lei 2.159/2014. Rosário Oeste: Lei 1.162/2009 de expansão localizada, anexos em conferência. Itanorte: distrito e perímetro urbano são delimitações diferentes.',
 '320':'Critério solicitado: perímetro legal municipal, incluindo expansão. As faixas herdadas do PER são contratuais. Carlinda: plano diretor republicado em 2026; Nova Santa Helena: novo polígono na Lei 1.230/2026. A existência das normas não comprova automaticamente a projeção dos limites na régua cadastral.',
}[road]||'');
