if(typeof document!=="undefined"&&!document.getElementById("gallery-vertical-style")){const e=document.createElement("style");e.id="gallery-vertical-style";e.textContent="\n.gallery-vertical-track{box-sizing:border-box;top:0;left:0;right:0;width:min(100%,1920px);margin-inline:auto;padding:0 16px;transform:none;flex-direction:column;align-items:center;row-gap:6.4px}\n.gallery-vertical-track>article{width:100%;height:calc(90svh - 16px);max-height:none;aspect-ratio:auto}\n@media (min-width:480px){\n.gallery-vertical-track{padding-inline:24px;row-gap:38.4px}\n.gallery-vertical-track>article{height:calc(85vh - 96px)}\n}\n@media (min-width:768px){\n.gallery-vertical-track{padding-inline:60.8px}\n}";document.head.appendChild(e)}
import{a0 as I,a3 as P,aj as $,a7 as k,af as T,a6 as V,a4 as F,ad as c,ao as O,ap as W,aq as D,a1 as H,ar as q,a5 as G,a8 as B,a9 as J,aa as o,ab as M,ac as L,ae as K,ah as z,ai as U,al as d,as as N,ak as y,at as Q,am as Z,au as X}from"./DZyj3ghP.js";import{u as Y,l as ee,a as te,b as se,c as ne}from"./CSMsEA09.js";import{u as re}from"./D6Jn8M47.js";const ae={__name:"Arrow",setup(S){const{$folio:_,$resize:b}=I(),r=T(null);let h=null,g=null;const a=p=>{if(!h)return;const i=_.c.pills.mark,m=p?i.exit:i.enter,C=p?i.enter:i.exit;V.to(h,{swapOut:p,duration:m.dur,ease:m.ease,overwrite:"auto"}),V.to(h,{swapIn:p,duration:C.dur,ease:C.ease,overwrite:"auto"})},w=()=>a(1),v=()=>a(0);return Y(r,p=>{h=_.pill(p,{round:!0,arrowRight:!0,strip:!0}),b?.mouse&&(g=p.closest('[data-gl="card"]'),g?.addEventListener("pointerenter",w),g?.addEventListener("pointerleave",v))}),P(()=>{g?.removeEventListener("pointerenter",w),g?.removeEventListener("pointerleave",v),g=null}),(p,i)=>($(),k("span",{ref_key:"el",ref:r,class:"invisible relative inline-flex size-25 s:size-25 items-center justify-center rounded-full bg-black text-white","aria-hidden":"true"},null,512))}},oe=.5,le=1,ie=({track:S,velocity:_,enabled:b=!0})=>{const{$event:r,$resize:h}=I(),g=.1,a={t:0,a:0};let w=null,v=0,p=null,i=0;const m=()=>{if(console.warn("[CAR] measure",Math.round(performance.now()),new Error().stack.split(`
`).slice(2,5).join(" | ")),!c(b)||!S.value)return;const f=[...S.value.children];for(const n of f)n.style.transform="";const u=h.ww;if(w=f.map(n=>{const s=O(n);return{el:n,start:s.left-u,end:s.right,out:!0,base:{left:s.left,top:s.top,width:s.width,height:s.height}}}),!w.length)return;const e=parseFloat(getComputedStyle(S.value).columnGap)||0,t=w[0];v=w[w.length-1].end+e-(t.start+u),p!==null&&Math.abs(u-i)>.5?j(p):C(w,v,a.a,!0)},C=(f,u,e,t=!1)=>{if(!f)return;const l=h.ww*oe;for(const n of f){const s=V.utils.wrap(-(u-n.end),n.end,e);if(s>n.start-l&&s<n.end+l||t)n.out=!1,n.el._parked=!1;else if(n.out){n.el._parked=!0;continue}else n.out=!0;const x=n.el._vrect||(n.el._vrect={});x.left=n.base.left-s,x.top=n.base.top,x.width=n.base.width,x.height=n.base.height,x.right=x.left+x.width,x.bottom=x.top+x.height,n.el.style.transform=`translate3d(${-s}px, 0px, 0px)`}},j=f=>{if(!c(b))return;console.warn("[CAR] center",f,Math.round(performance.now()),new Error().stack.split(`
`).slice(2,6).join(" | "));const u=w?.[f];u&&(a.t=a.a=(u.start+h.ww+u.end)/2-h.ww/2,p=f,i=h.ww,C(w,v,a.a,!0))},A=({deltaY:f,deltaX:u,event:e})=>{if(!c(b)||(console.warn("[CAR] vs",f,u,e&&e.type,Math.round(performance.now())),e?.ctrlKey)||(a.t+=f+(u||0),h.small))return;const t=h.ww*le,l=a.t-a.a;a.t=a.a+Math.tanh(l/t)*t},E=({ratio:f})=>{if(!c(b))return;const u=Math.min(f,2);a.a=ee(a.a,a.t,g*u),a.a=Math.round(a.a*100)/100,_?.(a.t-a.a),C(w,v,a.a)};return F(()=>{r.on("vs",A),r.on("tick",E),r.on("resize",m)}),P(()=>{r.off("vs",A),r.off("tick",E),r.off("resize",m)}),{measure:m,center:j}},ue=["href"],ce=["href"],pe=["href"],de=["data-id","onClick","onPointerenter","onPointerleave"],fe={class:"pointer-events-none absolute bottom-10 inset-x-10 s:bottom-10 s:inset-x-20 flex items-end justify-between"},he={class:"whitespace-nowrap text-16 s:text-18 tracking-[-0.05em]","data-title":""},ve={__name:"index",async setup(S){let _,b;const{$folio:r,$dato:h,$resize:g}=I(),a=W(),w=D(),v=T(null),p=T(null),{data:i}=([_,b]=H(()=>K("featured",()=>h.featured())),_=await _,b(),_),m=q();te(()=>{const e=`${m}/#person`,t=m+w.path;return{"@context":"https://schema.org","@graph":[{"@type":"Person","@id":e,name:d.name,url:`${m}/`,jobTitle:d.role,description:`${d.summary} ${d.about}`,email:d.email,knowsAbout:d.craft,sameAs:d.profiles.map(l=>l.url)},{"@type":"WebSite","@id":`${m}/#website`,url:`${m}/`,name:d.name,inLanguage:"en",publisher:{"@id":e}},{"@type":"ProfilePage","@id":`${t}#page`,url:t,name:d.name,isPartOf:{"@id":`${m}/#website`},mainEntity:{"@id":e},hasPart:(i.value||[]).map(l=>({"@type":"CreativeWork","@id":`${m}/projects/${l.slug}#work`,name:l.title,url:`${m}/projects/${l.slug}`,description:N(l.description)||void 0,creator:{"@id":e}}))}]}});const{measure:C,center:j}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>!g.small)}),{measure:A,center:E}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>g.small)});ne({axis:z(()=>"y")});const f=e=>{r.select(e.slug),a.push(`/projects/${e.slug}`)};re(()=>{const e=i.value||[];if(!e.length)return[];const t=Math.max(0,e.findIndex(n=>n.slug===r.returning)),l=n=>`/projects/${e[(n+e.length)%e.length].slug}`;return[l(t),l(t+1),l(t-1)]});let u=!0;const originalSyncEnv=r.syncEnv;let savedHomeGrid=null;const restoreHomeGrid=()=>{if(savedHomeGrid!==null&&r.ground){r.ground.material.uniforms.u_grid.value=savedHomeGrid;savedHomeGrid=null}};r.syncEnv=function(){if(g.small){restoreHomeGrid();return originalSyncEnv.call(r)}let result;if(!r.cards.length||!r.cards[0]?.el?.isConnected)result=originalSyncEnv.call(r);else{const first=r.cards[0],box=first.el._vrect||first.el.getBoundingClientRect(),top=(g.wh-box.height)/2,anchor={isConnected:!0,getBoundingClientRect:()=>({left:box.left,top,width:box.width,height:box.height,right:box.right,bottom:top+box.height})};r.cards[0]={el:anchor};try{result=originalSyncEnv.call(r)}finally{r.cards[0]=first}}if(r.ground){const uniforms=r.ground.material.uniforms;if(savedHomeGrid===null)savedHomeGrid=uniforms.u_grid.value;uniforms.u_grid.value=0;uniforms.u_reflA.value=0;r.core.reflectOn=!1}return result};
// Desktop and tablet run the mobile column controller itself (see
// patchHomeChunk), so the scroll position, easing, momentum, wrapping and
// parking below are the small-screen implementation unchanged. What this block
// decides is the surface that column bends.
//
// The mobile card shader displaces every vertex of a panel by
//     z += u_bulgeA * (1 - clamp(y / u_bulgeH, -1, 1)^2)
// where u_bulgeA is the renderer's own response to the track's velocity
// (setScroll -> this.bulge) and u_bulgeH is the frustum's half height. A flat
// panel cannot bend, so each panel takes the plane through that same surface at
// its own top and bottom edges: equal to the mobile curve at both edges, and
// equal to it in between to within the curvature of one panel height. The
// amplitude and half height are read from the renderer (r.bulge / r.bulgeH),
// never chosen here. Everything else in the mobile sheet - the static depth S,
// its bank, the rear lift and the door lean - is a fixed deformation rather
// than a scroll response, so it stays off and the panels stay flat and
// coplanar at rest.
const originalCardPose=r.cardPose,originalSyncTitles=r.syncTitles,originalSyncPill=r.syncPill;
const dentValues=new Map(),weldBases=new Map();
const panelChord=new WeakMap();
const restoreDents=()=>{for(const [uniform,value] of dentValues)uniform.value=value;dentValues.clear()};
const restoreWelds=()=>{for(const [mesh,base] of weldBases)mesh.quaternion.copy(base);weldBases.clear()};
// A panel never changes parent for the life of its element, so resolve track
// membership once instead of walking the DOM every frame.
const trackOf=el=>el._gvInTrack!==void 0?el._gvInTrack:(el._gvInTrack=!!el.closest(".gallery-vertical-track"));
const Vec3=r.core.camera.position.constructor,Quat=r.core.camera.quaternion.constructor;
const chordAxis=new Vec3(1,0,0),chordQuat=new Quat();
// The renderer's own multiplier for a card on a small screen (applyBulge).
const BULGE_CARD=1.3;
const unit=v=>v<-1?-1:v>1?1:v;
// Weld a caption or strip pill to the plane of its panel: same pitch, and the
// depth that plane has at the caption's own height. Its base orientation is
// written once by the renderer, so it is cached and restored.
const weld=(mesh,chord)=>{
  let base=weldBases.get(mesh);
  if(!base)weldBases.set(mesh,base=mesh.quaternion.clone());
  if(!chord){mesh.quaternion.copy(base);return}
  const dy=mesh.position.y-chord.y;
  mesh.position.y=chord.y+dy*Math.cos(chord.a);
  mesh.position.z+=chord.z+dy*Math.sin(chord.a);
  mesh.quaternion.copy(base).premultiply(chordQuat.setFromAxisAngle(chordAxis,chord.a));
};
r.cardPose=function(el){
  const pose=originalCardPose.call(r,el);
  if(!g.small&&pose&&trackOf(el)){
    // The mobile sheet deforms the panel itself; a flat panel keeps the rect
    // the column controller measured.
    pose.sheet=null;
    const dent=r.reg.get(el.dataset.id)?.mesh?.material?.uniforms?.u_dent;
    if(dent){if(!dentValues.has(dent))dentValues.set(dent,dent.value);dent.value=0}
    const amp=(r.bulge||0)*BULGE_CARD,half=r.bulgeH||0,h=pose.scale.y;
    if(Math.abs(amp)>1e-4&&half>1e-4&&h>0){
      const y0=pose.pos.y-h/2,y1=pose.pos.y+h/2,
        z0=amp*(1-unit(y0/half)**2),z1=amp*(1-unit(y1/half)**2),
        a=Math.atan((z1-z0)/(y1-y0));
      pose.pos.z+=(z0+z1)/2;
      pose.quat=chordQuat.setFromAxisAngle(chordAxis,a);
      panelChord.set(el,{y:pose.pos.y,z:pose.pos.z,a});
    }else panelChord.delete(el);
  }
  return pose;
};
r.syncTitles=function(sheet,dt){
  if(g.small){restoreDents();restoreWelds();return originalSyncTitles.call(r,sheet,dt)}
  // The shared method fades the veil out on desktop. Start from its previous
  // alpha and apply the exact mobile exponential instead, retaining its shader,
  // edge width, draw order and existing hideHome transition.
  const veil=r.veil,previous=veil?.material.uniforms.u_alpha.value;
  const result=originalSyncTitles.call(r,{A:0,W:0,D:0,V:0,T:sheet.T,C:sheet.C},dt);
  if(veil&&!r.veilOut){const alpha=veil.material.uniforms.u_alpha;alpha.value=previous+((r.texts.length?1:0)-previous)*(1-Math.exp(-8*dt))}
  for(const title of r.texts){
    const card=title.card,mesh=title.mesh;
    if(!mesh||!card||!trackOf(card)||card._parked)continue;
    weld(mesh,panelChord.get(card));
  }
  return result;
};
r.syncPill=function(pill,...args){
  const result=originalSyncPill.call(r,pill,...args);
  if(!g.small&&pill.strip&&pill.el&&trackOf(pill.el)){
    const u=pill.mesh.material.uniforms;
    u.u_sheetW.value=0;u.u_sheetD.value=0;u.u_sheetV.value=0;u.u_leanA.value=0;u.u_leanW.value=0;
    weld(pill.mesh,panelChord.get(pill.el.closest("[data-gl=card]")));
  }
  return result;
};
P(()=>{restoreDents();restoreWelds();r.cardPose=originalCardPose;r.syncTitles=originalSyncTitles;r.syncPill=originalSyncPill});
return P(()=>{u=!1,restoreHomeGrid(),r.syncEnv=originalSyncEnv}),F(async()=>{if(await G(),!u||(r.declare(),C(),A(),!i.value?.length)||(await r.booted,!u))return;const e=i.value.findIndex(t=>t.slug===r.returning);j(e>=0?e:0),E(e>=0?e:0),r.showTitles([...p.value?.children||[]].map((t,l)=>({card:t,el:t.querySelector("[data-title]"),slug:i.value[l]?.slug}))),r.showHome(v.value,i.value).then(()=>{if(!g.small)for(const card of r.cards){const clip=card.mesh.material.uniforms.u_clipOn;if(clip)clip.value=0}}),r.preloadAll(i.value),h.projects().then(t=>r.preloadThumbs(t)).catch(()=>{})}),P(()=>r.hideHome()),(e,t)=>{const l=U,n=ae;return $(),k("main",{ref_key:"root",ref:v,class:"fixed inset-0 overflow-hidden"},[B(l,null,{default:J(()=>[o("h1",null,y(c(d).name)+" — "+y(c(d).role.toLowerCase()),1),o("p",null,y(c(d).summary),1),o("p",null,y(c(d).about),1),o("p",null,y(c(d).awards)+".",1),t[3]||(t[3]=o("h2",null,"Featured work",-1)),o("ul",null,[($(!0),k(M,null,L(c(i),s=>($(),k("li",{key:`readable-${s.slug}`},[o("a",{href:`/projects/${s.slug}`},y(s.title),9,ue),c(N)(s.description)?($(),k(M,{key:0},[Q(" — "+y(c(N)(s.description)),1)],64)):Z("",!0)]))),128))]),t[4]||(t[4]=o("h2",null,"Elsewhere",-1)),o("ul",null,[t[0]||(t[0]=o("li",null,[o("a",{href:"/full"},"Full index — every project by name")],-1)),t[1]||(t[1]=o("li",null,[o("a",{href:"/newsletter"},"Newsletter")],-1)),($(!0),k(M,null,L(c(d).profiles,s=>($(),k("li",{key:s.label},[o("span",null,y(s.label))]))),128)),o("li",null,[o("span",null,"Email")]),t[2]||(t[2]=o("li",null,[o("a",{href:"/llms.txt"},"llms.txt — what this site is, and when to use it")],-1))])]),_:1}),o("div",{ref_key:"track",ref:p,class:"absolute w-full left-0 top-0 s:top-1/2 flex flex-col s:flex-row s:-translate-y-1/2 gap-y-20 s:gap-x-10 px-20 s:px-0 gallery-vertical-track"},[($(!0),k(M,null,L(c(i),s=>($(),k("article",{key:s.slug,class:"relative w-full s:h-[43.5svh] s:max-h-[55rem] s:w-auto flex-none cursor-pointer rounded-15 s:rounded-20",style:X({aspectRatio:"auto"}),"data-id":s.slug,"data-gl":"card",onClick:R=>f(s),onPointerenter:R=>c(r).tone(s.slug,!0),onPointerleave:R=>c(r).tone(s.slug,!1)},[o("p",fe,[o("span",he,y(s.title),1),B(n)])],44,de))),128))],512)],512)}}};export{ve as default};
