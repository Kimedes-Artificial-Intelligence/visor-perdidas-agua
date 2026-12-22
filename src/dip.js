// ================= Vista Diputaciones =================
// Qué municipios incluye cada diputación y qué publica cada uno. Solo cuenta municipios con datos ya publicados: no calcula medias ni estima nada.
// Se declara antes de app.js; las funciones usan sus constantes cuando se llaman.
const isDip=p=>DIP.prov[p]&&(DIP.prov[p][0]==="D"||DIP.prov[p][0]==="F");
const DIP_NO={U:"Comunidad uniprovincial: no hay diputación, la comunidad autónoma asume sus funciones (LBRL, art. 40).",I:"Sin diputación: en las Illes Balears el gobierno de cada isla es su consell insular.",C:"Sin diputación: en Canarias el gobierno de cada isla es su cabildo.",A:"Ciudad autónoma: no hay diputación."};
const DIP_HI=30,DIP_SMALL=20000;
const dipCache={};
// Recuentos de una provincia
function dipStat(p){if(dipCache[p])return dipCache[p];const ids=UM_IDS.filter(id=>id.startsWith(p)),small=ids.filter(id=>MUD[id][1]<DIP_SMALL),has=ids.filter(id=>umLatest(id)),pop=a=>a.reduce((s,id)=>s+MUD[id][1],0);
  return dipCache[p]={ids,small,has,hi:has.filter(id=>umLatest(id).v>=DIP_HI),pop:pop(ids),popS:pop(small),
    fc:ids.filter(id=>umFc(id)!=null),est:ids.filter(id=>umRed(id)!=null)};}
const RAMP=i=>`var(--c${i})`;
const DIP_M={
  n:{b:"N.º de municipios",t:"Municipios de menos de 20.000 habitantes",v:p=>dipStat(p).small.length,bins:[75,125,175,225],f:v=>grp(v),u:"mun."},
  hi:{b:"Pérdidas altas",t:"Municipios con pérdidas publicadas del 30 % o más",v:p=>dipStat(p).has.length?dipStat(p).hi.length:null,bins:[10,25,50,100],f:v=>grp(v),u:"mun."},
  cov:{b:"Cobertura",t:"Municipios con dato de pérdidas publicado",v:p=>dipStat(p).has.length/dipStat(p).ids.length*100,bins:[20,40,60,80],f:v=>es(v,0)+" %",u:"%"}};
let dipM="n";
const dipBin=(v,b)=>RAMP(2+b.filter(x=>v>=x).length);
function dipFill(p){const m=DIP_M[dipM];if(!isDip(p))return "var(--nodata)";if(m.fill)return m.fill(p);const v=m.v(p);return v==null?"url(#hatchS)":dipBin(v,m.bins);}
const dipSel=()=>level==="dip"&&pinned.dip?pinned.dip.slice(0,2):null;
const dipName=p=>DIP.prov[p][1];
const DIP_PS=Object.keys(DIP.prov).filter(isDip);
// ---- mapa ----
const dipEls={};
function buildDip(){const L=$("#dipLayer");
  L.innerHTML=`<rect class="inset" x="${MUN.inset.frame[0]}" y="${MUN.inset.frame[1]}" width="${MUN.inset.frame[2]}" height="${MUN.inset.frame[3]}" pointer-events="none" style="fill:none"></rect><g transform="scale(.01)">`+Object.entries(MUN.pv).map(([p,d])=>`<path class="dp${isDip(p)?"":" no"}" d="${d}" data-p="${p}" tabindex="0" role="button" aria-label="${esc(dipName(p))}, ${grp(dipStat(p).ids.length)} municipios"></path>`).join("")+`<path class="ccm" d="${MUN.cc}"></path></g>`;
  L.querySelectorAll("[data-p]").forEach(e=>dipEls[e.dataset.p]=e);}
function paintDip(){const s=dipSel();for(const [p,e] of Object.entries(dipEls)){e.style.fill=dipFill(p);e.classList.toggle("open",p===s);e.classList.toggle("dimmed",!!s&&p!==s);}}
const muOn=()=>level==="mu"||(level==="dip"&&!!dipSel());
function dipBox(p){const b=dipEls[p].getBBox(),k=.01,pad=Math.max(b.width,b.height)*k*.08;let x=b.x*k-pad,y=b.y*k-pad,w=b.width*k+2*pad,h=b.height*k+2*pad;
  const r=MUN.vb[3]/MUN.vb[2];if(h/w<r){const H=w*r;y-=(H-h)/2;h=H;}else{const W=h/r;x-=(W-w)/2;w=W;}return clampVB([x,y,w,h]);}
