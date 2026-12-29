const CASES={
 sonne:{n:"Sonne, Einspeisung",pv:[3300,2900],batt:2400,soc:64,grid:-2450,wp:420,heat:1500,mode:"Heizung",wall:0,cons:[["Waschmaschine",310],["Schreibtisch",120],["TV",85]],other:95,out:9.4,today:[18.6,.92,.81,2.1,6.4,.57]},
 winter:{n:"Winterabend, Netzbezug",pv:[0,0],batt:0,soc:5,grid:1980,wp:1150,heat:3400,mode:"Heizung",wall:0,cons:[["TV",140],["Schreibtisch",95],["Trockner",0]],other:180,out:-1.2,today:[1.4,1,.05,31.2,0,8.47]},
 akku:{n:"Speicher entlädt",pv:[0,0],batt:-870,soc:58,grid:0,wp:380,heat:1450,mode:"Warmwasser",wall:0,cons:[["TV",130],["Licht",70],["Schreibtisch",60]],other:90,out:6.1,today:[14.2,.88,.74,3.8,1.7,1.03]},
 ausfall:{n:"Stromausfall",off:1,pv:[520,380],batt:-650,soc:47,grid:0,wp:900,heat:3000,mode:"Heizung",wall:0,cons:[["Kühlschrank",110],["Homelab",95],["Licht",60]],other:150,out:3.0,today:[4.9,1,.62,3.1,0,.84]},
 fehlt:{n:"Störung, Werte fehlen",bad:1,pv:null,batt:null,soc:null,grid:1240,wp:0,heat:0,mode:"Störung",wall:0,cons:[["Trockner",640],["TV",90],["Schreibtisch",80]],other:130,out:4.2,today:[null,null,null,12.6,0,3.42]}
};
// Vorschau: Wärmepumpe umschalten. Die Mehr- oder Minderleistung trägt das Netz, im Insel- und Speicherbetrieb der Speicher.
const WPM={auto:["WP wie Situation"],aus:["WP aus",0,0,"Aus"],heiz:["WP Heizung",900,3150,"Heizung"],ww:["WP Warmwasser",1400,3900,"Warmwasser"]};
let wpm="auto";
function withWP(c){if(wpm==="auto"||c.bad)return c;const[,w,h,m]=WPM[wpm],d=w-c.wp,o={...c,wp:w,heat:h,mode:m};if(c.off||c.batt<-5)o.batt=c.batt-d;else o.grid=c.grid+d;
 if(o.batt>0&&c.batt<0){if(!c.off)o.grid-=o.batt,o.batt=0}return o}
// Vorschau: Wallbox umschalten. Fürs Laden wird zuerst der Überschuss genommen, dann lädt der Speicher weniger, den Rest liefert das Netz.
const WBM={frei:["Wallbox frei",0],steckt:["Auto angesteckt",0,54],pv:["Auto lädt 4,2 kW",4200,54],voll:["Auto lädt 11 kW",10900,62]};
let wbm="frei";
function withWB(c){const[,w,soc]=WBM[wbm];if(c.off||c.bad)return{...c,car:null};const o={...c,wall:w,car:soc??null};if(!w)return o;o.grid=c.grid+w;if(o.grid>0&&c.batt>0){const d=Math.min(o.grid,c.batt);o.grid-=d;o.batt=c.batt-d}return o}
const MIN=5,CAP=15,$=id=>document.getElementById(id);
const f=(v,d=0)=>v==null?"–":v.toLocaleString("de-DE",{minimumFractionDigits:d,maximumFractionDigits:d}).replace("-","−");
const num=w=>w==null?["–","W"]:Math.abs(w)>=1000?[f(Math.abs(w)/1000,1),"kW"]:[f(Math.abs(w)),"W"];
const p=w=>{const[a,b]=num(w);return`${a}<small> ${b}</small>`},t=w=>num(w).join(" ");
function calc(c){const pv=c.pv?c.pv[0]+c.pv[1]:null,ac=pv==null?null:pv-c.batt,house=pv==null?null:c.grid+ac;
 const known=c.wp+c.wall+c.other+c.cons.reduce((a,x)=>a+x[1],0),rest=house==null?null:Math.max(0,house-known);
 const run=c.soc==null||!house?null:Math.max(0,(c.soc-MIN)/100*CAP/(house/1000)),use=c.soc==null?null:Math.max(0,(c.soc-MIN)/100*CAP);
 const net=Math.max(0,c.grid),bat=Math.max(0,-(c.batt||0)),sun=house==null?0:Math.max(0,house-net-bat);
 const txt=c.off?(c.batt>=0?"Inselbetrieb: PV versorgt das Haus":"Inselbetrieb: PV und Speicher versorgen das Haus"):c.bad?"Wechselrichter-Werte fehlen, Netz und Verbraucher laufen weiter":c.grid<0?`Sonne deckt das Haus, ${t(c.grid)} gehen ins Netz`:c.grid>0?`${t(c.grid)} kommen aus dem Netz`:c.batt<-5?"Speicher versorgt das Haus":c.wall?"Sonne versorgt Haus und Auto":"Sonne versorgt das Haus";
 return{pv,ac,house,rest,run,use,src:[["pv",sun],["batt",bat],["grid",net]],txt,state:c.off?"Stromausfall":c.bad?"2 Störungen":"Alles in Ordnung",ok:!c.off&&!c.bad,
  aus:!c.bad&&!(c.wp>20),hz:c.mode==="Heizung"&&!c.bad,ww:c.mode==="Warmwasser",cop:c.wp?c.heat/c.wp:null,cons:[["Wallbox",c.wall],...c.cons,["Weitere (9)",c.other],["Nicht erfasst",rest]],
  reserve:run==null?"Reserve unbekannt":run<.1?"Keine Reserve":`Speicher allein reicht ≈ ${f(run,run<10?1:0)} h`}}
