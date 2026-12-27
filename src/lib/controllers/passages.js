export function initPassages(scope) {
  const $=s=>document.querySelector(s);
  const all=s=>Array.from(document.querySelectorAll(s));
  const moving=()=>!document.body.classList.contains("still");
  const ns="http://www.w3.org/2000/svg";

  // Width is measured on one strip so the loop stays seamless as fonts load.
  const rail=$(".belt-track"), set=rail.firstElementChild;
  for(let i=1;i<3;i++){
    const clone=set.cloneNode(true);
    clone.setAttribute("aria-hidden","true");
    rail.append(clone);
    scope.onDispose(() => clone.remove());
  }
  const loop=rail.animate([
    {transform:"translate3d(0,0,0)"},
    {transform:"translate3d(-33.3333333333%,0,0)"}
  ],{duration:24500,iterations:Infinity,easing:"linear"});
  scope.observer(ResizeObserver, ()=>{
    const width=set.getBoundingClientRect().width;
    if(width)loop.effect.updateTiming({duration:width*1000/50});
  }).observe(set);

  // One crisp silhouette per section, with the shoulders offset from the type.
  all(".passage").forEach(el=>{
    const svg=document.createElementNS(ns,"svg");
    if(el.closest("#features")){
      svg.setAttribute("viewBox","0 0 1440 108");
      svg.setAttribute("preserveAspectRatio","none");
      const banks=[
        "M0 53 Q68 16 154 42 C198 6 290 0 355 33 Q412 17 460 37 Q522 14 587 42 C665 5 766 19 807 40 Q861 24 898 36 Q972 0 1040 30 C1086 14 1148 18 1184 42 Q1240 21 1299 38 Q1365 9 1440 36",
        "M0 51 Q83 21 156 56 Q213 34 274 45 C332 9 428 23 468 54 Q524 33 586 59 Q653 28 720 54 C771 33 855 22 935 51 Q994 28 1057 53 C1111 20 1220 21 1272 58 Q1353 26 1440 52",
        "M0 60 C56 36 106 42 142 56 Q200 37 262 60 Q355 36 424 66 C478 38 568 31 636 58 Q709 38 784 65 Q843 48 912 64 C972 30 1074 33 1130 61 Q1192 40 1261 61 C1303 34 1386 31 1440 56"
      ];
      for(const d of banks){
        const bank=document.createElementNS(ns,"path");
        bank.setAttribute("d",d+" V112H0Z");
        svg.append(bank);
      }
      el.append(svg);
      scope.onDispose(() => svg.remove());
      return;
    }
    svg.setAttribute("viewBox","0 0 1440 64");
    svg.setAttribute("preserveAspectRatio","none");
    const edge=document.createElementNS(ns,"path");
    edge.setAttribute("d",el.matches(".entry,.exit,.contact-cut")
      ?"M0 42H260C318 42 323 16 388 16H1030C1095 16 1102 42 1160 42H1440V65H0Z"
      :"M0 43H816C881 43 868 11 936 11H1220C1288 11 1275 43 1340 43H1440V65H0Z");
    svg.append(edge);
    el.append(svg);
    scope.onDispose(() => svg.remove());
  });

  // A short burst runs up the beam on every local test. The steady glow
  // remains behind the workspace and does not intercept editor actions.
  const lab=$("#setup"),sparkle=$(".sparkle"),shaft=$(".shaft");
  for(let i=0;i<46;i++){
    const fleck=document.createElement("i");
    const f=(i*43%47)/47;
    fleck.style.setProperty("--dx",((f-.5)*146).toFixed(1)+"px");
    fleck.style.setProperty("--time",(2.3+(i%13)/5)+"s");
    fleck.style.setProperty("--delay",(-i*.351)+"s");
    fleck.style.setProperty("--drift",(f-.5)*45+"px");
    sparkle.append(fleck);
    scope.onDispose(() => fleck.remove());
  }
  scope.observer(IntersectionObserver, ([entry])=>{
    lab.classList.toggle("in-view",entry.isIntersecting);
  },{rootMargin:"60px"}).observe(lab);
  let burst;
  scope.onDispose(() => {
    loop.cancel();
    burst?.cancel();
  });
  scope.listen($(".studio"),"prix-test",()=>{
    if(document.body.classList.contains("beam-paused"))return;
    burst?.cancel();
    burst=shaft.animate([{opacity:.89},{opacity:1,offset:.2},{opacity:.98}],{duration:960,easing:"ease-out"});
    $(".column-light").animate([
      {transform:"scaleY(.06)",opacity:0},
      {transform:"scaleY(.35)",opacity:1,offset:.22},
      {transform:"scaleY(1)",opacity:0}
    ],{duration:1150,easing:"cubic-bezier(.3,0,.2,1)"});
  });

  // Bring the next heading into focus as its section enters the viewport.
  // Its section remains in normal flow, with no transition scroll locks.
  const arrivals=[];
  if(window.ScrollTrigger){
    for(const el of all(".section-title,#features .eyebrow,#tools-heading,.impact-heading,.answer-heading,.invitation")){
      const lift=gsap.fromTo(el,{y:22,opacity:.28},{y:0,opacity:1,ease:"power1.out",scrollTrigger:{
        trigger:el,start:"top 99%",end:"top 70%",scrub:true
      }});
      arrivals.push(lift.scrollTrigger);
    }
  }
  let underline;
  if(window.ScrollTrigger){
    underline=gsap.fromTo("#faq-heading path",{strokeDasharray:"1 1",strokeDashoffset:1},{
      strokeDashoffset:0,ease:"none",scrollTrigger:{trigger:"#faq-heading",start:"top 91%",end:"bottom 62%",scrub:true}
    });
  }
  function sync(){
    for(const trigger of arrivals){
      if(moving())trigger.enable();
      else {trigger.disable(false);trigger.animation.progress(1)}
    }
    if(underline){
      if(moving())underline.scrollTrigger.enable();
      else {underline.scrollTrigger.disable(false);underline.progress(1)}
    }
  }
  scope.listen(document,"prix-motion",sync);
  sync();

  // Scroll-triggered folded paper airplane taking off above #contact with gentle calm loop.
  const contact=$("#contact"), flightPath=$("#flight-trail"), revealPath=$("#flight-reveal"), plane=$(".paper-plane");
  if(contact && flightPath && revealPath && plane && window.gsap){
    const len=flightPath.getTotalLength();
    const state={t:0};
    let flightTween=null, loopTimer=null, inContact=false;
    scope.onDispose(() => flightTween?.kill());
    const place=t=>{
      const k=Math.max(0,Math.min(1,t));
      const d=k*len;
      const p=flightPath.getPointAtLength(d);
      const p2=flightPath.getPointAtLength(Math.min(len,d+3));
      const p0=flightPath.getPointAtLength(Math.max(0,d-3));
      const deg=Math.atan2(p2.y-p0.y,p2.x-p0.x)*(180/Math.PI);
      const scale=0.88+0.22*Math.sin(k*Math.PI)-0.16*Math.max(0,(k-.78)/.22);
      const fade=k<.05?k/.05:k>.88?(1-k)/.12:1;
      revealPath.setAttribute("stroke-dasharray",`${k} 1`);
      plane.setAttribute("transform",`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${scale.toFixed(3)})`);
      plane.setAttribute("opacity",fade.toFixed(3));
    };
    const clearLoop=()=>{if(loopTimer){scope.clearDelay(loopTimer);loopTimer=null}};
    const launch=()=>{
      clearLoop();
      if(document.body.classList.contains("beam-paused")){place(.62);return;}
      flightTween?.kill();
      state.t=0;
      place(0);
      flightTween=gsap.to(state,{
        t:1,duration:3.2,ease:"power1.inOut",
        onUpdate:()=>place(state.t),
        onComplete:()=>{
          flightTween=null;
          if(inContact && !document.hidden){
            loopTimer=scope.delay(()=>{if(inContact)launch()},2400);
          }
        }
      });
    };
    place(0);
    scope.observer(IntersectionObserver, ([entry])=>{
      inContact=entry.isIntersecting;
      if(inContact)launch();
      else{
        clearLoop();
        if(entry.boundingClientRect.top>innerHeight*.85){
          flightTween?.kill();
          flightTween=null;
          place(0);
        }
      }
    },{threshold:.22}).observe(contact);
    // Replay gently when hovering the contact links.
    const book=$(".contact-book");
    if(book){
      for(const el of book.querySelectorAll("a,div:not(.mail-flight-wrap)")){
        scope.listen(el,"pointerenter",()=>{if(!flightTween)launch()});
      }
    }
  }
}
