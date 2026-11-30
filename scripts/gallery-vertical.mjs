// Home-only desktop/tablet axis migration. The original small-screen column,
// scroll plugin, folio, shaders and gesture code remain in their original files.
const trackClass = 'absolute w-full left-0 top-0 s:top-1/2 flex flex-col s:flex-row s:-translate-y-1/2 gap-y-20 s:gap-x-10 px-20 s:px-0';
const markedTrackClass = `${trackClass} gallery-vertical-track`;
// Siena's home panel dimensions are independent in X and Y. These pixel
// values intentionally do not depend on Voyagerscape's responsive root rem.
// Sizing breakpoints are separate from the existing 650px controller switch.
const css = `
.gallery-vertical-track{box-sizing:border-box;top:0;left:0;right:0;width:min(100%,1920px);margin-inline:auto;padding:0 16px;transform:none;flex-direction:column;align-items:center;row-gap:6.4px}
.gallery-vertical-track>article{width:100%;height:calc(90svh - 16px);max-height:none;aspect-ratio:auto}
@media (min-width:480px){
.gallery-vertical-track{padding-inline:24px;row-gap:38.4px}
.gallery-vertical-track>article{height:calc(85vh - 96px)}
}
@media (min-width:768px){
.gallery-vertical-track{padding-inline:60.8px}
}`;

function replaceOnce(text, from, to, name) {
  const count = text.split(from).length - 1;
  if (count !== 1) throw new Error(`${name}: expected one occurrence, got ${count}`);
  return text.replace(from, to);
}

// The carousel is a home-only controller enabled exclusively by !resize.small.
// It mirrors the original wrapping/smoothing logic on Y and reports virtual
// rects for the existing WebGL bridge, without touching the mobile column.
const verticalController = `ie=({track:S,velocity:_,enabled:b=!0})=>{
  const {$event:r,$resize:h}=I(),g=.1,a={t:0,a:0};
  let w=null,v=0,p=null,i=0;
  const m=()=>{
    if(!c(b)||!S.value)return;
    const f=[...S.value.children];
    // Tag the panels this controller owns so the per-frame hooks can test
    // membership with a property read instead of walking the DOM each frame.
    for(const n of f)n.style.transform="",n._vrect=null,n._gvTrack=S.value;
    const u=h.wh;
    w=f.map(n=>{const s=O(n);return{el:n,start:s.top-u,end:s.bottom,out:!0,y:NaN,base:{left:s.left,top:s.top,width:s.width,height:s.height}}});
    if(!w.length)return;
    const e=parseFloat(getComputedStyle(S.value).rowGap)||0,t=w[0];
    v=w[w.length-1].end+e-(t.start+u);
    p!==null&&Math.abs(u-i)>.5?j(p):C(w,v,a.a,!0);
  };
  const C=(f,u,e,t=!1)=>{
    if(!f||u<=0)return;
    // Match the mobile column's quarter-viewport parking margin.
    const l=h.wh*.25;
    for(const n of f){
      const s=V.utils.wrap(-(u-n.end),n.end,e);
      if(s>n.start-l&&s<n.end+l||t)n.out=!1,n.el._parked=!1;
      else if(n.out){n.el._parked=!0;continue}else n.out=!0;
      // A settled panel would otherwise rewrite the same translate3d every
      // frame; an identical transform still costs a style invalidation and a
      // compositing update, so only touch the panel when it actually moved.
      if(n.y===s)continue;
      n.y=s;
      const x=n.el._vrect||(n.el._vrect={});
      x.left=n.base.left,x.top=n.base.top-s,x.width=n.base.width,x.height=n.base.height;
      x.right=x.left+x.width,x.bottom=x.top+x.height;
      n.el.style.transform=\`translate3d(0px, \${-s}px, 0px)\`;
    }
  };
  const j=f=>{
    if(!c(b))return;
    const u=w?.[f];
    u&&(a.t=a.a=(u.start+h.wh+u.end)/2-h.wh/2,p=f,i=h.wh,C(w,v,a.a,!0));
  };
  const A=({deltaY:f,event:e})=>{
    // The mobile column accepts the full input delta and suppresses scroll
    // while navigation is active. Its inertia remains in the shared plugin.
    if(!c(b)||e?.ctrlKey||__galleryInput.nav)return;
    a.t+=f;
  };
  const E=({ratio:f})=>{
    if(!c(b))return;
    const u=Math.min(f,2);
    a.a=ee(a.a,a.t,g*u),a.a=Math.round(a.a*100)/100,_?.(a.t-a.a),C(w,v,a.a);
  };
  return F(()=>{r.on("vs",A),r.on("tick",E),r.on("resize",m)}),
    P(()=>{r.off("vs",A),r.off("tick",E),r.off("resize",m)}),{measure:m,center:j};
}`;