const TODAY=c=>[["PV",f(c.today[0],1)+" kWh"],["Eigenverbrauch",c.today[1]==null?"–":f(c.today[1]*100)+" %"],["Autarkie",c.today[2]==null?"–":f(c.today[2]*100)+" %"],["Bezug",f(c.today[3],1)+" kWh"],["Einspeisung",f(c.today[4],1)+" kWh"],["Kosten",f(c.today[5],2)+" €"]];
let cur=CASES[location.hash.slice(1)]?location.hash.slice(1):"sonne",K=1;
const V=[["1 Kästen","cards.html"],["2 Technikwand","wall.html"],["Wärmepumpe im Detail","heat-pump.html"],["Smartphone","phone.html"],["Wallbox im Detail","wallbox.html"]];
document.querySelector(".proto").innerHTML=V.map((v,i)=>`<a href="${v[1]}" ${location.pathname.endsWith(v[1])?'aria-current="page"':""}>${v[0]}</a>`).join("")+`<span class="sep"></span>`+Object.entries(CASES).map(([k,c])=>`<button data-c="${k}">${c.n}</button>`).join("")+`<span class="sep"></span>`+Object.entries(WPM).map(([k,v])=>`<button data-w="${k}">${v[0]}</button>`).join("")+`<span class="sep"></span>`+Object.entries(WBM).map(([k,v])=>`<button data-b="${k}">${v[0]}</button>`).join("");
function pick(k){cur=k;history.replaceState(null,"","#"+k);document.querySelectorAll("[data-c]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.c===cur));document.querySelectorAll(".proto a").forEach((a,i)=>a.href=V[i][1]+(i<2?"#"+k:""));document.querySelectorAll("[data-w]").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.w===wpm);b.disabled=!!CASES[k].bad});document.querySelectorAll("[data-b]").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.b===wbm);b.disabled=!!(CASES[k].bad||CASES[k].off)});render()}
document.querySelector(".proto").addEventListener("click",e=>{const b=e.target.closest("[data-c]");if(b)pick(b.dataset.c);const w=e.target.closest("[data-w]");if(w){wpm=w.dataset.w;pick(cur)}const q=e.target.closest("[data-b]");if(q){wbm=q.dataset.b;pick(cur)}});
function fit(){const w=$("wrap"),s=$("stage");K=Math.min(w.clientWidth/1600,w.clientHeight/900);s.style.transform=`scale(${K})`;s.style.left=(w.clientWidth-1600*K)/2+"px";s.style.top=(w.clientHeight-900*K)/2+"px";if(window.onfit)onfit()}
new ResizeObserver(fit).observe($("wrap"));
