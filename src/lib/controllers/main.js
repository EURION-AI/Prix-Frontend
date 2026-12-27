export function initMain(scope) {
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 760px)");
  const clamp = f => Math.max(0, Math.min(1, f));
  const root = document.documentElement;
  const mast = $(".mast");
  const nav = $("#nav");
  const runner = $("#runner");
  const toggle = $(".toggle");
  const links = all("#nav a");
  const localLinks = links.filter(a => a.getAttribute("href").startsWith("#")).map(a => [a, $(a.hash)]);
  let tickLenis;
  const features = $("#features");
  const story = $("#workflow");
  const stage = $(".stage");
  const steps = all(".step");
  const scenes = steps.map(step => document.getElementById(step.getAttribute("aria-controls")));
  const player = $("#player");
  const next = $("#next");
  const sample = $("#apply");
  const config = $("#yaml");
  let scroller, activeLink, inset, previewLink;
  let active = -1, timer = 0, copyTimer, pending = false, navigating = false;
  let trackLayout=null;
  const track=$(".progress-track"),mask=$("#travel-fill");
  function traceProgress(value){
    if(!trackLayout)trackLayout=measurePath();
    const {row,rect,dist,pt}=trackLayout;
    const step=clamp(value)*3;
    const i=Math.min(2,Math.floor(step));
    const reach=dist[i]+(dist[i+1]-dist[i])*(step-i);
    mask.setAttribute("width",row?reach+1:rect.width);
    mask.setAttribute("height",row?rect.height:reach+1);
    const dot=track.querySelector("circle");
    const [x,y]=pt(reach);
    dot.setAttribute("cx",x);
    dot.setAttribute("cy",y);
  }
  // Recalculate the path only when its layout changes. No layout reads are
  // needed to move the SVG marker between steps.
  function measurePath(){
    const row=mobile.matches;
    const rect=track.getBoundingClientRect();
    const points=steps.map(b=>b.querySelector(".number").getBoundingClientRect());
    const dist=points.map(b=>row?b.left+b.width/2-rect.left:b.top+b.height/2-rect.top);
    const mid=row?points[0].top+points[0].height/2-rect.top:points[0].left+points[0].width/2-rect.left;
    const pt=(along,away=0)=>row?[along,mid+away]:[mid+away,along];
    const d="M"+pt(dist[0])+"L"+pt(dist[dist.length-1]);
    track.querySelectorAll("path").forEach(path=>path.setAttribute("d",d));
    return {row,rect,dist,pt};
  }

  function menu(open) {
    nav.classList.toggle("open",open);
    toggle.setAttribute("aria-expanded",String(open));
    toggle.setAttribute("aria-label",open ? "Close menu" : "Open menu");
  }
  toggle.onclick = () => menu(!nav.classList.contains("open"));
  scope.listen(document,"keydown",e=>{
    if(e.key === "Escape" && nav.classList.contains("open")) {
      menu(false);
      toggle.focus();
    }
  });
  for(const type of ["pointerdown","focusin"]) scope.listen(document,type,e=>{
    if(!mast.contains(e.target)) menu(false);
  });
  function trackLink(link) {
    runner.style.opacity = link && !mobile.matches ? "1" : "0";
    if(link){
      runner.style.transform = "translateX("+link.offsetLeft+"px)";
      runner.style.width = link.offsetWidth+"px";
    }
  }
  for(const a of links) {
    a.onpointerenter = a.onfocus = ()=>{previewLink = a; trackLink(a)};
    a.onclick = ()=>menu(false);
  }
  nav.onpointerleave = nav.onfocusout = ()=>{previewLink = null; trackLink(activeLink)};

  // A scene is always the same DOM, whether reached by keyboard, scrolling or playback.
  function select(i) {
    if(i === active) return;
    active = i;
    trackLayout=null;
    story.dataset.current=String(i);
    story.style.setProperty("--done",(i+1)/4);
    steps.forEach((step,j)=>{
      const selected = i === j;
      step.classList.toggle("current",selected);
      step.classList.toggle("passed",j<i);
      step.setAttribute("aria-pressed",String(selected));
      scenes[j].hidden = !selected;
      scenes[j].classList.toggle("fresh",selected);
    });
    $("#scene-name").textContent = "0"+(i+1)+" / 04 · "+steps[i].querySelector(".step-name").textContent;
    next.textContent = i===3 ? "Start over" : "Next step";
    if(!scrollReview)scope.frame(()=>traceProgress(i/3));
    story.dispatchEvent(new CustomEvent("reviewstep",{detail:i}));
  }
  function setExample(applied) {
    sample.setAttribute("aria-pressed",String(applied));
    sample.textContent = applied ? "Undo change" : "Apply to sample";
    $("#total").classList.toggle("changed",applied);
    const sampleQuantity = 0;
    const units = applied ? (sampleQuantity ?? 1) : (sampleQuantity || 1);
    $("#total b").textContent = "$"+(units*25).toFixed(2);
  }
  // The review chapter is sticky in CSS. ScrollTrigger reads its real
  // travel distance, while the typing timeline runs on its own clock.
  let scrollReview,travel=0,pinY=0,space=0;
  let watching=false,held=false,applyTimer,meterAnimation;
  const meter=$(".review-meter i");
  const duration=4900;
  function playbackLabel(){
    player.querySelector("use").setAttribute("href",held?"#play":"#pause");
    player.querySelector("span").textContent=held?"Resume":"Pause";
  }
  function pause() {
    scope.clearDelay(timer);
    scope.clearDelay(applyTimer);
    meterAnimation?.cancel();
    story.dispatchEvent(new Event("holdtyping"));
  }
  function play(i=active){
    pause();
    if(i===0)setExample(false);
    const changed=active!==i;
    select(i);
    playbackLabel();
    if(!watching||document.hidden||held)return;
    if(!changed)story.dispatchEvent(new Event("resumetyping"));
    meterAnimation=meter.animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration,fill:"forwards"});
    if(i===3)applyTimer=scope.delay(()=>setExample(true),2350);
    timer=scope.delay(()=>play((i+1)%steps.length),duration);
  }
  sample.onclick=()=>{
    if(!scrollReview)held=true;
    pause();
    playbackLabel();
    setExample(sample.getAttribute("aria-pressed")!=="true");
  };
  function move(y,instant=false,complete=()=>{}) {
    y=Math.max(0,Math.min(root.scrollHeight-innerHeight, y));
    if(motion.matches || instant) {
      if(scroller) scroller.scrollTo(y,{immediate:true,force:true});
      else window.scrollTo(0,y);
      complete();
    } else if(scroller && Math.abs(scrollY-y)>1) {
      scroller.scrollTo(y,{duration:.95,easing:t=>1-(1-t)**3,onComplete:complete});
    } else {
      window.scrollTo({top:y,behavior:"instant"});
      complete();
    }
  }
  function showProgress({progress}){
    const raw=progress*steps.length;
    const i=Math.min(steps.length-1,Math.floor(raw));
    if(i!==active){
      scope.clearDelay(applyTimer);
      if(active===3||i===3)setExample(false);
      select(i);
      if(i===3)applyTimer=scope.delay(()=>setExample(true),2350);
    }
    traceProgress(raw/(steps.length-1));
    meter.style.transform="scaleX("+progress+")";
  }
  function sizeChapter(){
    space=parseFloat(getComputedStyle(story).paddingTop);
    // Keep the scroll intervals stable as mobile browser toolbars collapse.
    const height=mobile.matches ? parseFloat(getComputedStyle(story).minHeight)||innerHeight : innerHeight;
    const room=height-stage.offsetHeight;
    pinY=Math.round(Math.min(room-10,(room+inset)/2));
    const interval=mobile.matches ? Math.max(235,Math.min(410,height*.44)) : Math.max(295,Math.min(530,height*.5));
    travel=Math.round(interval*steps.length);
    story.style.setProperty("--review-top",pinY+"px");
    story.style.setProperty("--review-distance",travel+"px");
  }
  function chapterLayout(){
    if(window.ScrollTrigger){
      if(!scrollReview){
        pause();
        held=false;
        story.classList.add("scroll-review");
        sizeChapter();
        scrollReview=ScrollTrigger.create({
          id:"sample-review",trigger:story,
          start:()=>"top "+(pinY-space)+"px",end:()=>"+="+travel,
          onUpdate:scope.guard(showProgress),onRefresh:scope.guard(showProgress),
          onRefreshInit:scope.guard(sizeChapter)
        });
        showProgress(scrollReview);
      }else{
        sizeChapter();
        scrollReview.refresh();
        showProgress(scrollReview);
      }
    }else if(scrollReview){
      scrollReview.kill();
      scrollReview=null;
      story.classList.remove("scroll-review");
      meter.style.transform="";
      if(watching)play(0);
    }
  }
  function choose(i){
    if(!scrollReview)return play(i);
    // Keep keyboard and click navigation in the same scroll interval.
    const target=scrollReview.start+travel*((i+.25)/steps.length);
    move(target,true);
    ScrollTrigger.update();
  }
  player.onclick=()=>{held=!held;play()};
  next.onclick=()=>choose((active+1)%steps.length);
  steps.forEach((step,i)=>{
    step.onclick=()=>choose(i);
    step.onkeydown = e=>{
      if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
      e.preventDefault();
      const j=e.key==="End"?3:e.key==="Home"?0:(i+(/Up|Left/.test(e.key)?3:1))%4;
      steps[j].focus({preventScroll:true});
      steps[j].click();
    };
  });
  const stopNavigation = ()=>{navigating=false};
  for(const event of ["wheel","touchmove"]) scope.listen(window,event,stopNavigation,{passive:true});
  scope.listen(window,"pointerdown",e=>{if(e.clientX>=root.clientWidth)stopNavigation()});
  scope.listen(document,"keydown",e=>{
    if(!e.defaultPrevented && ["PageDown","PageUp","ArrowUp","ArrowDown","Home","End"," "].includes(e.key) &&
       !(e.key===" " && e.target.closest("button,summary")))stopNavigation();
  });
  scope.observer(IntersectionObserver, ([entry])=>{
    watching=entry.isIntersecting && entry.intersectionRatio>=.36;
    if(scrollReview)return;
    if(watching)play(held?active:0);
    else pause();
  },{threshold:.36}).observe($(".review"));
  scope.listen(document,"visibilitychange",()=>{if(scrollReview)return;if(document.hidden)pause();else if(watching)play()});
  function measure() {
    trackLayout=null;
    inset = parseFloat(getComputedStyle(root).scrollPaddingTop)||mast.offsetHeight;
    chapterLayout();
    if(!scrollReview)scope.frame(()=>traceProgress(active/3));
    trackLink(previewLink||activeLink);
    scroller?.resize();
    requestUpdate();
  }
  function render() {
    pending = false;
    const y = scrollY;
    const featTop = features.getBoundingClientRect().top;
    const nextLink = localLinks.find(([,section])=>{
      const box = section.getBoundingClientRect();
      return box.top <= innerHeight*.38 && box.bottom > innerHeight*.38;
    })?.[0];
    if(nextLink!==activeLink) {
      activeLink?.removeAttribute("aria-current");
      activeLink = nextLink;
      activeLink?.setAttribute("aria-current","location");
      trackLink(previewLink||activeLink);
    }
    mast.classList.toggle("compact",y>40);
    if(!motion.matches){

      const progress=clamp((innerHeight-featTop-innerHeight*.16)/(innerHeight*.55));
      features.style.setProperty("--draw",1-progress);
    }
  }
  function requestUpdate(){
    if(pending)return;
    pending=true;
    scope.frame(render);
  }
  function motionSetup() {
    scroller?.destroy();
    scroller = undefined;
    features.style.removeProperty("--draw");
    if(tickLenis && window.gsap){
      gsap.ticker.remove(tickLenis);
      tickLenis=undefined;
    }
    if(!motion.matches && window.Lenis && matchMedia("(pointer: fine)").matches)
    {
      scroller=new Lenis({
        autoRaf:!window.gsap,
        lerp:.088,
        wheelMultiplier:.95,
        smoothWheel:true,
        syncTouch:false,
        autoResize:true,
        virtualScroll:delta=>{
          // Preserve trackpad detail without letting a single coarse wheel
          // event jump past the opening sequence when it is still active.
          if(mast.inert)delta.deltaY=Math.sign(delta.deltaY)*Math.min(340,Math.abs(delta.deltaY));
          return true;
        }
      });
      scroller.on("scroll",requestUpdate);
      if(window.gsap){
        tickLenis=time=>scroller?.raf(time*1000);
        gsap.ticker.lagSmoothing(0);
        gsap.ticker.add(tickLenis);
        if(window.ScrollTrigger)scroller.on("scroll",ScrollTrigger.update);
      }
    }else if(window.gsap){
      gsap.ticker.lagSmoothing(500,33);
    }
    measure();
  }
  scope.listen(document,"prix-seek",e=>move(e.detail,true));
  scope.listen(document,"prix-home",()=>{
    stopNavigation();
    if(location.hash)history.replaceState(history.state,"",location.pathname+location.search);
    move(0,true);
  });
  all('a[href^="#"]').forEach(link=>scope.listen(link,"click",e=>{
    if(e.metaKey||e.shiftKey||e.ctrlKey||e.altKey)return;
    const target = document.getElementById(link.hash.slice(1));
    if(!target)return;
    e.preventDefault();
    menu(false);
    if(target===document.body && root.classList.contains("scroll-opening")){
      document.dispatchEvent(new Event("prix-reset"));
      return;
    }
    navigating=true;
    if(target===story&&!scrollReview){held=false;play(0)}
    if(location.hash !== link.hash)history.pushState(null,"",link.hash);
    const dest = target===document.body ? 0 : target===story && scrollReview ?
      scrollReview.start : target.getBoundingClientRect().top+scrollY-inset;
    move(dest,false,()=>{
      if(!navigating)return;
      navigating=false;
      target.setAttribute("tabindex","-1");
      target.focus({preventScroll:true});
      scope.listen(target,"blur",()=>target.removeAttribute("tabindex"),{once:true});
    });
  }));
  scope.listen(window,"scroll",requestUpdate,{passive:true});
  scope.listen(window,"resize",measure);
  scope.listen(window,"popstate",()=>{stopNavigation();requestUpdate()});
  scope.listen(motion,"change",motionSetup);
  scope.listen(mobile,"change",()=>menu(false));

  // The workflow is always plain text when copied. No keys or network calls are needed.
  const providers = {
    Groq:["https://api.groq.com/openai/v1","llama-3.1-8b-instant","llama-3.3-70b-versatile"],
    OpenAI:["https://api.openai.com/v1","gpt-4o-mini","gpt-4o"]
  };
  const base = config.textContent;
  let provider = "Groq";
  const reviewInput = $("#inline-review");
  const repliesInput = $("#replies");
  const copyButton = $("#copy");
  function labelCopy(label="Copy YAML"){
    copyButton.querySelector("span").textContent=label;
    copyButton.setAttribute("aria-label",label);
    copyButton.querySelector("use").setAttribute("href",label==="Copied"?"#tick":"#copy-icon");
  }
  function chooseProvider(name){
    const values=providers[name];
    provider=name;
    let data=base;
    if(!repliesInput.checked) data=data.replace("  pull_request_review_comment:\n    types: [created]\n","");
    if(!reviewInput.checked) data+="\n          disable_review: true";
    $("#config-description").textContent=reviewInput.checked
      ? (repliesInput.checked?"Get a summary, line comments, and follow-up replies.":"Get a summary and line comments without chat.")
      : (repliesInput.checked?"Get a summary and ask questions in a thread.":"Get a summary without inline reviews or replies.");
    providers.Groq.forEach((value,i)=>data=data.replace(value,values[i]));
    const lines=data.split("\n");
    config.replaceChildren();
    for(const [i,line] of lines.entries()){
      const row=document.createElement("span");
      row.className="code-line";
      row.dataset.no=String(i+1);
      const parts=line.match(/^(\s*(?:- )?)([\w_-]+:)(.*)$/);
      if(parts){
        const key=document.createElement("b");
        key.textContent=parts[2];
        const value=document.createElement(parts[3].includes("secrets.")?"i":"span");
        value.textContent=parts[3];
        if(parts[3].includes("EURION-AI/PRIX@")){
          const [action,sha]=parts[3].split("@");
          const revision=document.createElement("span");
          revision.className="revision";
          revision.title=sha;
          revision.textContent=sha;
          value.replaceChildren(action+"@",revision);
        }
        const prefix=document.createElement("span");
        prefix.className="indent";
        prefix.textContent=parts[1];
        if(parts[3].length>14 && !parts[3].includes("PRIX@") && !parts[3].includes("checkout@")){
          value.className="long-value";
          value.style.setProperty("--indent",Math.min(parts[1].length*.35+.25,3.75)+"em");
        }
        row.append(prefix,key,value);
      }else row.append(line);
      config.append(row);
      if(i!==lines.length-1)config.append("\n");
    }
    all("[data-provider]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.provider===name)));
    $("#provider-label").textContent=name;
    $("#line-count").textContent=lines.length+" lines";
    config.parentElement.scrollLeft=0;
    config.dispatchEvent(new CustomEvent("regenerated",{detail:name}));
    labelCopy();
  }
  for(const input of [reviewInput,repliesInput])input.onchange=()=>chooseProvider(provider);
  $("#download").onclick=()=>{
    const a=document.createElement("a");
    const url=URL.createObjectURL(new Blob([config.textContent+"\n"],{type:"application/yaml"}));
    a.href=url;
    a.download="prix.yml";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  for(const b of all("[data-provider]"))b.onclick=()=>chooseProvider(b.dataset.provider);
  copyButton.onclick=async()=>{
    scope.clearDelay(copyTimer);
    try{
      await navigator.clipboard.writeText(config.textContent+"\n");
      if (scope.signal.aborted) return;
      labelCopy("Copied");
    }catch{
      if (scope.signal.aborted) return;
      const range=document.createRange();
      range.selectNodeContents(config);
      const selection=getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      let ok=false;
      try{ok=document.execCommand("copy")}catch{}
      if(ok)selection.removeAllRanges();
      labelCopy(ok ? "Copied" : "Select & copy");
    }
    copyTimer=scope.delay(()=>labelCopy(),2300);
  };
  scope.onDispose(() => {
    pause();
    scope.clearDelay(copyTimer);
    scroller?.destroy();
    scrollReview?.kill();
    if (tickLenis) {
      gsap.ticker.remove(tickLenis);
      gsap.ticker.lagSmoothing(500, 33);
    }
    root.classList.remove("enhanced");
  });
  root.classList.add("enhanced");
  chooseProvider("Groq");
  select(0);
  playbackLabel();
  setExample(false);
  motionSetup();
  document.fonts.ready.then(scope.guard(measure));
  scope.observer(ResizeObserver, measure).observe(stage);
}
