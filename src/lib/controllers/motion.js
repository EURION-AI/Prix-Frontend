export function initMotion(scope) {
  const root=document.documentElement;
  const $=selector=>document.querySelector(selector);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  if(!window.gsap||!window.ScrollTrigger){
    root.classList.remove("booting");
    all(".motion-key").forEach(b=>b.style.display="none");
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ignoreMobileResize:true});
  const gate=$("#motion-key"), reduced=matchMedia("(prefers-reduced-motion:reduce)");
  const intro=$(".launch"), mark=$(".boot-box"), stage=$(".machine");
  const replay=$("#replay-key"), workflow=$("#workflow");
  const skip=$("#skip-intro"), play=$("#play-intro"), veil=$(".launch-veil");
  const title=$(".boot-name"), wireArt=$(".boot-wires"), meter=$(".boot-meter i");
  const mast=$(".mast"), cap=$(".cap-motion");
  const leads=all(".lead"), signals=all(".signal"), halos=all(".glimmer");
  const ink=$(".stamp use"), side=$(".extrusion"), rim=$(".rim"), face=$(".face"), bevel=$(".bevel");
  const resetButton=$("#reset-intro");
  const limit=t=>Math.max(0,Math.min(1,t));
  const ramp=(x,a,b)=>limit((x-a)/(b-a));
  const soft=t=>t*t*(3-2*t);
  const interpolate=(a,b,t)=>a+(b-a)*t;
  const segment=(x,a,b)=>soft(ramp(x,a,b));
  const total=240;
  const playhead={frame:0};
  let disabled=reduced.matches,showing=true,ready=false,storyInk,sceneObserver;
  let scrub,player,packets,geometry,last=-1,distance=0,hasPower=false;
  let available=null;

  const phone=matchMedia("(max-width:760px), (pointer:coarse) and (max-height:560px)");
  let pausedByUser=false;
  const reveal=[
    [mast,.64,.82,0],
    [$(".silkscreen"),.46,.74,0],
    [$(".board-label"),.63,.79,10],
    [$(".power-state"),.72,.85,6],
    [$(".readout"),.56,.79,0],
    [$(".plate"),.59,.83,0],
    [$(".compat"),.82,.98,23],
    [gate,.86,.98,4],
    [$("#sound-key"),.86,.98,4],
    [replay,.86,.98,4]
  ];
  const letters=all(".draft-ink path");
  const handles=$(".handles");
  const paths=all(".boot-wires path.boot-trace");
  for(const item of [...paths,...leads])item.setAttribute("stroke-dasharray","1 1");
  const relief=Array.from({length:6},(_,i)=>{
    const el=ink.cloneNode(false);
    el.setAttribute("fill",i?"#593454":"#76861e");
    ink.before(el);
    scope.onDispose(() => el.remove());
    return el;
  });
  relief.push(ink);
  // Each frame reprojects the same square and extruded logo into the board's
  // isometric coordinate system. At 45 degrees the face matches draw.mjs.
  function project(t){
    const turn=Math.PI/4*t;
    const pitch=interpolate(.22,Math.acos(.5625),t);
    const c=Math.cos(turn),s=Math.sin(turn), foreshortening=Math.cos(pitch);
    const depth=37.5*Math.sin(pitch), h=132.58, edge=h-35.36;
    const v=(x,y,d=0)=>((c*x+s*y).toFixed(2)+" "+((c*y-s*x)*foreshortening+d).toFixed(2));
    // Sculpted chamfered octagon (non-square silicon wafer) with smooth rounded corners.
    const outline=(a,b,d)=>{
      const cut=a*0.40, cr=Math.max(8,a*0.125), diag=cr*0.7071;
      const verts=[
        [-a+cut,-a],[a-cut,-a],
        [a,-a+cut],[a,a-cut],
        [a-cut,a],[-a+cut,a],
        [-a,a-cut],[-a,-a+cut]
      ];
      let out="";
      for(let i=0;i<8;i++){
        const pp=verts[(i+7)%8], p=verts[i], pn=verts[(i+1)%8];
        const l1=Math.hypot(pp[0]-p[0],pp[1]-p[1]), l2=Math.hypot(pn[0]-p[0],pn[1]-p[1]);
        const r=Math.min(cr,l1*.35,l2*.35);
        const ax=p[0]+(pp[0]-p[0])/l1*r, ay=p[1]+(pp[1]-p[1])/l1*r;
        const bx=p[0]+(pn[0]-p[0])/l2*r, by=p[1]+(pn[1]-p[1])/l2*r;
        out+=(i?"L":"M")+v(ax,ay,d)+"Q"+v(p[0],p[1],d)+" "+v(bx,by,d);
      }
      return out+"Z";
    };
    side.setAttribute("d",outline(h,edge,depth)+outline(h,edge,depth/2));
    rim.setAttribute("d",outline(h,edge,depth-1.8));
    face.setAttribute("d",outline(h,edge,0));
    bevel.setAttribute("d",outline(h-1.75,edge-1.75,0));
    const k=3.5355;
    for(const [i,piece] of relief.entries()){
      piece.setAttribute("transform","matrix("+[c*k,-s*k*foreshortening,s*k,c*k*foreshortening,
        v(-66.7,-59.16,(6-i)*Math.sin(pitch)*1.21)].join(" ")+")");
    }
  }
  // Soft isometric dust ring around the bottom rim of the citron keycap.
  // Shared between the landing bounce and interactive chip presses.
  const cloudShapes=[
    "M-20 2Q-27-9-12-13Q-7-24 6-17Q20-16 18-4Q28 3 15 11Q3 16-9 11Q-18 12-20 2Z",
    "M-22 1Q-24-11-9-15Q2-22 14-12Q25-8 21 3Q19 14 5 13Q-9 17-17 9Q-24 8-22 1Z",
    "M-17 3Q-24-7-10-12Q-2-20 10-14Q22-11 19 0Q24 9 11 12Q-2 15-12 10Q-19 10-17 3Z"
  ];
  function buildDust(count,offset=0){
    const pool=[];
    for(let i=0;i<count;i++){
      const cloud=i%3!==0;
      const idx=i+offset;
      const k=((idx*37)%29)/29;
      const angle=((i+.5)/count)*Math.PI*2+Math.sin(idx*11.3)*.12;
      const cos=Math.cos(angle),sin=Math.sin(angle);
      const front=sin>=-0.12;
      const el=document.createElementNS("http://www.w3.org/2000/svg",cloud?"path":"circle");
      if(cloud){
        el.setAttribute("d",cloudShapes[idx%cloudShapes.length]);
        el.setAttribute("filter","url(#px-contact)");
      }else el.setAttribute("r",String(2.0+(idx%3)*.85));
      el.setAttribute("class",cloud?"powder":"spark");
      el.setAttribute("opacity","0");
      $(front?".dust-front":".dust-behind").appendChild(el);
      scope.onDispose(() => el.remove());
      // Base wraps just outside the isometric bottom rim of the citron cap.
      const bx=cos*(154+k*18);
      const by=342+sin*(62+k*10);
      pool.push({
        el,cloud,k,bx,by,
        dx:cos*(cloud?82+k*68:102+k*82),
        dy:sin*(cloud?36+k*28:44+k*34)-(cloud?18+k*28:28+k*36),
        delay:Math.abs(Math.sin(idx*7.13))*.09,
        life:.86+k*.14,
        spin:Math.sin(idx*5.7)*16
      });
    }
    return pool;
  }
  const dust=buildDust(36,0);
  const clickDust=buildDust(32,100);
  let clickTween=null;
  const clickHead={t:0};
  function renderDust(pool,raw,strength=1){
    for(const p of pool){
      const t=limit((raw-p.delay)/p.life);
      if(t<=0||t>=1){
        p.el.setAttribute("opacity","0");
        continue;
      }
      const spread=1-(1-t)**3.2;
      const fade=segment(t,0,.12)*(1-soft(t));
      const x=p.bx+p.dx*spread;
      const y=p.by+p.dy*spread;
      const scale=p.cloud?(.44+spread*1.48)*(0.82+strength*.2):(1.15-t*.85);
      const alpha=(p.cloud?.72:.96)*strength*fade;
      p.el.setAttribute("opacity",alpha.toFixed(3));
      p.el.setAttribute("transform",`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(p.spin*spread).toFixed(1)}) scale(${scale.toFixed(3)})`);
    }
  }
  function powder(p){
    if(p<=.61||p>=.93){
      renderDust(dust,0,0);
      return;
    }
    // Primary drop puff at p=0.633, plus a lighter settle puff at p=0.75.
    const primary=ramp(p,.625,.86);
    const settle=ramp(p,.74,.91);
    if(p<.74)renderDust(dust,primary,1);
    else{
      for(const item of dust){
        const t1=limit((primary-item.delay)/item.life);
        const t2=limit((settle-item.delay)/item.life);
        const s1=1-(1-t1)**3.2, s2=1-(1-t2)**3.2;
        const a1=t1>0&&t1<1?(item.cloud?.72:.96)*segment(t1,0,.12)*(1-soft(t1)):0;
        const a2=t2>0&&t2<1?(item.cloud?.42:.68)*segment(t2,0,.12)*(1-soft(t2)):0;
        const useSecond=a2>a1;
        const t=useSecond?t2:t1, sp=useSecond?s2:s1, a=Math.max(a1,a2);
        if(a<=0.002){item.el.setAttribute("opacity","0");continue;}
        const x=item.bx+item.dx*sp, y=item.by+item.dy*sp;
        const sc=item.cloud?(.42+sp*(useSecond?1.15:1.48)):(1.12-t*.82);
        item.el.setAttribute("opacity",a.toFixed(3));
        item.el.setAttribute("transform",`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(item.spin*sp).toFixed(1)}) scale(${sc.toFixed(3)})`);
      }
    }
  }
  function triggerClickDust(){
    if(pausedByUser)return;
    clickTween?.kill();
    clickHead.t=0;
    clickTween=gsap.to(clickHead,{
      t:1.12,duration:.95,ease:"none",
      onUpdate:()=>renderDust(clickDust,clickHead.t,1),
      onComplete:()=>{renderDust(clickDust,0,0);clickTween=null}
    });
  }
  scope.listen(document,"prix-dust",triggerClickDust);
  function electricity(){
    if(packets)packets.paused(!hasPower||pausedByUser||!showing||document.hidden);
  }
  function power(on){
    if(hasPower===on)return;
    hasPower=on;
    stage.classList.toggle("powered",on);
    if(!on){
      packets?.kill();
      packets=null;
      for(const el of [...signals,...halos])el.setAttribute("stroke-dashoffset",".18");
      return;
    }
    packets=gsap.timeline();
    for(const [index,i] of [0,2,1,3].entries()){
      // A full dash period gives a continuous loop with no blank frame.
      const phase=.155*index;
      signals[i].setAttribute("stroke-dasharray",".125 .495");
      halos[i].setAttribute("stroke-dasharray",".19 .43");
      packets.fromTo([halos[i],signals[i]],{attr:{"stroke-dashoffset":phase}},
        {attr:{"stroke-dashoffset":phase-.62},duration:disabled?3.4:1.32,repeat:-1,ease:"none"},0);
    }
    electricity();
  }
  function capHeight(p){
    if(p<.51)return interpolate(-75,-56,segment(p,.32,.51));
    if(p<.55)return interpolate(-56,-70,segment(p,.51,.55));
    if(p<=.633)return -70+126*ramp(p,.55,.633)**2;
    if(p<.695)return 56-68*(1-(1-ramp(p,.633,.695))**2);
    if(p<.75)return -12+41*ramp(p,.695,.75)**2;
    if(p<.78)return 29-17*segment(p,.75,.78);
    return 12+7*segment(p,.78,.823);
  }
  function focusScene(open){
    if(available===open)return;
    available=open;
    mast.inert=!open;
    $("main").inert=!open;
    $("footer").inert=!open;
    $(".skip").inert=!open;
    skip.tabIndex=play.tabIndex=open?-1:0;
  }
  // Keep the projected silhouette fixed to the real SVG port across aspect ratios.
  function measure(){
    const box=stage.getBoundingClientRect(),u=box.width/762;
    geometry={x:box.left+381*u,y:box.top+Math.max(0,scrollY-distance)+234*u,u,
      size:Math.min(245,innerWidth*.46,innerHeight*.254)/265};
  }
  function frame(force=false){
    // Motion preferences govern ambient effects. A deliberate scroll always
    // has all 241 positions, including on reload and after a pause.
    const n=Math.round(playhead.frame);
    if(n===last&&!force)return;
    const p=n/total,old=last/total;
    intro.classList.toggle("at-start",n===0);
    last=n;
    const y=pausedByUser ? interpolate(-75,19,segment(p,.46,.74)) : capHeight(p);
    intro.style.display=p<.94?"grid":"none";
    intro.dataset.frame=String(n);
    if(p<.94){
      const fade=1-segment(p,.24,.58);
      veil.style.opacity=fade;
      resetButton.hidden=true;
      wireArt.style.opacity=1-segment(p,.12,.37);
      title.style.opacity=1-segment(p,.015,.21);
      title.style.transform="translateY("+(-32*segment(p,0,.26))+"px)";
      skip.style.opacity=.9*(1-segment(p,.34,.5));
      skip.style.visibility=p<.5?"visible":"hidden";
      play.style.opacity=1-segment(p,.05,.27);
      play.style.visibility=p<.27?"visible":"hidden";
      meter.style.transform="scaleX("+p+")";
      meter.parentElement.style.opacity=1-segment(p,.75,.94);
      for(const [i,path] of paths.entries()){
        path.setAttribute("stroke-dashoffset",String(-segment(p,.015*i,.245+i*.025)));
      }
      mark.style.opacity=1-segment(p,.484,.523);
      if(p<=.53){
        const shape=segment(p,.01,.48), align=segment(p,.12,.488);
        const {x:cx,y:cy,u,size}=geometry;
        const x=interpolate(innerWidth/2,cx,align);
        const lift=(disabled?0:Math.min(innerHeight*.13,106))*Math.sin(Math.PI*segment(p,0,.49));
        const top=interpolate(innerHeight*.42,cy+y*u,segment(p,.025,.484))-lift;
        const small=Math.min(size*.68,u*.85);
        const scale=interpolate(interpolate(size,small,segment(p,0,.22)),u,segment(p,.205,.48));
        project(shape);
        mark.style.transform="translate3d("+x+"px,"+top+"px,0) scale("+scale+") translate(-50%,-50%)";
      }
    }
    cap.setAttribute("transform","translate(0 "+y+")");
    cap.setAttribute("opacity",String(segment(p,.46,.48)));
    for(const [i,lead] of leads.entries()){
      lead.setAttribute("stroke-dashoffset",String(1-segment(p,.635+.014*i,.78+.016*i)));
    }
    if(force||Math.max(p,old)>.60&&Math.min(p,old)<.94)powder(pausedByUser?0:p);
    power(p>=.72);
    for(const [el,a,b,y] of reveal){
      const amount=segment(p,a,b);
      el.style.opacity=amount===1?"":String(amount);
      el.style.visibility=amount===0?"hidden":"";
      if(y)el.style.translate=amount===1?"":"0 "+(1-amount)*y+"px";
    }
    for(const [i,path] of letters.entries()){
      path.setAttribute("stroke-dashoffset",String(1-segment(p,.72+i*.019,.92+i*.019)));
    }
    handles.style.opacity=segment(p,.866,.98);
    $("#matrix").style.clipPath="inset(0 "+100*(1-segment(p,.65,.85))+"% 0 0)";
    focusScene(p>=.79);
  }
  // Use the full text as the accessible source while revealing glyphs in order.
  function writeStep(n){
    storyInk?.progress(1).kill();
    if(pausedByUser)return;
    const group=[
      "#diff .file pre span, #diff .test-result",
      "#map .source code, #map .modules code, #map .note",
      "#checks .fail code, #checks .fail small, #checks .pass code, #checks .pass small",
      "#decision .comment b, #decision p, #decision .file pre span"
    ][n];
    const targets=all(group);
    storyInk=gsap.timeline();
    const curtain=$("#scene-reveal path"), view=$(group.split(" ")[0]);
    const wipe={edge:0};
    if(!disabled)storyInk.set(view,{clipPath:"url(#scene-reveal)"});
    if(!disabled)storyInk.to(wipe,{edge:1.15,duration:.38,ease:"power2.out",onUpdate:()=>{
      const k=wipe.edge;
      curtain.setAttribute("d","M0 0H"+k+"Q"+(k-.21)+" .5 "+k+" 1H0Z");
    },onComplete:()=>{view.style.clipPath=""}});
    for(const item of targets){
      const width=item.textContent.length;
      const time=Math.max(.24,Math.min(.66,width*.017));
      storyInk.fromTo(item,{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",ease:"steps("+Math.max(disabled?Math.ceil(width/3):width,1)+")",duration:time,clearProps:"clipPath"});
    }
  }
  scope.listen(workflow,"reviewstep",e=>{if(ready)writeStep(e.detail)});
  scope.listen(workflow,"holdtyping",()=>storyInk?.progress(1));
  scope.listen(workflow,"resumetyping",()=>{if(ready)writeStep(+workflow.dataset.current)});
  sceneObserver=scope.observer(IntersectionObserver, entries=>{
    if(!ready && entries[0].isIntersecting){
      ready=true;
      writeStep(+workflow.dataset.current);
      sceneObserver.disconnect();
    }
  },{threshold:.4});
  sceneObserver.observe($(".review"));
  function stopPlayback(){player?.kill();player=null}
  const seek=value=>document.dispatchEvent(new CustomEvent("prix-seek",{detail:value}));
  function skipToPage(){
    stopPlayback();
    seek(distance);
    scrub?.scrollTrigger.getTween()?.progress?.(1);
    playhead.frame=total;
    frame(true);
    $(".mast .wordmark").focus({preventScroll:true});
  }
  // Auto-playing opening advances the tile directly on both desktop and mobile.
  // No spacer, simulated wheel input or repeated window.scrollTo calls are needed.
  function playOpening(){
    stopPlayback();
    player=gsap.to(playhead,{
      frame:total,delay:.38,duration:disabled?1.15:2.85,ease:"power1.inOut",
      onUpdate:()=>frame(),onComplete:()=>{player=null;frame(true)}
    });
  }
  function layout(){
    // Opening is always automated with zero scroll track on desktop and mobile.
    distance=0;
    root.style.setProperty("--opening-distance",distance+"px");
    measure();
    frame(true);
  }
  function setup(){
    stopPlayback();
    scrub?.scrollTrigger.kill();
    scrub?.kill();
    scrub=null;
    document.body.classList.toggle("still",disabled);
    root.classList.toggle("allow-motion",!disabled);
    root.classList.add("scroll-opening","auto-opening");
    root.classList.toggle("phone-opening",phone.matches);
    document.body.classList.toggle("beam-paused",pausedByUser);
    const label=disabled?"Play animations":"Pause animations";
    gate.setAttribute("aria-label",label);
    gate.title=label;
    gate.querySelector("use").setAttribute("href",disabled?"#play":"#pause");
    layout();
    playhead.frame=total;
    frame(true);
    root.classList.remove("booting");
    document.dispatchEvent(new Event("prix-motion"));
    scope.frame(()=>ScrollTrigger.refresh());
  }
  gate.onclick=()=>{
    const offset=scrollY-distance;
    disabled=!disabled;
    pausedByUser=disabled;
    power(false);
    setup();
    seek(distance+Math.max(0,offset));
  };
  function progressGuard(){
    ScrollTrigger.clearScrollMemory("manual");
    if("scrollRestoration" in history)history.scrollRestoration="manual";
  }
  function resetIntro(){
    stopPlayback();
    document.dispatchEvent(new Event("prix-home"));
    ScrollTrigger.update();
    playhead.frame=0;
    progressGuard();
    measure();
    frame(true);
    playOpening();
  }
  replay.onclick=resetButton.onclick=resetIntro;
  scope.listen(document,"prix-reset",resetIntro);
  scope.listen($(".skip"),"click",e=>{
    e.preventDefault();
    e.stopImmediatePropagation();
    skipToPage();
    $("#main").tabIndex=-1;
    $("#main").focus({preventScroll:true});
  },true);
  skip.onclick=skipToPage;
  play.onclick=playOpening;
  function interruptIntro(){
    if(player){stopPlayback();playhead.frame=total;frame(true)}
  }
  for(const e of ["wheel","touchmove"])scope.listen(window,e,interruptIntro,{passive:true});
  scope.listen(document,"keydown",e=>{
    if(e.key==="Escape"&&!available){e.preventDefault();skipToPage();return}
    if(e.key==="Tab"&&!available&&skip.style.visibility==="hidden")skipToPage();
    if(["ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(e.key))interruptIntro();
  });
  scope.listen(phone,"change",()=>{
    root.classList.toggle("phone-opening",phone.matches);
    layout();
  });
  scope.listen(reduced,"change",e=>{
    disabled=e.matches;
    pausedByUser=false;
    power(false);
    setup();
  });
  scope.observer(IntersectionObserver, entries=>{showing=entries[0].isIntersecting;electricity()}).observe(stage);
  scope.listen(document,"visibilitychange",electricity);
  if(!disabled){
    gsap.fromTo(".sunset",{yPercent:42},{yPercent:0,ease:"none",scrollTrigger:{
      trigger:".horizon",start:"top bottom",end:"bottom bottom",scrub:true
    }});
  }
  // Respect named sections on both first load and client-side returns.
  const target = document.getElementById(location.hash.slice(1));
  const sectionLink = target && target !== document.body;
  let guard = !sectionLink;
  const release=()=>{guard=false};
  // Client navigation usually mounts this controller after pageshow.
  if (document.readyState === "complete") scope.delay(release, 2600);
  for(const event of ["wheel","touchstart","pointerdown","click"])
    scope.listen(window,event,release,{capture:true,passive:true});
  scope.listen(window,"keydown",e=>{
    if(["Tab","Escape","Enter","ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(e.key))release();
  },true);
  function restore(){
    if(guard && scrollY>0){
      seek(0);
    }
  }
  scope.listen(window,"scroll",restore,{passive:true});
  scope.listen(window,"pageshow",e=>{
    if(e.persisted && !location.hash){guard=true;ScrollTrigger.refresh();resetIntro()}
    else restore();
    // The in-app browser restores offsets well after pageshow. A reload
    // stays at the opening until an actual navigation gesture arrives.
    const nav=performance.getEntriesByType("navigation")[0];
    if(!e.persisted && nav?.type==="navigate")scope.delay(release,2600);
  });
  if (document.readyState === "complete") restore();
  else scope.listen(window,"load",restore,{once:true});
  progressGuard();
  scope.onDispose(() => {
    stopPlayback();
    packets?.kill();
    clickTween?.kill();
    storyInk?.kill();
    root.classList.remove("scroll-opening", "auto-opening", "phone-opening", "allow-motion");
    root.style.removeProperty("--opening-distance");
    document.body.classList.remove("still", "beam-paused");
  });
  setup();
  if (sectionLink) {
    target.scrollIntoView({ behavior: "instant" });
  } else {
    resetIntro();
  }
  document.fonts.ready.then(scope.guard(()=>{layout();ScrollTrigger.refresh();restore()}));
  scope.listen(window,"resize",layout);
  if(!disabled){
    for(const s of all(".circled")){
      const draw=s.querySelectorAll(".spine,.pencil,.circled path");
      if(!draw.length)continue;
      gsap.fromTo(draw,{strokeDasharray:"1 1",strokeDashoffset:1},{strokeDashoffset:0,stagger:.06,duration:.85,scrollTrigger:{trigger:s,start:"top 87%",once:true}});
    }
  }
}
