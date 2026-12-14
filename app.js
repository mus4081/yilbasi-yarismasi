"use strict";
const $ = id => document.getElementById(id);
const adres = VERITABANI_ADRESI.trim().replace(/\/+$/,"");
const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;
const RENKLER = ["#ff3b47","#2f8bff","#2fe06a"];

let testId = "ana", test = {baslik:"Yılbaşı Yarışması", sorular:SORULAR}, testHazir = true;
let oyuncu = "", cevaplar = [], aktif = 0, benimId = null, benimPuan = null, zamanlayici = null, bekleyen = null;
let bekleyenDilek = null, dilekDurumu = "";

/* ---------- Tarayıcıda saklananlar ---------- */
function oku(ad){ try{ return JSON.parse(localStorage.getItem(ad)) || {}; }catch(e){ return {}; } }
function sakla(ad,deger){ try{ localStorage.setItem(ad, JSON.stringify(deger)); }catch(e){} }
const skorAnahtarlari = oku("yb-skorlarim"), testAnahtarlari = oku("yb-testlerim"), demoVeri = oku("yb-demo");
const simdi = () => adres ? {".sv":"timestamp"} : Date.now();   // gerçek veritabanında saati sunucu yazar
let dilegim = oku("yb-dilegim");
if(adres && VERI_SORUMLUSU.startsWith("[")) console.warn("ayarlar.js içindeki gizlilik bilgileri hâlâ boş.");
const rastgele = bayt => Array.from(crypto.getRandomValues(new Uint8Array(bayt)), b=>b.toString(16).padStart(2,"0")).join("");

/* ---------- Veritabanı ---------- */
async function getir(yol, sorgu=""){
  if(!adres) return yol.split("/").reduce((o,k)=>o?.[k], demoVeri) ?? null;
  let c = await fetch(`${adres}/${yol}.json${sorgu}`, {cache:"no-store", referrerPolicy:"no-referrer"});
  if(!c.ok && sorgu) c = await fetch(`${adres}/${yol}.json`, {cache:"no-store", referrerPolicy:"no-referrer"});   // kurallar henüz güncellenmediyse
  if(!c.ok) throw new Error(c.status);
  return c.json();
}
async function yaz(degisiklikler){   // hepsi birlikte yazılır; null = sil
  if(!adres){
    for(const [yol,deger] of Object.entries(degisiklikler)){
      const parcalar = yol.split("/"), son = parcalar.pop();
      const hedef = parcalar.reduce((o,k)=>o[k] ??= {}, demoVeri);
      if(deger===null) delete hedef[son]; else hedef[son] = deger;
    }
    sakla("yb-demo", demoVeri); return;
  }
  const c = await fetch(`${adres}/.json`, {method:"PATCH", body:JSON.stringify(degisiklikler), referrerPolicy:"no-referrer"});
  if(!c.ok) throw new Error(c.status);
}