// Abre una diputación (o uno de sus municipios); null vuelve al mapa de todas
function openDip(k,animate=true){const was=dipSel();pinned.dip=k;chosen.dip=!!k;hovered=null;hideTip();rankAll=false;const s=dipSel();muLayer.toggleAttribute("hidden",!s);muLayer.setAttribute("opacity",s?1:0);
  if(s!==was){const v=s?dipBox(s):MUN.vb.slice();if(animate)animVB(v,500);else{cancelAnimationFrame(anim);setVB(clampVB(v));}}
  paint();syncHash();if(k&&animate&&window.matchMedia("(max-width:900px)").matches)$("#panel").scrollIntoView({behavior:reduce()?"auto":"smooth",block:"start"});}
// ---- cabecera, leyenda, aviso ----
function dipHeader(){const s=dipSel();$("#segDIP").innerHTML=Object.entries(DIP_M).map(([k,m])=>`<button data-d="${k}" aria-pressed="${k===dipM}">${m.b}</button>`).join("");$("#segDIP").hidden=!!s;$("#segMG").hidden=!s;
  $("#maphead").textContent=s?`${dipStat(s).ids.length} municipios. Color: ${$(`#segMG [data-g="${colorBy}"]`).textContent.toLowerCase()}`:`${DIP_PS.length} diputaciones. Color: ${DIP_M[dipM].b.toLowerCase()}`;
  $("#avg").innerHTML=s?`<b>${esc(dipName(s))}</b>`:`<b>${DIP_PS.length}</b> diputaciones, <b>${grp(DIP_PS.reduce((a,p)=>a+dipStat(p).ids.length,0))}</b> municipios`;
  if(s)$("#crumbs").insertAdjacentHTML("beforeend",`<span class="sep">/</span><button aria-current="page">${esc(PROV[s][0])}</button>`);}
function dipLegend(){const m=DIP_M[dipM],b=m.bins;
  $("#legend").innerHTML=`<span class="t">${m.t}</span>`+(m.key?m.key():[`< ${b[0]}`,...b.slice(0,-1).map((x,i)=>`${x} a ${b[i+1]-1}`),`≥ ${b[b.length-1]}`].map((l,i)=>`<span><i style="background:${RAMP(i+2)}"></i>${l}${m.u==="%"?" %":""}</span>`).join("")+(dipM==="hi"?`<span><i style="background:repeating-linear-gradient(45deg,var(--surface) 0 3px,var(--line) 3px 4px)"></i>ningún municipio publica pérdidas</span>`:""))+`<span><i style="background:var(--nodata)"></i>sin diputación</span>`+(m.note?`<span class="srcnote">${m.note}</span>`:dipM==="hi"?`<span class="srcnote">Recuento del último dato publicado de cada municipio. Donde la cobertura es baja, un número pequeño no significa pocas pérdidas.</span>`:"");
  $("#hint").textContent="Toca una diputación para ver los municipios que incluye.";}
function dipTip(k){if(k.length>2){const l=level;level="mu";const h=tipFor(k);level=l;return h;}const s=dipStat(k),m=DIP_M[dipM];
  return `<b>${esc(dipName(k))}</b><span>${grp(s.ids.length)} municipios, ${grp(s.pop)} hab.</span>`+(isDip(k)?(m.tip?m.tip(k):`<span>${m.b}: ${m.v(k)==null?"sin dato":m.f(m.v(k))}</span>`):`<span class="tn">${DIP_NO[DIP.prov[k][0]]}</span>`);}
