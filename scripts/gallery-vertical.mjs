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

const flatHomeCards = `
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
  const pose=originalCardPose.call(r,el);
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
  const result=originalSyncTitles.call(r,{A:0,W:0,D:0,V:0,T:sheet.T,C:sheet.C},dt);
  if(veil&&!r.veilOut){const alpha=veil.material.uniforms.u_alpha;alpha.value=previous+((r.texts.length?1:0)-previous)*(1-Math.exp(-8*dt))}
  return result;
};
r.syncPill=function(pill,...args){
  const result=originalSyncPill.call(r,pill,...args);
  if(!g.small&&pill.strip&&pill.el&&trackOf(pill.el)&&pill.mesh){
    const u=pill.mesh.material.uniforms;
    homeSurface.add(u);
    u.u_sheetW.value=0;u.u_sheetD.value=0;u.u_sheetV.value=0;u.u_leanA.value=0;u.u_leanW.value=0;
    u.u_bulgeA.value=(r.bulge||0)*BULGE_CARD;u.u_bulgeH.value=r.bulgeH||0;
  }
  return result;
};
P(()=>{restoreDents();r.cardPose=originalCardPose;r.syncTitles=originalSyncTitles;r.syncPill=originalSyncPill;r.applyBulge=originalApplyBulge});
`;

export function patchHomeChunk(input) {
  let out = replaceOnce(input, trackClass, markedTrackClass, 'home track class');
  // Do not carry the former Casa aspect into the home component on hydration.
  out = replaceOnce(out, 'style:X({aspectRatio:`2048 / 1204`}),"data-id":s.slug,"data-gl":"card"', 'style:X({aspectRatio:"auto"}),"data-id":s.slug,"data-gl":"card"', 'home card aspect');
  // Desktop and tablet run the mobile column controller itself, on the same
  // track element and through the same velocity callback (setScroll), so the
  // scroll position, easing, momentum, wrapping, parking and the surface the
  // renderer bends the panels with are the small-screen implementation
  // unchanged. Only the enabled predicate differs between the two instances.
  out = replaceOnce(out,
    'const{measure:C,center:j}=ie({track:p,velocity:e=>r.setVelocity(e),enabled:z(()=>!g.small)}),{measure:A,center:E}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>g.small)});',
    'const{measure:C,center:j}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>!g.small)}),{measure:A,center:E}=se({inner:p,outer:v,velocity:e=>r.setScroll(e),enabled:z(()=>g.small)});',
    'home column controller');
  // The column owns the pointer delta on its own axis; on this route the
  // sequence is vertical on every viewport.
  out = replaceOnce(out, 'ne({axis:z(()=>g.small?"y":"x")})', 'ne({axis:z(()=>"y")})', 'home mouse drag axis');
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
