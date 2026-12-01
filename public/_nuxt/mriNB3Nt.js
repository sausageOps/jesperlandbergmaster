if(typeof document!=="undefined"&&!document.getElementById("gallery-vertical-style")){const e=document.createElement("style");e.id="gallery-vertical-style";e.textContent="\n.gallery-vertical-track{box-sizing:border-box;top:0;left:0;right:0;width:min(100%,1920px);margin-inline:auto;padding:0 16px;transform:none;flex-direction:column;align-items:center;row-gap:6.4px}\n.gallery-vertical-track>article{width:100%;height:calc(90svh - 16px);max-height:none;aspect-ratio:auto}\n@media (min-width:480px){\n.gallery-vertical-track{padding-inline:24px;row-gap:38.4px}\n.gallery-vertical-track>article{height:calc(85vh - 96px)}\n}\n@media (min-width:768px){\n.gallery-vertical-track{padding-inline:60.8px}\n}";document.head.appendChild(e)}

const __gvCentreMode=(function(){try{const m=/[?&]gallery=centre-(hard|soft)/.exec(location.search);return m?m[1]:null}catch(e){return null}})();
let __gvCentrePitch=0,__gvCentreObserver=null;
const __gvCentrePitchOf=function(card){
if(__gvCentrePitch)return __gvCentrePitch;
const parent=card&&card.parentElement;if(!parent)return 600;
const arts=[];for(const c of parent.children)if(c.tagName==="ARTICLE")arts.push(c);
if(arts.length>1){const d=arts[1].offsetTop-arts[0].offsetTop;if(d>0)__gvCentrePitch=d}
return __gvCentrePitch||600};
const __gvCentreState={shift:0};
const __gvCentreApply=function(){
const track=document.querySelector(".gallery-vertical-track");
if(!track)return;
const cards=[];for(const c of track.querySelectorAll("article"))cards.push(c);
if(!cards.length)return;
const H=innerHeight||1;
let best=0,bestAbs=Infinity;
for(const c of cards){
const r=c.getBoundingClientRect();
const e=r.top+r.height/2-H/2;
const a=e<0?-e:e;
if(a<bestAbs){bestAbs=a;best=e}}
if(!isFinite(bestAbs))return;
const pitch=__gvCentrePitchOf(cards[0]);
let factor=1;
if(__gvCentreMode==="soft"){const R=0.42*pitch;factor=bestAbs>=R?0:1-(bestAbs/R)*(bestAbs/R)}
__gvCentreState.shift=best*factor;
};
const __gvCentreAttach=function(){
if(__gvCentreObserver)return !0;
const track=document.querySelector(".gallery-vertical-track");
if(!track)return !1;
__gvCentreObserver=new MutationObserver(function(){__gvCentreApply()});
__gvCentreObserver.observe(document.documentElement,{attributes:!0,attributeFilter:["style"],subtree:!0});
return !0};
const __gvCentre=function(root){
if(!__gvCentreMode)return root;
if(__gvCentreAttach())return root;
let tries=0;
const retry=function(){if(__gvCentreAttach()||++tries>240)return;requestAnimationFrame(retry)};
requestAnimationFrame(retry);
if(typeof window!=="undefined")window.addEventListener("resize",function(){__gvCentrePitch=0},{passive:!0});
return root};
import{a0 as I,a3 as P,aj as $,a7 as k,af as T,a6 as V,a4 as F,ad as c,ao as O,ap as W,aq as D,a1 as H,ar as q,a5 as G,a8 as B,a9 as J,aa as o,ab as M,ac as L,ae as K,ah as z,ai as U,al as d,as as N,ak as y,at as Q,am as Z,au as X}from"./DZyj3ghP.js";import{u as Y,l as ee,a as te,b as se,c as ne}from"./CSMsEA09.js";import{u as re}from"./D6Jn8M47.js";const ae={__name:"Arrow",setup(S){const{$folio:_,$resize:b}=I(),r=T(null);let h=null,g=null;const a=p=>{if(!h)return;const i=_.c.pills.mark,m=p?i.exit:i.enter,C=p?i.enter:i.exit;V.to(h,{swapOut:p,duration:m.dur,ease:m.ease,overwrite:"auto"}),V.to(h,{swapIn:p,duration:C.dur,ease:C.ease,overwrite:"auto"})},w=()=>a(1),v=()=>a(0);return Y(r,p=>{h=_.pill(p,{round:!0,arrowRight:!0,strip:!0}),b?.mouse&&(g=p.closest('[data-gl="card"]'),g?.addEventListener("pointerenter",w),g?.addEventListener("pointerleave",v))}),P(()=>{g?.removeEventListener("pointerenter",w),g?.removeEventListener("pointerleave",v),g=null}),(p,i)=>($(),k("span",{ref_key:"el",ref:r,class:"invisible relative inline-flex size-25 s:size-25 items-center justify-center rounded-full bg-black text-white","aria-hidden":"true"},null,512))}},oe=.5,le=1,ie=({track:S,velocity:_,enabled:b=!0})=>{const{$event:r,$resize:h}=I(),g=.1,a={t:0,a:0};let w=null,v=0,p=null,i=0;const m=()=>{if(console.warn("[CAR] measure",Math.round(performance.now()),new Error().stack.split(`
`).slice(2,5).join(" | ")),!c(b)||!S.value)return;const f=[...S.value.children];for(const n of f)n.style.transform="";const u=h.ww;if(w=f.map(n=>{const s=O(n);return{el:n,start:s.left-u,end:s.right,out:!0,base:{left:s.left,top:s.top,width:s.width,height:s.height}}}),!w.length)return;const e=parseFloat(getComputedStyle(S.value).columnGap)||0,t=w[0];v=w[w.length-1].end+e-(t.start+u),p!==null&&Math.abs(u-i)>.5?j(p):C(w,v,a.a,!0)},C=(f,u,e,t=!1)=>{if(!f)return;const l=h.ww*oe;for(const n of f){const s=V.utils.wrap(-(u-n.end),n.end,e);if(s>n.start-l&&s<n.end+l||t)n.out=!1,n.el._parked=!1;else if(n.out){n.el._parked=!0;continue}else n.out=!0;const x=n.el._vrect||(n.el._vrect={});x.left=n.base.left-s,x.top=n.base.top,x.width=n.base.width,x.height=n.base.height,x.right=x.left+x.width,x.bottom=x.top+x.height,n.el.style.transform=`translate3d(${-s}px, 0px, 0px)`}},j=f=>{if(!c(b))return;console.warn("[CAR] center",f,Math.round(performance.now()),new Error().stack.split(`
`).slice(2,6).join(" | "));const u=w?.[f];u&&(a.t=a.a=(u.start+h.ww+u.end)/2-h.ww/2,p=f,i=h.ww,C(w,v,a.a,!0))},A=({deltaY:f,deltaX:u,event:e})=>{if(!c(b)||(console.warn("[CAR] vs",f,u,e&&e.type,Math.round(performance.now())),e?.ctrlKey)||(a.t+=f+(u||0),h.small))return;const t=h.ww*le,l=a.t-a.a;a.t=a.a+Math.tanh(l/t)*t},E=({ratio:f})=>{if(!c(b))return;const u=Math.min(f,2);a.a=ee(a.a,a.t,g*u),a.a=Math.round(a.a*100)/100,_?.(a.t-a.a),C(w,v,a.a)};return F(()=>{r.on("vs",A),r.on("tick",E),r.on("resize",m)}),P(()=>{r.off("vs",A),r.off("tick",E),r.off("resize",m)}),{measure:m,center:j}},ue=["href"],ce=["href"],pe=["href"],de=["data-id","onClick","onPointerenter","onPointerleave"],fe={class:"pointer-events-none absolute bottom-10 inset-x-10 s:bottom-10 s:inset-x-20 flex items-end justify-between"},he={class:"whitespace-nowrap text-16 s:text-18 tracking-[-0.05em]","data-title":""},ve={__name:"index",async setup(S){let _,b;const{$folio:r,$dato:h,$resize:g}=I(),a=W(),w=D(),v=T(null),p=T(null),{data:i}=([_,b]=H(()=>K("featured",()=>h.featured())),_=await _,b(),_),m=q();te(()=>{const e=`${m}/#person`,t=m+w.path;return{"@context":"https://schema.org","@graph":[{"@type":"Person","@id":e,name:d.name,url:`${m}/`,jobTitle:d.role,description:`${d.summary} ${d.about}`,email:d.email,knowsAbout:d.craft,sameAs:d.profiles.map(l=>l.url)},{"@type":"WebSite","@id":`${m}/#website`,url:`${m}/`,name:d.name,inLanguage:"en",publisher:{"@id":e}},{"@type":"ProfilePage","@id":`${t}#page`,url:t,name:d.name,isPartOf:{"@id":`${m}/#website`},mainEntity:{"@id":e},hasPart:(i.value||[]).map(l=>({"@type":"CreativeWork","@id":`${m}/projects/${l.slug}#work`,name:l.title,url:`${m}/projects/${l.slug}`,description:N(l.description)||void 0,creator:{"@id":e}}))}]}});const{measure:C,center:j}=se({inner:__gvCentre(p),outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>!g.small)}),{measure:A,center:E}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>g.small)});ne({axis:z(()=>"y")});const f=e=>{r.select(e.slug),a.push(`/projects/${e.slug}`)};re(()=>{const e=i.value||[];if(!e.length)return[];const t=Math.max(0,e.findIndex(n=>n.slug===r.returning)),l=n=>`/projects/${e[(n+e.length)%e.length].slug}`;return[l(t),l(t+1),l(t-1)]});let u=!0;const originalSyncEnv=r.syncEnv;let savedHomeGrid=null;const restoreHomeGrid=()=>{if(savedHomeGrid!==null&&r.ground){r.ground.material.uniforms.u_grid.value=savedHomeGrid;savedHomeGrid=null}};r.syncEnv=function(){if(g.small){restoreHomeGrid();return originalSyncEnv.call(r)}let result;if(!r.cards.length||!r.cards[0]?.el?.isConnected)result=originalSyncEnv.call(r);else{const first=r.cards[0],box=first.el._vrect||first.el.getBoundingClientRect(),top=(g.wh-box.height)/2,anchor={isConnected:!0,getBoundingClientRect:()=>({left:box.left,top,width:box.width,height:box.height,right:box.right,bottom:top+box.height})};r.cards[0]={el:anchor};try{result=originalSyncEnv.call(r)}finally{r.cards[0]=first}}if(r.ground){const uniforms=r.ground.material.uniforms;if(savedHomeGrid===null)savedHomeGrid=uniforms.u_grid.value;uniforms.u_grid.value=0;uniforms.u_reflA.value=0;r.core.reflectOn=!1}return result};
// Desktop and tablet run the mobile column controller itself (see
// patchHomeChunk), so the scroll position, easing, momentum, wrapping and
// parking are the small-screen implementation unchanged. What is left is the
// surface that column bends the panels with, and that is the phone's own.
//
// The mobile card shader displaces every vertex by
//     w.z += u_bulgeA * (1 - clamp(w.y / u_bulgeH, -1, 1)^2)
// with u_bulgeA = 1.3 * this.bulge and u_bulgeH = this.bulgeH, written by the
// renderer's applyBulge. The renderer gates that call to small screens:
// applyBulge(uniforms, small ? 1.3 : 0). The bow itself is not reimplemented
// here - the renderer still computes bulge from setScroll, and the shader still
// does the deformation. Only the gate is bypassed, for the materials of this
// home track, while the home component is mounted on a wide viewport.
// The folio poses every panel, caption and pill from a cached _vrect, so the
// centring experiment offsets that rect for the duration of each pose instead
// of moving the DOM (which the controller owns). One shift per frame is read
// by all of them, so nothing can tear.
const shiftedRect=(el)=>{
  const state=typeof __gvCentreState==="object"&&__gvCentreState?__gvCentreState:null;
  if(g.small||!state||!state.shift||!el||!el._vrect)return null;
  const v=el._vrect;
  el._vrect={left:v.left,top:v.top-state.shift,width:v.width,height:v.height,right:v.right,bottom:v.bottom-state.shift};
  return v;
};
const poseShifted=(el,run)=>{
  const saved=shiftedRect(el);
  if(!saved)return run();
  try{return run()}finally{el._vrect=saved}
};
const originalCardPose=r.cardPose,originalSyncTitles=r.syncTitles,originalSyncPill=r.syncPill,originalApplyBulge=r.applyBulge;
const dentValues=new Map();
// Uniform blocks of the home track's own meshes (panels, captions, strip pills).
const homeSurface=new WeakSet();
const restoreDents=()=>{for(const [uniform,value] of dentValues)uniform.value=value;dentValues.clear()};
// A panel never changes parent for the life of its element, so resolve track
// membership once instead of walking the DOM every frame.
const trackOf=el=>el&&(el._gvInTrack!==void 0?el._gvInTrack:(el._gvInTrack=!!el.closest(".gallery-vertical-track")));
// The renderer's own multiplier for a card on a small screen (applyBulge).
const BULGE_CARD=1.3;
// applyBulge is shared by every route, so the substitution is limited to the
// uniforms registered above and is gone with this component's lifetime. The
// value written is the renderer's own this.bulge and this.bulgeH.
r.applyBulge=function(uniforms,scale=1){
  if(!g.small&&uniforms&&homeSurface.has(uniforms))scale=BULGE_CARD;
  return originalApplyBulge.call(this,uniforms,scale);
};
r.cardPose=function(el){
  const pose=poseShifted(el,()=>originalCardPose.call(r,el));
  const inTrack=trackOf(el);
  if(!g.small&&pose&&inTrack){
    // The sheet depth, bank, rear lift, door lean and hover dent belong to the
    // project-page surfaces; they stay off and the panel keeps the rect the
    // column measured. The bow is the shader's, applied after this pose.
    pose.sheet=null;
    const u=r.reg.get(el.dataset.id)?.mesh?.material?.uniforms;
    if(u){homeSurface.add(u);const dent=u.u_dent;if(dent){if(!dentValues.has(dent))dentValues.set(dent,dent.value);dent.value=0}}
  }
  return pose;
};
r.syncTitles=function(sheet,dt){
  if(g.small){restoreDents();return originalSyncTitles.call(r,sheet,dt)}
  // Captions are separate meshes over the same surface: register them first so
  // the renderer's own applyBulge gives them the panels' amplitude, then run the
  // shared method with the sheet terms zeroed (no depth, bank, lean or twist).
  for(const title of r.texts){
    const u=title.material?.uniforms;
    if(u&&trackOf(title.card))homeSurface.add(u);
  }
  // The shared method fades the veil out on desktop. Start from its previous
  // alpha and apply the exact mobile exponential instead, retaining its shader,
  // edge width, draw order and existing hideHome transition.
  const veil=r.veil,previous=veil?.material.uniforms.u_alpha.value;
  // Captions read their panel's cached rect; offset it for the whole pass so
  // every caption under the same panel moves with it.
  const restored=[];
  for(const title of r.texts){const card=title.card;const saved=shiftedRect(card);if(saved)restored.push([card,saved])}
  let result;
  try{result=originalSyncTitles.call(r,{A:0,W:0,D:0,V:0,T:sheet.T,C:sheet.C},dt)}
  finally{for(const [card,saved] of restored)card._vrect=saved}
  if(veil&&!r.veilOut){const alpha=veil.material.uniforms.u_alpha;alpha.value=previous+((r.texts.length?1:0)-previous)*(1-Math.exp(-8*dt))}
  return result;
};
r.syncPill=function(pill,...args){
  const result=poseShifted(pill&&pill.el,()=>originalSyncPill.call(r,pill,...args));
  if(!g.small&&pill.strip&&pill.el&&trackOf(pill.el)&&pill.mesh){
    const u=pill.mesh.material.uniforms;
    homeSurface.add(u);
    u.u_sheetW.value=0;u.u_sheetD.value=0;u.u_sheetV.value=0;u.u_leanA.value=0;u.u_leanW.value=0;
    u.u_bulgeA.value=(r.bulge||0)*BULGE_CARD;u.u_bulgeH.value=r.bulgeH||0;
  }
  return result;
};
P(()=>{restoreDents();r.cardPose=originalCardPose;r.syncTitles=originalSyncTitles;r.syncPill=originalSyncPill;r.applyBulge=originalApplyBulge});
return P(()=>{u=!1,restoreHomeGrid(),r.syncEnv=originalSyncEnv}),F(async()=>{if(await G(),!u||(r.declare(),C(),A(),!i.value?.length)||(await r.booted,!u))return;const e=i.value.findIndex(t=>t.slug===r.returning);j(e>=0?e:0),E(e>=0?e:0),r.showTitles([...p.value?.children||[]].map((t,l)=>({card:t,el:t.querySelector("[data-title]"),slug:i.value[l]?.slug}))),r.showHome(v.value,i.value).then(()=>{if(!g.small)for(const card of r.cards){const clip=card.mesh.material.uniforms.u_clipOn;if(clip)clip.value=0}}),r.preloadAll(i.value),h.projects().then(t=>r.preloadThumbs(t)).catch(()=>{})}),P(()=>r.hideHome()),(e,t)=>{const l=U,n=ae;return $(),k("main",{ref_key:"root",ref:v,class:"fixed inset-0 overflow-hidden"},[B(l,null,{default:J(()=>[o("h1",null,y(c(d).name)+" — "+y(c(d).role.toLowerCase()),1),o("p",null,y(c(d).summary),1),o("p",null,y(c(d).about),1),o("p",null,y(c(d).awards)+".",1),t[3]||(t[3]=o("h2",null,"Featured work",-1)),o("ul",null,[($(!0),k(M,null,L(c(i),s=>($(),k("li",{key:`readable-${s.slug}`},[o("a",{href:`/projects/${s.slug}`},y(s.title),9,ue),c(N)(s.description)?($(),k(M,{key:0},[Q(" — "+y(c(N)(s.description)),1)],64)):Z("",!0)]))),128))]),t[4]||(t[4]=o("h2",null,"Elsewhere",-1)),o("ul",null,[t[0]||(t[0]=o("li",null,[o("a",{href:"/full"},"Full index — every project by name")],-1)),t[1]||(t[1]=o("li",null,[o("a",{href:"/newsletter"},"Newsletter")],-1)),($(!0),k(M,null,L(c(d).profiles,s=>($(),k("li",{key:s.label},[o("span",null,y(s.label))]))),128)),o("li",null,[o("span",null,"Email")]),t[2]||(t[2]=o("li",null,[o("a",{href:"/llms.txt"},"llms.txt — what this site is, and when to use it")],-1))])]),_:1}),o("div",{ref_key:"track",ref:p,class:"absolute w-full left-0 top-0 s:top-1/2 flex flex-col s:flex-row s:-translate-y-1/2 gap-y-20 s:gap-x-10 px-20 s:px-0 gallery-vertical-track"},[($(!0),k(M,null,L(c(i),s=>($(),k("article",{key:s.slug,class:"relative w-full s:h-[43.5svh] s:max-h-[55rem] s:w-auto flex-none cursor-pointer rounded-15 s:rounded-20",style:X({aspectRatio:"auto"}),"data-id":s.slug,"data-gl":"card",onClick:R=>f(s),onPointerenter:R=>c(r).tone(s.slug,!0),onPointerleave:R=>c(r).tone(s.slug,!1)},[o("p",fe,[o("span",he,y(s.title),1),B(n)])],44,de))),128))],512)],512)}}};export{ve as default};