// Scoped to this home component's lifetime. The card shader already supports a
// flat plane when its ribbon/lean widths and hover dent are zero. Keep the
// original shader and mesh; do not change shared mobile/project rendering.
// Titles and strip pills must receive the same flat pose as their card, while
// the floor continues using its original perspective sheet settings.
const flatHomeCards = `
const originalCardPose=r.cardPose,originalSyncTitles=r.syncTitles,originalSyncPill=r.syncPill;
const originalDesktopColumnDelta=r.desktopColumnDelta;
const dentValues=new Map(),attachmentRotations=new Map();
const horizontalAxis=r.core.camera.position.clone().set(1,0,0);
let homeColumnDelta=0;
// Mobile's quadratic Z field: use its value AND its local derivative at the
// card centre. A rigid tangent plane matches centre depth and orientation while
// never applying that nonlinear field to individual vertices.
r.desktopColumnDelta=delta=>{homeColumnDelta=delta};
const quaternion=r.core.camera.quaternion.constructor,poseQuat=new quaternion(),tiltQuat=new quaternion();
const fieldCache=new WeakMap(),emptyField={depth:0,angle:0,y:0};
// sheet().H is tan(fov/2) * camera z. Deriving it directly keeps the camera's
// current value (routes can move it) without allocating a sheet object, and the
// measured rect the controller already publishes removes the layout read.
const sheetHalfHeight=()=>Math.tan(r.core.camera.fov*Math.PI/360)*r.core.camera.position.z;
// One card asks for its field three times a frame (its own pose, its title and
// its strip pill). Both inputs are identical within a frame, so memoise it.
const cardField=el=>{
  if(g.small||!el?.isConnected||!el._gvTrack||!g.wh)return emptyField;
  const box=el._vrect;
  if(!box)return emptyField;
  const hit=fieldCache.get(el);
  if(hit&&hit.delta===homeColumnDelta&&hit.top===box.top)return hit.field;
  const halfHeight=sheetHalfHeight();
  const y=halfHeight*(1-2*(box.top+box.height/2)/g.wh);
  const t=Math.max(-1,Math.min(1,y/halfHeight)),v=Math.tanh(homeColumnDelta/500);
  const amplitude=v*Math.abs(v)*.22*halfHeight*1.3;
  const slope=Math.abs(t)<1?-2*amplitude*t/halfHeight:0;
  const field={depth:amplitude*(1-t*t),angle:Math.atan(slope),y};
  fieldCache.set(el,{delta:homeColumnDelta,top:box.top,field});
  return field;
};
// Apply the same rigid transformation about the card centre to its caption or
// strip pill. Save their prior orientations so mobile and route changes restore
// the original meshes, rather than inheriting desktop's temporary tilt.
const followCard=(mesh,el)=>{
  if(!mesh||!el)return;
  const field=cardField(el),dy=mesh.position.y-field.y;
  mesh.position.y=field.y+Math.cos(field.angle)*dy;
  mesh.position.z+=field.depth+Math.sin(field.angle)*dy;
  let base=attachmentRotations.get(mesh);
  if(!base)attachmentRotations.set(mesh,base=mesh.quaternion.clone());
  mesh.quaternion.copy(base).multiply(tiltQuat.setFromAxisAngle(horizontalAxis,field.angle));
};
const restoreDents=()=>{for(const [uniform,value] of dentValues)uniform.value=value;dentValues.clear()};
const restoreRotations=()=>{for(const [mesh,rotation] of attachmentRotations)mesh.quaternion.copy(rotation);attachmentRotations.clear()};
r.cardPose=function(el){
  const pose=originalCardPose.call(r,el);
  if(!g.small&&pose&&el?._gvTrack){
    pose.sheet=null;
    const field=cardField(el),card=r.reg.get(el.dataset.id);
    pose.pos.z+=field.depth;
    // applyPose copies this immediately; a shared scratch quaternion avoids an
    // allocation per card per frame.
    if(card?.mesh)pose.quat=poseQuat.setFromAxisAngle(horizontalAxis,field.angle);
    const dent=card?.mesh?.material?.uniforms?.u_dent;
    if(dent){if(!dentValues.has(dent))dentValues.set(dent,dent.value);dent.value=0}
  }
  return pose;
};
r.syncTitles=function(sheet,dt){
  if(g.small){restoreDents();restoreRotations();return originalSyncTitles.call(r,sheet,dt)}
  // The shared method fades the veil out on desktop. Start from its previous
  // alpha and apply the exact mobile exponential instead, retaining its shader,
  // edge width, draw order and existing hideHome transition.
  const veil=r.veil,previous=veil?.material.uniforms.u_alpha.value;
  const result=originalSyncTitles.call(r,{A:0,W:0,D:0,V:0,T:sheet.T,C:sheet.C},dt);
  if(veil&&!r.veilOut){const alpha=veil.material.uniforms.u_alpha;alpha.value=previous+((r.texts.length?1:0)-previous)*(1-Math.exp(-8*dt))}
  for(const title of r.texts)if(title.card&&!title.card._parked&&title.card._gvTrack)followCard(title.mesh,title.card);
  return result;
};
r.syncPill=function(pill,...args){
  const result=originalSyncPill.call(r,pill,...args);
  if(!g.small&&pill.strip&&pill.el){
    // A pill never changes parent for the life of its element, so resolve the
    // track and its card once instead of twice per frame.
    const el=pill.el,
      inTrack=el._gvInTrack!==void 0?el._gvInTrack:(el._gvInTrack=!!el.closest(".gallery-vertical-track"));
    if(inTrack){
      const u=pill.mesh.material.uniforms;
      u.u_sheetW.value=0;u.u_sheetD.value=0;u.u_sheetV.value=0;u.u_leanA.value=0;u.u_leanW.value=0;
      const card=el._gvCard||(el._gvCard=el.closest('[data-gl="card"]'));
      followCard(pill.mesh,card);
    }
  }
  return result;
};
P(()=>{restoreDents();restoreRotations();r.cardPose=originalCardPose;r.syncTitles=originalSyncTitles;r.syncPill=originalSyncPill;if(originalDesktopColumnDelta===undefined)delete r.desktopColumnDelta;else r.desktopColumnDelta=originalDesktopColumnDelta});
`;