/* ---------- LED sargısı ---------- */
function ledSar(buton){
  buton.querySelector("svg")?.remove();
  const w = buton.offsetWidth + 16, h = buton.offsetHeight + 16;
  if(w <= 16) return;
  const cevre = 2*(w+h), adet = Math.round(cevre/30);
  const nokta = d => d<w ? [d,0] : d<w+h ? [w,d-w] : d<2*w+h ? [w-(d-w-h),h] : [0,h-(d-2*w-h)];
  let yol = "M0 0"; const gr = [[],[],[]];
  for(let i=0;i<adet;i++){
    const [x,y] = nokta((i+.5)*cevre/adet), [sx,sy] = nokta(((i+1)*cevre/adet)%cevre);
    yol += ` Q${x + (i%2?5:-5)} ${y + (i%2?-5:5)} ${sx} ${sy}`;
    gr[i%3].push(`<ellipse cx="${x}" cy="${y}" rx="5" ry="6"/>`);
  }
  const ledler = gr.map((g,k)=>`<g class="led" fill="${RENKLER[k]}" style="animation-delay:${k*.4}s">${g.join("")}</g>`).join("");
  buton.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="tel" d="${yol}"/>${ledler}</svg>`);
}

/* ---------- Kasaba resmi ---------- */
function isiklar(noktalar){
  return [0,1,2].map(k=>`<g class="led" fill="${RENKLER[k]}" style="animation-delay:${k*.4}s">${noktalar.filter((_,i)=>i%3===k).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" opacity=".25"/><circle cx="${x}" cy="${y}" r="4"/>`).join("")}</g>`).join("");
}
function dizi(x1,y1,x2,y2,n){ return Array.from({length:n},(_,i)=>[x1+(x2-x1)*i/(n-1), y1+(y2-y1)*i/(n-1)]); }
function ev(x,y,w,h,renk){
  const tx = x+w/2, ty = y-h*.55;
  const pencere = px => `<rect x="${px}" y="${y+18}" width="26" height="26" rx="3" fill="#ffd978" stroke="#fff" stroke-width="3"/><path d="M${px+13} ${y+18}v26M${px} ${y+31}h26" stroke="#8a5a2b" stroke-width="2"/>`;
  return `<rect x="${x+w*.7}" y="${ty+8}" width="16" height="36" fill="#7b3f35"/><rect x="${x+w*.7-3}" y="${ty+3}" width="22" height="9" rx="4" fill="#fff"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${renk}"/>
  <path d="M${x-14} ${y+4}L${tx} ${ty}L${x+w+14} ${y+4}Z" fill="#5a3140"/>
  <path d="M${x-18} ${y+4}L${tx} ${ty-7}L${x+w+18} ${y+4}q-12 12-24 0L${tx} ${ty+16}L${x+6} ${y+4}q-12 12-24 0Z" fill="#fff"/>
  ${pencere(x+10)}${pencere(x+w-36)}
  <rect x="${tx-13}" y="${y+h-40}" width="26" height="40" rx="12" fill="#4a2a1c"/>
  <circle cx="${tx}" cy="${y+h-26}" r="8" fill="none" stroke="#2f9d4c" stroke-width="5"/><circle cx="${tx}" cy="${y+h-18}" r="3" fill="#ff3b47"/>
  ${isiklar([...dizi(x-8,y+10,tx,ty+22,6), ...dizi(tx,ty+22,x+w+8,y+10,6).slice(1)])}`;
}
function camDali(cx,ust,alt,yari){
  return `<path d="M${cx} ${ust}L${cx+yari} ${alt}Q${cx} ${alt+18} ${cx-yari} ${alt}Z" fill="#17663a"/>
  <path d="M${cx} ${ust}L${cx+yari*.4} ${ust+(alt-ust)*.4}q-${yari*.2} 8 -${yari*.4} -2q-${yari*.2} 14 -${yari*.4} 0Z" fill="#fff"/>`;
}
/* ---------- Noel Baba ve hayvanlar ---------- */
const yer = (x,y,olcek,cizim) => `<g transform="translate(${x} ${y}) scale(${olcek})">${cizim}</g>`;
const GEYIK = `<path d="M-18 -2v22M-8 0v20M10 0v20M20 -2v22" stroke="#6b4226" stroke-width="5" stroke-linecap="round"/>
  <ellipse cy="-8" rx="28" ry="15" fill="#9a6535"/><circle cx="-28" cy="-14" r="5" fill="#fff"/>
  <path d="M18 -12L30 -36" stroke="#9a6535" stroke-width="12" stroke-linecap="round"/>
  <ellipse cx="35" cy="-40" rx="14" ry="10" fill="#9a6535"/><circle cx="48" cy="-39" r="4" fill="#3a2316"/><circle cx="37" cy="-43" r="2" fill="#111"/>
  <path d="M30 -48l-6-18m3 8l-10-4M36 -49l6-18m-3 9l11-5" stroke="#e2c08d" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <path d="M20 -22q8 8 18 -2" stroke="#d62f3a" stroke-width="4" fill="none"/><circle cx="30" cy="-17" r="3.5" fill="#ffd45c"/>`;
const NOEL = `<rect x="-17" y="10" width="13" height="16" rx="4" fill="#222"/><rect x="4" y="10" width="13" height="16" rx="4" fill="#222"/>
  <circle cx="-31" cy="-12" r="15" fill="#8a5a2b"/><path d="M-36 -26q5-8 12 0" stroke="#ffd45c" stroke-width="4" fill="none"/>
  <path d="M-24 16Q-22 -30 0 -30T24 16Z" fill="#d62f3a"/><rect x="-23" y="-3" width="46" height="8" fill="#222"/><rect x="-6" y="-5" width="12" height="12" rx="2" fill="none" stroke="#ffd45c" stroke-width="3"/>
  <rect x="-25" y="12" width="50" height="7" rx="3" fill="#fff"/>
  <g class="elsalla"><path d="M14 -20L32 -42" stroke="#d62f3a" stroke-width="11" stroke-linecap="round"/><circle cx="34" cy="-46" r="7" fill="#17663a"/></g>
  <circle cy="-40" r="14" fill="#f6c7a4"/>
  <path d="M-15 -40q-3 28 15 28t15-28q-7 9-15 5q-8 4-15-5Z" fill="#fff"/>
  <circle cx="-5" cy="-43" r="2" fill="#222"/><circle cx="5" cy="-43" r="2" fill="#222"/><circle cy="-37" r="3.5" fill="#ee8a7a"/>
  <path d="M-15 -49Q-4 -80 24 -62L15 -49Z" fill="#d62f3a"/><rect x="-17" y="-53" width="34" height="8" rx="4" fill="#fff"/><circle cx="25" cy="-61" r="6" fill="#fff"/>`;
const PENGUEN = `<ellipse cy="-4" rx="17" ry="24" fill="#1d2433"/><ellipse cy="2" rx="11" ry="17" fill="#fff"/>
  <path d="M-15 -8q-10 10-6 18M15 -8q10 10 6 18" stroke="#1d2433" stroke-width="6" fill="none" stroke-linecap="round"/>
  <circle cx="-5" cy="-16" r="3.5" fill="#fff"/><circle cx="5" cy="-16" r="3.5" fill="#fff"/><circle cx="-5" cy="-16" r="1.8" fill="#111"/><circle cx="5" cy="-16" r="1.8" fill="#111"/>
  <path d="M-5 -11h10L0 -4Z" fill="#ff9a2a"/><ellipse cx="-8" cy="20" rx="7" ry="3.5" fill="#ff9a2a"/><ellipse cx="8" cy="20" rx="7" ry="3.5" fill="#ff9a2a"/>
  <path d="M-13 -2q13 7 26 0" stroke="#2fb36a" stroke-width="5" fill="none"/>`;
const TAVSAN = `<ellipse cx="-6" cy="-30" rx="4" ry="14" fill="#fff" stroke="#b8c8e6" stroke-width="2"/><ellipse cx="6" cy="-30" rx="4" ry="14" fill="#fff" stroke="#b8c8e6" stroke-width="2"/>
  <ellipse cy="4" rx="16" ry="14" fill="#fff" stroke="#b8c8e6" stroke-width="2"/><circle cy="-13" r="11" fill="#fff" stroke="#b8c8e6" stroke-width="2"/>
  <circle cx="-4" cy="-15" r="1.8" fill="#222"/><circle cx="4" cy="-15" r="1.8" fill="#222"/><circle cy="-10" r="2.2" fill="#ff8fab"/>`;
function misafirler(){
  const kizak = `<path d="M-30 -2h34q8 0 12-10M-26 12h46q10 0 8-10" stroke="#ffd45c" stroke-width="3" fill="none"/>
    <path d="M-36 -22q0 26 20 26h26q6 0 8-16Z" fill="#a3141f"/><circle cx="-30" cy="-22" r="13" fill="#8a5a2b"/>`;
  const ucan = `<path d="M10 -12Q70 6 150 -8" stroke="#ffd45c" stroke-width="2" fill="none"/>
    ${yer(0,0,1,kizak)}${yer(-4,-6,.62,NOEL)}${yer(72,0,.7,GEYIK)}${yer(140,-6,.7,GEYIK)}`;
  return `<g class="ucan" aria-hidden="true">${ucan}</g>
    ${yer(268,452,.85,GEYIK)}${yer(352,452,.9,NOEL)}${yer(628,455,.9,PENGUEN)}${yer(676,462,.75,TAVSAN)}
    ${yer(105,458,.75,GEYIK)}${yer(790,458,.8,PENGUEN)}${yer(826,464,.6,PENGUEN)}${yer(200,464,.7,TAVSAN)}`;
}

/* ---------- Küçük çamlar ve kalabalık kasaba ---------- */
const cam = (x,y,o) => yer(x,y,o,`<rect x="-6" y="0" width="12" height="16" fill="#6b4226"/>${camDali(0,-48,2,32)}${camDali(0,-74,-24,24)}`);
function arkaSira(){
  const renk = ["#8a4f86","#2f6f8f","#c98a3a","#3f7d5a","#b4483f"];
  let s = "";
  for(let i=0, x=-760; x<1680; x+=128, i++){
    if(x>300 && x<540) continue;
    s += yer(x, 238 + (i%3)*12, .62, ev(0,0,96,86,renk[i%5])) + cam(x+88, 292 + (i%2)*14, .8);
  }
  return s;
}
function yanMahalle(){
  const renk = ["#2f6f8f","#c98a3a","#8a4f86","#3f7d5a"];
  let s = "";
  [-690,-545,-400,-258,-125,915,1058,1200,1345,1490].forEach((x,i)=>{
    s += ev(x, 330 + (i%2)*20, 98, 90, renk[i%4]) + cam(x+122, 418, 1)
       + yer(x+55, 462, .75, [GEYIK,PENGUEN,TAVSAN][i%3]);
  });
  return s + cam(18,452,.7) + cam(868,452,.75) + cam(300,420,.65) + cam(600,418,.65)
           + yer(45,466,.65,PENGUEN) + yer(160,466,.6,PENGUEN) + yer(735,462,.75,GEYIK) + yer(880,468,.65,TAVSAN);
}
// Sol altta kamp ateşinin çevresinde oturan insanlar (geniş ekranda)
function kampAtesi(){
  const kisi = ([x,y,mont,bere,arkadan]) => yer(x,y,1,`
    <ellipse cy="27" rx="30" ry="6" fill="#9fb6dc" opacity=".6"/>
    <rect x="-24" y="14" width="48" height="13" rx="6" fill="#7a4a26"/>
    ${arkadan ? "" : `<path d="M-14 14l-8 12M14 14l8 12" stroke="#2b3550" stroke-width="10" stroke-linecap="round"/>`}
    <path d="M-17 18Q-18 -18 0 -18T17 18Z" fill="${mont}"/>
    <circle cy="-27" r="12" fill="${arkadan ? "#5a3a26" : "#f6c7a4"}"/>
    ${arkadan ? "" : `<circle cx="-4" cy="-27" r="1.7" fill="#222"/><circle cx="4" cy="-27" r="1.7" fill="#222"/><path d="M-4 -22q4 4 8 0" stroke="#8a3b2e" stroke-width="1.6" fill="none"/>
      <path d="M-13 -4Q0 12 13 -4" stroke="${mont}" stroke-width="7" fill="none" stroke-linecap="round"/>`}
    <path d="M-12 -31Q-11 -46 0 -46T12 -31Z" fill="${bere}"/><rect x="-13" y="-34" width="26" height="6" rx="3" fill="#fff"/><circle cy="-47" r="4" fill="#fff"/>
    <path d="M-10 -16q10 6 20 0" stroke="${bere}" stroke-width="5" fill="none"/>`);
  const arkada = [[140,112,"#2f6f8f","#d62f3a"],[210,100,"#8a4f86","#1f9d4c"],[280,112,"#c98a3a","#1d63e0"],[88,154,"#b4483f","#ffb02e"],[332,154,"#3f7d5a","#d62f3a"]];
  const onde = [[140,206,"#1d63e0","#ffb02e",true],[280,206,"#d62f3a","#1f9d4c",true]];
  const ates = `<circle cx="210" cy="170" r="75" fill="url(#kor)"/>
    <path d="M178 190l62-16M180 174l62 16" stroke="#6b4226" stroke-width="12" stroke-linecap="round"/>
    <g class="alev"><path d="M210 112Q246 154 232 176Q222 190 208 188Q184 186 186 164Q188 150 198 142Q198 156 206 158Q198 134 210 112Z" fill="#ff7a1a"/>
    <path d="M211 144Q230 168 220 180Q212 188 203 182Q194 172 205 160Q209 154 211 144Z" fill="#ffd45c"/></g>`;
  $("girisFormu").insertAdjacentHTML("afterbegin", `<svg class="yan sol" viewBox="0 0 420 250" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
    <defs><radialGradient id="kor"><stop offset="0" stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>
    ${arkada.map(kisi).join("")}${ates}${onde.map(kisi).join("")}</svg>`);
}

function kasabaCiz(){
  const yildizlar = Array.from({length:60},(_,i)=>`<circle cx="${(i*137)%900}" cy="${(i*71)%240}" r="${i%3?1:1.8}" fill="#fff" opacity=".8"/>`).join("");
  $("kasaba").innerHTML = `<svg viewBox="0 60 900 430" role="img" aria-label="Karlar altında süslü evleri ve yılbaşı ağacı olan küçük bir kasaba">
  ${yildizlar}
  <circle cx="576" cy="132" r="28" fill="#fdf3c4"/><circle cx="589" cy="124" r="24" fill="#14284f"/>
  <path d="M-1500 340H0Q170 250 360 330T700 310T900 300H2400V500H-1500Z" fill="#9fb6dc"/>
  ${arkaSira()}
  <path d="M-1500 390H0Q220 350 450 385T900 375H2400V500H-1500Z" fill="#cfdcf2"/>
  ${ev(30,320,110,100,"#b4483f")}${ev(175,345,100,90,"#2f6f8f")}${ev(292,300,78,80,"#c98a3a")}
  ${ev(530,300,78,80,"#3f7d5a")}${ev(630,345,105,90,"#8a4f86")}${ev(770,320,100,100,"#b4483f")}
  <path d="M-1500 440H0Q250 415 450 440T900 430H2400V800H-1500Z" fill="#e8f0fc"/>
  <rect x="436" y="405" width="28" height="42" fill="#6b4226"/>
  ${camDali(450,230,415,105)}${camDali(450,175,335,82)}${camDali(450,120,255,60)}
  ${isiklar([...dizi(418,215,478,238,6), ...dizi(390,285,505,318,9), ...dizi(365,360,530,402,12)])}
  <path d="M450 88l9 21 23 2-17 15 5 23-20-12-20 12 5-23-17-15 23-2Z" fill="#ffd45c" style="filter:drop-shadow(0 0 10px #ffd45c)"/>
  <rect x="385" y="425" width="30" height="26" fill="#d62f3a"/><path d="M400 425v26" stroke="#ffd45c" stroke-width="6"/>
  <rect x="482" y="430" width="34" height="22" fill="#1d63e0"/><path d="M499 430v22" stroke="#fff" stroke-width="6"/>
  <g transform="translate(565 430)"><circle r="22" fill="#fff"/><circle cy="-30" r="15" fill="#fff"/><path d="M0-30l18 4-18 3Z" fill="#ff8a2a"/><circle cx="-5" cy="-35" r="2" fill="#222"/><circle cx="6" cy="-35" r="2" fill="#222"/><rect x="-11" y="-58" width="22" height="16" fill="#222"/><rect x="-18" y="-45" width="36" height="5" fill="#222"/><path d="M-13-18h26" stroke="#d62f3a" stroke-width="6"/></g>
  ${yanMahalle()}
  ${misafirler()}
  </svg>`;
  kasabaSigdir();
}
// Geniş ekranda resmin tamamı görünür, dar ekranda ağaca yakınlaşır
function kasabaSigdir(){
  const k = $("kasaba");
  if(k.clientWidth) k.firstElementChild.setAttribute("preserveAspectRatio", "xMidYMax " + (k.clientWidth/k.clientHeight > 900/430 ? "meet" : "slice"));
}

/* ---------- Ekran geçişi ---------- */
function goster(id){
  for(const e of ["giris","sorular","sonuc","olustur"]) $(e).hidden = e!==id;
  if(id!=="sonuc"){ clearInterval(zamanlayici); zamanlayici = null; }
  window.scrollTo(0,0);
  if(id==="giris"){ girisHazirla(); ledSar($("basla")); kasabaSigdir(); }
  if(id==="sorular") ledSar($("bitir"));
}

/* ---------- Linkteki testi aç ---------- */
function gecerliTest(t){
  return t && typeof t.baslik==="string" && Array.isArray(t.sorular) && t.sorular.length===10 &&
    t.sorular.every(s => s && typeof s.soru==="string" && Array.isArray(s.siklar) && s.siklar.length===4 && [0,1,2,3].includes(s.dogru));
}
let istekNo = 0;
async function testiAc(){
  const no = ++istekNo;
  const id = location.hash.match(/^#t=([a-f0-9]{24})$/)?.[1];
  testId = id || "ana"; testHazir = !id; benimId = null; benimPuan = null; bekleyen = null;
  test = {baslik: id ? "Test yükleniyor…" : "Yılbaşı Yarışması", sorular:SORULAR};
  goster("giris");
  if(!id){ devamEt(); return; }
  try{
    const t = await getir("testler/"+id);
    if(no!==istekNo) return;
    if(!gecerliTest(t)){ test = {baslik:"Test bulunamadı", sorular:SORULAR}; goster("giris"); $("uyari").textContent = "Bu test silinmiş ya da link eksik."; return; }
    test = t; testHazir = true; goster("giris"); devamEt();
  }catch(e){
    if(no===istekNo) $("uyari").textContent = "Test yüklenemedi. İnternetini kontrol edip sayfayı yenile.";
  }
}
function girisHazirla(){
  $("baslik").textContent = test.baslik;
  $("anaTest").hidden = testId==="ana";
  $("basla").disabled = !testHazir;
  $("uyari").textContent = "";
  const eklendi = !!skorAnahtarlari[testId];
  $("onay").checked = false; $("onay").disabled = eklendi;
  $("onayNot").hidden = !eklendi;
  $("bildir").hidden = testId==="ana" || !ILETISIM.includes("@");
  $("bildir").href = "mailto:" + ILETISIM + "?subject=" + encodeURIComponent("Test bildirimi " + testId);
  $("onay").closest("label").style.opacity = eklendi ? .6 : 1;
}

/* ---------- Yarım kalan testi saklama ---------- */
const ILERLEME = "yb-ilerleme";
function ilerlemeKaydet(){
  if(!oyuncu || $("sorular").hidden) return;
  sakla(ILERLEME, {testId, oyuncu, cevaplar, aktif, ekle:agacaEklensin, dilek:$("dilek").value, dilekOnay:$("dilekOnay").checked, z:Date.now()});
}
function ilerlemeSil(){ try{ localStorage.removeItem(ILERLEME); }catch(e){} }
function devamEt(){
  const k = oku(ILERLEME);
  if(k.testId!==testId || typeof k.oyuncu!=="string" || !Array.isArray(k.cevaplar) || k.cevaplar.length!==test.sorular.length || !(Date.now()-k.z < 2*86400000)) return;
  if(!k.cevaplar.every((c,i)=> c===null || (test.sorular[i].dogru==="yazi" ? typeof c==="string" : [0,1,2,3].includes(c)))) return;
  oyuncu = k.oyuncu; cevaplar = k.cevaplar; aktif = Math.min(Math.max(+k.aktif||0,0), test.sorular.length); agacaEklensin = !!k.ekle;
  benimId = null; benimPuan = null; bekleyen = null; bekleyenDilek = null; dilekDurumu = "";
  $("dilek").value = String(k.dilek||"").slice(0,500); $("dilekOnay").checked = !!k.dilekOnay;
  $("bitir").dataset.onay = "";
  goster("sorular"); soruCiz();
  $("eksik").textContent = "Kaldığın yerden devam ediyorsun.";
}
/* ---------- Giriş ---------- */
let agacaEklensin = false;
const sade = ad => ad.toLocaleLowerCase("tr");
$("girisFormu").addEventListener("submit", async e => {
  e.preventDefault();
  if(!testHazir) return;
  const ad = $("isim").value.trim().replace(/\s+/g," ");
  if(!ad){ $("uyari").textContent = "Başlamak için bir takma ad yazmalısın."; $("isim").focus(); return; }
  agacaEklensin = $("onay").checked;
  $("basla").disabled = true; $("uyari").textContent = "";
  if(agacaEklensin){
    try{
      const skorlar = await getir("skorlar/"+testId) || {};
      if(Object.values(skorlar).some(k=>sade(String(k.ad))===sade(ad))){ $("uyari").textContent = "Bu takma ad ağaçta var. Başka bir tane yaz."; return; }
    }catch(err){ $("uyari").textContent = "Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene."; return; }
    finally{ $("basla").disabled = false; }
  }
  $("basla").disabled = false;
  oyuncu = ad; cevaplar = Array(test.sorular.length).fill(null); aktif = 0;
  benimId = null; benimPuan = null; bekleyen = null;
  $("eksik").textContent = ""; $("bitir").dataset.onay = "";
  $("dilek").value = ""; $("dilekOnay").checked = false; bekleyenDilek = null; dilekDurumu = "";
  goster("sorular"); soruCiz();
});

/* ---------- Sorular ---------- */
// dogru: "yazi" olan soruda kişi cevabını kendisi yazar; yazılan her cevap doğru sayılır
const bildiMi = (soru,secim) => secim!==null && (soru.dogru==="yazi" || secim===soru.dogru);
function soruCiz(){
  // Ana yarışmada 10 sorudan sonra isteğe bağlı bir dilek adımı vardır
  const dilekli = testId==="ana", son = test.sorular.length - (dilekli ? 0 : 1);
  const dilekte = aktif===test.sorular.length;
  const s = dilekte ? {soru:"Benim için yeni yıl dileğin (isteğe bağlı)", siklar:[]} : test.sorular[aktif], secim = cevaplar[aktif];
  const yazili = s.dogru==="yazi";
  $("dilekAlani").hidden = !dilekte; $("secenekler").hidden = dilekte || yazili;
  $("yaziCevap").hidden = !yazili;
  $("yaziCevap").value = yazili ? secim ?? "" : "";
  $("yaziCevap").classList.toggle("dogru", yazili && secim!==null);
  $("soruMetni").textContent = (aktif+1) + ". " + s.soru;
  $("secenekler").replaceChildren(...s.siklar.map((metin,i)=>{
    const b = document.createElement("button");
    b.type = "button"; b.className = "sik";
    b.textContent = "ABCD"[i] + ") " + metin;
    if(secim!==null){
      b.disabled = true;
      if(i===secim){
        const dogruMu = bildiMi(s,i);
        b.classList.add(dogruMu ? "dogru" : "yanlis");
        b.textContent += dogruMu ? "  ✓" : "  ✗";
      }
    }
    b.onclick = () => { cevaplar[aktif] = i; $("eksik").textContent = ""; $("bitir").dataset.onay = ""; soruCiz(); };
    return b;
  }));
  $("numaralar").replaceChildren(...test.sorular.map((_,i)=>{
    const b = document.createElement("button");
    b.type = "button";
    b.className = "no" + (cevaplar[i]===null ? "" : bildiMi(test.sorular[i],cevaplar[i]) ? " isaretli" : " yanlis") + (i===aktif ? " aktif" : "");
    b.textContent = i+1;
    b.setAttribute("aria-label", `Soru ${i+1}, ${cevaplar[i]===null ? "boş" : bildiMi(test.sorular[i],cevaplar[i]) ? "doğru" : "yanlış"}`);
    b.onclick = () => { aktif = i; soruCiz(); };
    return b;
  }));
  if(dilekli){
    const b = document.createElement("button");
    b.type = "button";
    b.className = "no dilekNo" + ($("dilek").value.trim() ? " isaretli" : "") + (dilekte ? " aktif" : "");
    b.textContent = test.sorular.length+1;
    b.setAttribute("aria-label", "11. adım, yeni yıl dileği");
    b.onclick = () => { aktif = test.sorular.length; soruCiz(); };
    $("numaralar").append(b);
  }
  $("onceki").disabled = aktif===0;
  $("sonraki").disabled = aktif===son;
  ilerlemeKaydet();
}
$("onceki").onclick = () => { aktif--; soruCiz(); };
$("sonraki").onclick = () => { aktif++; soruCiz(); };

$("yaziCevap").oninput = () => {
  const metin = $("yaziCevap").value.trim();
  cevaplar[aktif] = metin || null;
  $("yaziCevap").classList.toggle("dogru", !!metin);
  document.querySelectorAll(".no")[aktif].classList.toggle("isaretli", !!metin);
  $("eksik").textContent = ""; $("bitir").dataset.onay = "";
  ilerlemeKaydet();
};
$("dilek").oninput = () => {
  document.querySelector(".dilekNo")?.classList.toggle("isaretli", !!$("dilek").value.trim());
  $("eksik").textContent = ""; $("bitir").dataset.onay = "";
  ilerlemeKaydet();
};
$("dilekOnay").onchange = $("dilek").oninput;
$("bitir").onclick = () => {
  // Each warning has its own flag: "b" = empty questions confirmed, "d" = unsent wish confirmed
  const onay = $("bitir").dataset.onay || "";
  const bos = cevaplar.filter(c=>c===null).length;
  if(bos && !onay.includes("b")){
    $("eksik").textContent = `${bos} soru boş. Yine de bitirmek için tekrar bas.`;
    $("bitir").dataset.onay = onay + "b";
    return;
  }
  const metin = testId==="ana" ? $("dilek").value.trim() : "";
  const yi = test.sorular.findIndex(q=>q.dogru==="yazi");
  const huy = testId==="ana" && yi>=0 ? String(cevaplar[yi] ?? "").trim() : "";
  if((metin || huy) && !$("dilekOnay").checked && !onay.includes("d")){
    $("eksik").textContent = "Dileğin ve yazdığın cevap gönderilmeyecek. Göndermek için 11. adımdaki onay kutusunu işaretle ya da tekrar bas.";
    $("bitir").dataset.onay = onay + "d"; aktif = test.sorular.length; soruCiz();
    return;
  }
  bekleyenDilek = null; dilekDurumu = "";
  if((metin || huy) && $("dilekOnay").checked){
    const kayit = {ad:oyuncu, zaman:simdi()};
    if(metin) kayit.metin = metin;
    if(huy) kayit.huy = huy;
    if(adres) bekleyenDilek = {id:rastgele(12), anahtar:rastgele(16), kayit};
    else dilekDurumu = "Deneme modu: cevapların iletilmedi.";
  }
  benimPuan = cevaplar.filter((c,i)=>bildiMi(test.sorular[i],c)).length;
  if(agacaEklensin){
    benimId = rastgele(12);
    bekleyen = {test:testId, id:benimId, anahtar:rastgele(16), kayit:{ad:oyuncu, puan:benimPuan, zaman:simdi()}};
  }
  ilerlemeSil();
  agacEkrani();
  konfetiPatlat();
};

/* ---------- Skor ağacı ---------- */
function dugmeler(){
  $("skorSil").hidden = !skorAnahtarlari[testId];
  $("testSil").hidden = $("testiPaylas").hidden = !testAnahtarlari[testId];
  $("dilekSil").hidden = testId!=="ana" || !dilegim.id;
  for(const b of [$("skorSil"),$("testSil"),$("dilekSil")]) delete b.dataset.onay;
  $("skorSil").textContent = "Skorumu sil"; $("testSil").textContent = "Testimi sil"; $("dilekSil").textContent = "Dileğimi ve cevabımı sil";
}
function agacEkrani(){
  goster("sonuc");
  $("puanYazi").textContent = benimPuan===null ? "En çok bilen en tepede!" :
    `Tebrikler ${oyuncu}! ${test.sorular.length} sorudan ${benimPuan} tanesini doğru bildin.` + (agacaEklensin ? "" : " Skorun ağaca eklenmedi.");
  $("demo").hidden = !!adres;
  $("durum").textContent = "Skorlar yükleniyor…";
  $("agac").replaceChildren(); agacHazirla();
  agacCiz({});
  benimId = bekleyen?.id || skorAnahtarlari[testId]?.id || null;
  dugmeler(); ledSar($("testOlustur"));
  clearInterval(zamanlayici);
  zamanlayici = setInterval(()=>{ if(!document.hidden && Date.now()-sonEtk < 600000) yenile(); }, 6000);
  yenile();
}
let mesgul = false;
async function yenile(){
  if(mesgul) return; mesgul = true;
  const t = testId; let sorun = "", skorlar = null;
  try{
    if(bekleyen){
      const b = bekleyen;
      try{
        await yaz({[`skorlar/${b.test}/${b.id}`]:b.kayit, [`anahtarlar/${b.test}/${b.id}`]:b.anahtar});
        skorAnahtarlari[b.test] = {id:b.id, anahtar:b.anahtar}; sakla("yb-skorlarim", skorAnahtarlari);
        bekleyen = null; dugmeler();
      }catch(e){ sorun = "Skorun henüz kaydedilemedi, tekrar deneniyor…"; }
    }
    if(bekleyenDilek){
      const d = bekleyenDilek;
      try{
        await yaz({[`dilekler/${d.id}`]:d.kayit, [`dilekAnahtar/${d.id}`]:d.anahtar});
        dilegim = {id:d.id, anahtar:d.anahtar}; sakla("yb-dilegim", dilegim);
        bekleyenDilek = null; dilekDurumu = "Yazdıkların yalnızca site sahibine iletildi. Teşekkürler!"; dugmeler();
      }catch(e){ sorun = sorun || "Dileğin henüz gönderilemedi, tekrar deneniyor…"; }
    }
    try{
      skorlar = await getir("skorlar/"+t, "?orderBy=%22puan%22&limitToLast=60") || {};
      if(t!==testId) return;
      agacCiz(skorlar);
    }catch(e){ sorun = sorun || "Skorlara şu an ulaşılamıyor, tekrar deneniyor…"; }
    $("durum").textContent = sorun || dilekDurumu || (skorlar && !Object.keys(skorlar).length ? "Ağaç henüz boş." : "");
  }finally{ mesgul = false; }
}
let sonEtk = Date.now();
for(const o of ["pointerdown","keydown","touchstart"]) addEventListener(o, ()=>{ sonEtk = Date.now(); }, {passive:true});
document.addEventListener("visibilitychange", () => { if(!document.hidden){ sonEtk = Date.now(); if(!$("sonuc").hidden) yenile(); } });
function agacHazirla(){
  $("agac").insertAdjacentHTML("beforeend", `<svg class="govde" preserveAspectRatio="none" aria-hidden="true"></svg>
  <svg class="yildiz" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4l13 30 33 3-25 22 8 33-29-18-29 18 8-33L4 37l33-3Z" fill="#ffd45c"/></svg>`);
}
function agacCiz(skorlar){
  const liste = Object.entries(skorlar)
    .filter(([,k]) => k && typeof k.ad==="string" && Number.isFinite(k.puan))
    .sort((a,b) => b[1].puan-a[1].puan || a[1].zaman-b[1].zaman);
  const agac = $("agac"), W = agac.clientWidth || 360;
  const alan = $("agacAlani").clientHeight, ust = 62;
  // Herkes ekrana sığsın diye aralık daralır; çok kalabalıksa yalnızca ağacın içi kayar
  const aralik = Math.max(32, Math.min(46, (alan-ust-40)/Math.max(1,liste.length)));
  const H = Math.max(alan, ust + liste.length*aralik + 40);
  agac.style.height = H + "px";

  // Gövde, dallar ve ışıklar (piksel ölçüsünde)
  const govde = agac.querySelector(".govde");
  if(govde.dataset.olcu !== W+"x"+H){
    govde.dataset.olcu = W+"x"+H;
    govde.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const cx = W/2, tepe = 34, taban = H-24, kat = Math.max(4, Math.round(H/150));
    const boy = (taban-tepe)/kat;
    let dallar = `<rect x="${cx-24}" y="${taban-10}" width="48" height="70" fill="#6b4226"/>`, ledler = [];
    for(let i=kat-1;i>=0;i--){
      const y1 = tepe + i*boy - (i?boy*.45:0), y2 = tepe+(i+1)*boy;
      const yari = Math.min(W*.48, 400) * (.28 + .72*(i+1)/kat);
      dallar += camDali(cx, y1, y2, yari);
      ledler = ledler.concat(dizi(cx-yari*.75, y2-boy*.3, cx+yari*.75, y2-6, Math.max(5,Math.round(yari/28))));
    }
    govde.innerHTML = dallar + isiklar(ledler);
  }

  // İsimler: sıralama yukarıdan aşağıya
  const eskiler = new Map([...agac.querySelectorAll(".isimlik")].map(e=>[e.dataset.id,e]));
  liste.forEach(([id,k],i)=>{
    let e = eskiler.get(id);
    if(!e){
      e = document.createElement("div");
      e.dataset.id = id;
      const ad = document.createElement("span"); ad.className = "ad";
      e.append(ad, document.createElement("b"));
      e.style.top = "0px"; e.style.left = "50%";
      agac.append(e);
      e.offsetHeight; // kayma animasyonu için
    }
    eskiler.delete(id);
    e.className = "isimlik" + (i===0 ? " birinci" : "") + (id===benimId ? " ben" : "");
    e.firstChild.textContent = (i+1) + ". " + k.ad;
    e.lastChild.textContent = k.puan;
    const kayma = i===0 ? 0 : (i%2 ? -1 : 1) * Math.min(W*.14, 20 + i*12);
    e.style.top = (ust + i*aralik) + "px";
    e.style.left = (W/2 + kayma) + "px";
  });
  eskiler.forEach(e=>e.remove());
}

function hediyeCiz(){
  const kutu = (x,w,h,r,s) => `<g transform="translate(${x} ${130-h})"><rect width="${w}" height="${h}" rx="4" fill="${r}"/><rect y="-8" x="-4" width="${w+8}" height="16" rx="4" fill="${r}" stroke="#0003"/><path d="M${w/2} -8V${h}" stroke="${s}" stroke-width="12"/><path d="M${w/2} -8c-30-26-34 6 0 0c34 6 30-26 0 0" fill="${s}"/></g>`;
  $("hediyeKutulari").innerHTML = `<svg viewBox="0 0 640 140" aria-hidden="true">${kutu(40,80,62,"#d62f3a","#ffd45c")}${kutu(135,60,88,"#1d63e0","#fff")}${kutu(212,90,46,"#7b3fb5","#ffd45c")}${kutu(340,70,70,"#1f9d4c","#ff6b74")}${kutu(425,95,52,"#e8921f","#fff")}${kutu(535,62,80,"#d62f3a","#fff")}</svg>`;
}

/* ---------- Silme (iki kez basınca) ---------- */
function ikiKez(dugme, is){
  dugme.onclick = async () => {
    if(!dugme.dataset.onay){ dugme.dataset.onay = "1"; dugme.textContent = "Emin misin? Tekrar bas"; return; }
    dugme.disabled = true;
    try{ await is(); }
    catch(e){ $("durum").textContent = "Silinemedi. Biraz sonra tekrar dene."; window.scrollTo(0,0); }
    finally{ dugme.disabled = false; }
  };
}
ikiKez($("skorSil"), async () => {
  const {id,anahtar} = skorAnahtarlari[testId];
  await yaz({[`skorlar/${testId}/${id}`]:null, [`anahtarlar/${testId}/${id}`]:"sil:"+anahtar});
  delete skorAnahtarlari[testId]; sakla("yb-skorlarim", skorAnahtarlari);
  benimId = null; dugmeler(); yenile();
});
ikiKez($("testSil"), async () => {
  const id = testId;
  await yaz({[`testler/${id}`]:null, [`skorlar/${id}`]:null, [`anahtarlar/${id}/_test`]:"sil:"+testAnahtarlari[id]});
  delete testAnahtarlari[id]; sakla("yb-testlerim", testAnahtarlari);
  delete skorAnahtarlari[id]; sakla("yb-skorlarim", skorAnahtarlari);
  location.hash = "";
});

ikiKez($("dilekSil"), async () => {
  const {id,anahtar} = dilegim;
  await yaz({[`dilekler/${id}`]:null, [`dilekAnahtar/${id}`]:"sil:"+anahtar});
  dilegim = {}; sakla("yb-dilegim", dilegim); dilekDurumu = ""; dugmeler();
  $("durum").textContent = "Dileğin ve yazdığın cevap silindi.";
});

$("agacaBak").onclick = () => { if(!testHazir) return; dilekDurumu = ""; oyuncu = ""; benimPuan = null; bekleyen = null; agacEkrani(); };
$("anaSayfa").onclick = async () => {
  if(bekleyen || bekleyenDilek){ await yenile(); if(bekleyen || bekleyenDilek){ $("durum").textContent = "Gönderim henüz tamamlanmadı. Bu sayfada kal, tekrar deneniyor."; window.scrollTo(0,0); return; } }
  $("isim").value = ""; goster("giris");
};

/* ---------- Kendi testini oluştur ---------- */
function oge(etiket, ozellikler){ return Object.assign(document.createElement(etiket), ozellikler); }
for(let i=0;i<10;i++){
  const kutu = oge("fieldset",{});
  kutu.append(oge("legend",{textContent:`${i+1}. soru`}), oge("input",{type:"text", id:`s${i}`, maxLength:200, placeholder:"Soruyu yaz", ariaLabel:`${i+1}. soru`}));
  for(let j=0;j<4;j++){
    const satir = oge("div",{className:"sikSatir"});
    satir.append(oge("input",{type:"radio", name:`d${i}`, id:`d${i}_${j}`, ariaLabel:`${i+1}. soruda doğru şık ${"ABCD"[j]}`}),
      oge("input",{type:"text", id:`s${i}_${j}`, maxLength:80, placeholder:`${"ABCD"[j]} şıkkı`, ariaLabel:`${i+1}. soru ${"ABCD"[j]} şıkkı`}));
    kutu.append(satir);
  }
  $("soruAlanlari").append(kutu);
}
const alanlar = () => [...$("testFormu").querySelectorAll("input:not(#testOnay)")];
function taslakYukle(){ const t = oku("yb-taslak"); for(const a of alanlar()) if(a.id in t){ if(a.type==="radio") a.checked = t[a.id]; else a.value = t[a.id]; } }
$("testFormu").addEventListener("input", () => sakla("yb-taslak", Object.fromEntries(alanlar().map(a=>[a.id, a.type==="radio" ? a.checked : a.value]))));

const testLinki = id => location.href.split("#")[0] + "#t=" + id;
function paylasGoster(id){
  goster("olustur");
  $("testFormu").hidden = true; $("paylas").hidden = false;
  $("link").value = testLinki(id); $("testeGit").href = "#t=" + id;
  $("paylasNot").textContent = adres ? "Testini yalnızca bu tarayıcıdan silebilirsin. Tarayıcı verisini silersen iletişim adresine yaz." : "Deneme modu: bu link yalnızca bu cihazda çalışır.";
}
$("testOlustur").onclick = () => {
  goster("olustur");
  $("testFormu").hidden = false; $("paylas").hidden = true; $("formUyari").textContent = ""; $("testOnay").checked = false;
  taslakYukle(); ledSar($("yayinla"));
};
$("testiPaylas").onclick = () => paylasGoster(testId);
$("vazgec").onclick = () => agacEkrani();
$("kopyala").onclick = async () => {
  try{ await navigator.clipboard.writeText($("link").value); $("paylasNot").textContent = "Link kopyalandı."; }
  catch(e){ $("link").select(); $("paylasNot").textContent = "Linki seçtim, elle kopyalayabilirsin."; }
};
$("testFormu").addEventListener("submit", async e => {
  e.preventDefault();
  const uyar = (metin, alan) => { $("formUyari").textContent = metin; alan?.focus(); };
  const baslik = $("testAdi").value.trim();
  if(!baslik) return uyar("Testine bir ad ver.", $("testAdi"));
  const sorular = [];
  for(let i=0;i<10;i++){
    const soru = $(`s${i}`).value.trim();
    const siklar = [0,1,2,3].map(j=>$(`s${i}_${j}`).value.trim());
    const dogru = [0,1,2,3].findIndex(j=>$(`d${i}_${j}`).checked);
    if(!soru || siklar.some(s=>!s)) return uyar(`${i+1}. soruda boş alan var.`, !soru ? $(`s${i}`) : $(`s${i}_${siklar.indexOf("")}`));
    if(dogru<0) return uyar(`${i+1}. soruda doğru şıkkı işaretle.`, $(`d${i}_0`));
    sorular.push({soru, siklar, dogru});
  }
  if(!$("testOnay").checked) return uyar("Testi paylaşmak için açık rıza kutusunu işaretlemelisin.", $("testOnay"));
  const id = rastgele(12), anahtar = rastgele(16);
  $("yayinla").disabled = true; uyar("Kaydediliyor…");
  try{
    await yaz({[`testler/${id}`]:{baslik, sorular, zaman:simdi()}, [`anahtarlar/${id}/_test`]:anahtar});
  }catch(err){ return uyar("Test kaydedilemedi. Yazdıkların duruyor, tekrar dene."); }
  finally{ $("yayinla").disabled = false; }
  testAnahtarlari[id] = anahtar; sakla("yb-testlerim", testAnahtarlari);
  sakla("yb-taslak", {}); $("testFormu").reset();
  paylasGoster(id);
});

/* ---------- Gizlilik metni ---------- */
for(const [sec,metin] of [["sorumlu",VERI_SORUMLUSU],["iletisim",ILETISIM],["silme",SILME_TARIHI]])
  document.querySelector(`[data-${sec}]`).textContent = metin;
for(const b of document.querySelectorAll("[data-gizlilik]")) b.onclick = () => $("gizlilik").showModal();

/* ---------- Kar ve konfeti ---------- */
const karT = $("kar"), karC = karT.getContext("2d"), konT = $("konfeti"), konC = konT.getContext("2d");
let taneler = [], konfetiler = [];
function boyutla(){
  for(const t of [karT,konT]){ t.width = innerWidth; t.height = innerHeight; }
  taneler = Array.from({length:Math.min(180, Math.round(innerWidth/7))},()=>({x:Math.random()*innerWidth, y:Math.random()*innerHeight, r:Math.random()*2.6+1, h:Math.random()*.8+.4, f:Math.random()*6}));
}
function konfetiPatlat(){
  if(azHareket) return;
  const renk = [...RENKLER,"#ffd45c","#ff7ad9","#fff"];
  for(const [x,yon] of [[0,1],[innerWidth,-1],[innerWidth/2,0]])
    for(let i=0;i<90;i++) konfetiler.push({x, y:innerHeight*.75, vx: yon ? yon*(Math.random()*9+2) : (Math.random()-.5)*14, vy:-(Math.random()*15+6), a:Math.random()*6, c:renk[i%renk.length], omur:220});
}
function ciz(){
  karC.clearRect(0,0,karT.width,karT.height);
  karC.fillStyle = "rgba(255,255,255,.85)";
  for(const t of taneler){
    t.y += t.h; t.f += .01; t.x += Math.sin(t.f)*.4;
    if(t.y>innerHeight){ t.y = -5; t.x = Math.random()*innerWidth; }
    karC.beginPath(); karC.arc(t.x,t.y,t.r,0,7); karC.fill();
  }
  konC.clearRect(0,0,konT.width,konT.height);
  konfetiler = konfetiler.filter(k=>--k.omur>0 && k.y<innerHeight+20);
  for(const k of konfetiler){
    k.vy += .3; k.vx *= .98; k.vy *= .98; k.x += k.vx; k.y += k.vy; k.a += .2;
    konC.save(); konC.translate(k.x,k.y); konC.rotate(k.a); konC.fillStyle = k.c; konC.fillRect(-5,-3,10,6*Math.abs(Math.cos(k.a))+1); konC.restore();
  }
  if(!azHareket) requestAnimationFrame(ciz);
}

let genislik = innerWidth;
addEventListener("resize", ()=>{
  boyutla(); kasabaSigdir(); if(azHareket) ciz();
  if(!$("sonuc").hidden) yenile();
  if(innerWidth!==genislik){ genislik = innerWidth; ledSar($("basla")); ledSar($("bitir")); ledSar($("testOlustur")); }
});

addEventListener("hashchange", testiAc);
kasabaCiz(); kampAtesi(); hediyeCiz(); boyutla(); ciz();
testiAc();