// ---- ficha ----
const DIP_BANDS=[[0,1000,"< 1.000 hab."],[1000,5000,"1.000 a 5.000"],[5000,20000,"5.000 a 20.000"],[20000,Infinity,"≥ 20.000"]];
const dBar=(l,n,max,col,v,click="")=>`<span>${l}</span><span class="bar"><span style="width:${(n/max*100).toFixed(1)}%;background:${col}"></span></span><span class="v">${v}</span>`;
function dipOps(s){const c={};for(const id of s.ids){const e=esd(id);if(!e)continue;const seen=new Set();for(const o of e.ops)if(!o.resp&&!seen.has(o.n)){seen.add(o.n);(c[o.n]??=[0,o.t,o.g])[0]++;}}
  // Los ayuntamientos que se gestionan solos no son un operador común a varios municipios
  return Object.entries(c).filter(([,x])=>x[0]>1).sort((a,b)=>b[1][0]-a[1][0]).slice(0,6);}
function panelDip(P,k,chip){
  if(!k)return panelDipAll(P);
  if(k.length>2){panelUM(P,k,chip);P.insertAdjacentHTML("afterbegin",`<button class="cta back" data-dip="${k.slice(0,2)}">← ${esc(dipName(k.slice(0,2)))}</button>`);return;}
  const s=dipStat(k),d=isDip(k),cc=umCC(s.ids[0]),n=s.ids.length;
  const bands=DIP_BANDS.map(([a,b,l])=>[l,s.ids.filter(id=>MUD[id][1]>=a&&MUD[id][1]<b).length]),mb=Math.max(...bands.map(b=>b[1]),1);
  let lo=0;const lb=MU_BINS.map(b=>{const a=lo;lo=b[0];return [b[2],s.has.filter(id=>{const v=umLatest(id).v;return v>=a&&v<b[0];}).length,b[1]];}),ml=Math.max(...lb.map(b=>b[1]),1);
  const ops=dipOps(s),fc=s.fc.filter(id=>umFc(id)>=DIP_HI).length,est=s.est.filter(id=>umRed(id)>=DIP_HI).length;
  P.innerHTML=`${dipSel()===k?`<button class="cta back" data-dip="">← Todas las diputaciones</button>`:""}<div class="ph"><div><h2>${esc(dipName(k))}</h2><span class="code">${esc(PROV[k][0]===ccName(cc)?PROV[k][0]:PROV[k][0]+", "+ccName(cc))}</span></div>${chip}</div>
  ${d?"":`<p class="note warn">${DIP_NO[DIP.prov[k][0]]}</p>`}
  <div class="trio"><div class="cur"><span class="k">Municipios</span><span class="x">${grp(n)}</span></div><div><span class="k">&lt; 20.000 hab.</span><span class="x">${grp(s.small.length)}</span></div><div><span class="k">Habitantes</span><span class="x">${grp(s.pop)}</span></div></div>
  ${typeof dipIntTop==="function"?dipIntTop(k):""}
  <div><h3>Qué incluye, por tamaño</h3><div class="cmp w">${bands.map(b=>dBar(b[0],b[1],mb,"var(--fg)",grp(b[1]))).join("")}</div>${d?`<p class="srcline">En los municipios de menos de 20.000 habitantes la diputación coordina el abastecimiento de agua (LBRL, art. 26.2).</p>`:""}</div>
  <div><h3>Pérdidas publicadas</h3>${s.has.length?`<div class="cmp w">${lb.map(b=>dBar(b[0],b[1],ml,b[2],grp(b[1]))).join("")}</div>`:""}<p class="srcline">${s.has.length?`${grp(s.has.length)} de ${grp(n)} municipios publican dato. Último valor de cada uno; según la fuente el indicador cambia.`:`Ningún municipio publica dato. ${esc(umReason0(s.ids[0]))}`}</p></div>
  ${typeof dipInt==="function"?dipInt(k,s):""}
  <div><h3>Quién gestiona el agua</h3>${gesSummary(s.ids,umGes)}</div>
  ${ops.length?`<div><h3>Operadores en más municipios</h3><dl class="ops2">${ops.map(([o,x])=>`<dt>${esc(o)}</dt><dd>${x[0]} mun.</dd>`).join("")}</dl></div>`:""}
  ${s.fc.length||s.est.length?`<div><h3>Estado de la red (EIEL)</h3><dl>${row("Con 30 % o más de fibrocemento",`${grp(fc)} de ${grp(s.fc.length)}`,"mun.")}${row("Con 30 % o más en estado malo o regular",`${grp(est)} de ${grp(s.est.length)}`,"mun.")}</dl></div>`:""}
  <div class="ctas"><button class="cta" data-dipcsv="${k}">Exportar municipios (CSV)</button></div>
  <p class="srcline">Fuentes: INE, padrón 1/1/2025; pérdidas y gestión, las de la ficha de cada municipio (ACA, operadores, EIEL, Govern IB, ESF, SINAC).</p>`;}