export function patchHomeChunk(input) {
  let out = replaceOnce(input, trackClass, markedTrackClass, 'home track class');
  // Do not carry the former Casa aspect into the home component on hydration.
  out = replaceOnce(out, 'style:X({aspectRatio:`2048 / 1204`}),"data-id":s.slug,"data-gl":"card"', 'style:X({aspectRatio:"auto"}),"data-id":s.slug,"data-gl":"card"', 'home card aspect');
  const start = out.indexOf('ie=({track:S,velocity:_');
  const end = out.indexOf(',ue=["href"]', start);
  if (start < 0 || end < 0 || out.indexOf('ie=({track:S,velocity:_', start + 1) !== -1) throw new Error('home carousel boundary changed');
  out = out.slice(0, start) + verticalController + out.slice(end);
  out = replaceOnce(out, 'c as ne}from"./CSMsEA09.js"', 'c as ne,e as __galleryInput}from"./CSMsEA09.js"', 'home navigation input guard');
  out = replaceOnce(out, 'ne({axis:z(()=>g.small?"y":"x")})', 'ne({axis:z(()=>"y")})', 'home mouse drag axis');
  out = replaceOnce(out, 'ie({track:p,velocity:e=>r.setVelocity(e),enabled:z(()=>!g.small)})', 'ie({track:p,velocity:e=>{r.setVelocity(e);r.desktopColumnDelta?.(e)},enabled:z(()=>!g.small)})', 'desktop column residual');
  // Intro bars can be reattached to offscreen cards before their bar clip is
  // cleared. Clear that stale intro clip once the desktop home cards register.
  out = replaceOnce(out, 'r.showHome(v.value,i.value),r.preloadAll(i.value)', 'r.showHome(v.value,i.value).then(()=>{if(!g.small)for(const card of r.cards){const clip=card.mesh.material.uniforms.u_clipOn;if(clip)clip.value=0}}),r.preloadAll(i.value)', 'home intro clip cleanup');
  // The shared floor assumes cards[0] remains at a constant Y in a horizontal
  // row. On the vertical home track that card can wrap thousands of pixels away,
  // which also displaces the reflection camera. Anchor the floor to the centre
  // of the viewport for this route only; restore the original method on unmount.
  // The small-screen branch always calls the original with the original cards.
  // The floor shader's u_grid adds the perspective lines, and u_reflA adds
  // reflections only within those lines. Preserve its underlying lighting but
  // suppress both contributions and the reflection pass on desktop home only.
  // Restore the original grid setting when returning to mobile or leaving home.
  out = replaceOnce(out, 'let u=!0;return P(()=>u=!1),F(async()=>{', 'let u=!0;const originalSyncEnv=r.syncEnv;let savedHomeGrid=null;const restoreHomeGrid=()=>{if(savedHomeGrid!==null&&r.ground){r.ground.material.uniforms.u_grid.value=savedHomeGrid;savedHomeGrid=null}};r.syncEnv=function(){if(g.small){restoreHomeGrid();return originalSyncEnv.call(r)}let result;if(!r.cards.length||!r.cards[0]?.el?.isConnected)result=originalSyncEnv.call(r);else{const first=r.cards[0],box=first.el._vrect||first.el.getBoundingClientRect(),top=(g.wh-box.height)/2,anchor={isConnected:!0,getBoundingClientRect:()=>({left:box.left,top,width:box.width,height:box.height,right:box.right,bottom:top+box.height})};r.cards[0]={el:anchor};try{result=originalSyncEnv.call(r)}finally{r.cards[0]=first}}if(r.ground){const uniforms=r.ground.material.uniforms;if(savedHomeGrid===null)savedHomeGrid=uniforms.u_grid.value;uniforms.u_grid.value=0;uniforms.u_reflA.value=0;r.core.reflectOn=!1}return result};return P(()=>{u=!1,restoreHomeGrid(),r.syncEnv=originalSyncEnv}),F(async()=>{', 'home floor anchor');
  out = replaceOnce(out, 'return P(()=>{u=!1,restoreHomeGrid(),r.syncEnv=originalSyncEnv}),F(async()=>{', flatHomeCards + 'return P(()=>{u=!1,restoreHomeGrid(),r.syncEnv=originalSyncEnv}),F(async()=>{', 'flat home card lifecycle');
  // Injected once by the home route module for client-side navigation; the same
  // stylesheet is already in the home SSR head before the first paint.
  return `if(typeof document!=="undefined"&&!document.getElementById("gallery-vertical-style")){const e=document.createElement("style");e.id="gallery-vertical-style";e.textContent=${JSON.stringify(css)};document.head.appendChild(e)}\n` + out;
}

export function patchHomeHtml(html) {
  let out = replaceOnce(html, trackClass, markedTrackClass, 'SSR home track class');
  let count = 0;
  out = out.replace(/(<article\b[^>]*?)style="aspect-ratio:2048 \/ 1204;"([^>]*?data-gl="card")/g,
    (_, before, after) => { count++; return `${before}style="aspect-ratio:auto;"${after}`; });
  if (count !== 8) throw new Error(`SSR home card aspect: expected 8, got ${count}`);
  return replaceOnce(out, '</head>', `<style id="gallery-vertical-style">${css}</style></head>`, 'SSR home geometry style');
}