function panelDipAll(P){const A=DIP_PS.map(dipStat),sum=f=>A.reduce((a,s)=>a+f(s),0);
  P.innerHTML=`<div class="ph"><div><h2>Diputaciones</h2><span class="code">38 de régimen común y 3 forales</span></div></div>
  <div class="trio"><div class="cur"><span class="k">Municipios</span><span class="x">${grp(sum(s=>s.ids.length))}</span></div><div><span class="k">&lt; 20.000 hab.</span><span class="x">${grp(sum(s=>s.small.length))}</span></div><div><span class="k">Pierden ≥ 30 %</span><span class="x">${grp(sum(s=>s.hi.length))}</span></div></div>
  ${typeof dipIntAll==="function"?dipIntAll():`<p class="note">Una diputación reúne a todos los municipios de su provincia y coordina el abastecimiento de agua en los de menos de 20.000 habitantes (LBRL, art. 26.2). Elige una para ver cuáles son, qué pérdidas publican y quién gestiona su agua.</p>`}
  <p class="srcline">Fuera del recuento: las seis comunidades uniprovinciales, Illes Balears, Canarias, Ceuta y Melilla, que no tienen diputación.</p>`;}
// ---- ranking ----
function rankDip(R){const s=dipSel();R.classList.remove("txt");
  if(s){const Lr=RANK_LAYER[colorBy],ids=dipStat(s).ids.slice().sort((a,b)=>{const h=LAYER[colorBy].has,x=h(a),y=h(b);return x!==y?(x?-1:1):x?Lr.v(b)-Lr.v(a)||MUD[b][1]-MUD[a][1]:MUD[b][1]-MUD[a][1];}),max=Math.max(...ids.filter(LAYER[colorBy].has).map(Lr.v),1);
    $("#rankTitle").textContent=`${dipName(s)}: sus municipios`;$("#rankNote").textContent=`${grp(ids.length)} municipios, orden: ${$(`#segMG [data-g="${colorBy}"]`).textContent.toLowerCase()}`;
    const LIM=40,show=rankAll?ids:ids.slice(0,LIM);
    R.innerHTML=show.map((id,i)=>{const h=LAYER[colorBy].has(id);return rankRow(id,String(i+1).padStart(2,"0"),MUD[id][0],h?Lr.v(id):null,max,null,h?umFill(id):"",h?Lr.fmt(id):null,h?Lr.extra(id):"");}).join("");
    if(ids.length>LIM){$("#rankMore").hidden=false;$("#moreBtn").textContent=rankAll?"Ver menos":`Ver los ${ids.length}`;}return;}
  const m=DIP_M[dipM],v=m.v;R.classList.toggle("txt",!!m.rf);const ps=DIP_PS.slice().sort((a,b)=>(v(b)??-1)-(v(a)??-1)||dipStat(b).small.length-dipStat(a).small.length),max=Math.max(...ps.map(p=>v(p)??0),1);
  $("#rankTitle").textContent=m.t;$("#rankNote").textContent=`${ps.length} diputaciones`;
  R.innerHTML=ps.map((p,i)=>rankRow(p,String(i+1).padStart(2,"0"),PROV[p][0],v(p),max,null,dipFill(p),m.rf?()=>m.rf(p):m.f)).join("");}
document.addEventListener("click",e=>{const b=e.target.closest("[data-dip],[data-dipcsv],#segDIP [data-d]");if(!b)return;
  if(b.dataset.dipcsv)return exportCsv(dipStat(b.dataset.dipcsv).ids,"municipios_"+opNorm(PROV[b.dataset.dipcsv][0]).toLowerCase().replace(/ /g,"_"));
  if(b.dataset.d){dipM=b.dataset.d;paint();return;}
  if(level!=="dip"){pinned.dip=b.dataset.dip||null;chosen.dip=!!pinned.dip;setLevel("dip",true,pinned.dip?dipBox(dipSel2(pinned.dip)):null);}else openDip(b.dataset.dip||null);});
const dipSel2=k=>k.slice(0,2);
