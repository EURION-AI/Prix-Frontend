/* Migrated verbatim from PRIX static frontend src/scripts/network.js */
export function initNetwork() {
  if (typeof window === 'undefined') return;
  const key = '__prix_initNetwork';
  if (window[key]) return;
  window[key] = true;
(() => {
  const $=s=>document.querySelector(s);
  const all=s=>Array.from(document.querySelectorAll(s));
  const reduce=matchMedia("(prefers-reduced-motion:reduce)");

  // A short pitched tap follows direct presses. No audio runs on page load,
  // hover, automatic scene changes, or synthetic clicks from another control.
  const sound=$("#sound-key");
  let context,muted=false;
  try{muted=localStorage.getItem("prix-muted")==="true"}catch{}
  function soundLabel(){
    sound.title=muted?"Enable button sounds":"Mute button sounds";
    sound.setAttribute("aria-label",sound.title);
    sound.setAttribute("aria-pressed",String(!muted));
  }
  function tap(index){
    if(muted)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{
      context??=new Audio();
      if(context.state==="suspended")context.resume().catch(()=>{});
      const hz=[392,494,587,740,659,523][index]||523;
      const now=context.currentTime;
      for(const [ratio,volume,length] of [[1,.086,.105],[2.01,.021,.055],[.5,.035,.065]]){
        const osc=context.createOscillator(),env=context.createGain();
        osc.frequency.setValueAtTime(hz*ratio*1.23,now);
        osc.frequency.exponentialRampToValueAtTime(hz*ratio,now+.023);
        env.gain.setValueAtTime(.0001,now);
        env.gain.exponentialRampToValueAtTime(volume,now+.004);
        env.gain.exponentialRampToValueAtTime(.0001,now+length);
        osc.connect(env).connect(context.destination);
        osc.start(now);osc.stop(now+length+.01);
      }
    }catch{ /* Browsers can block sound without affecting the links. */ }
  }
  soundLabel();
  sound.onclick=()=>{
    muted=!muted;
    try{localStorage.setItem("prix-muted",String(muted))}catch{}
    soundLabel();
    if(!muted)tap(3);
  };
  document.addEventListener("click",e=>{
    const control=e.target.closest("a,button");
    if(!e.isTrusted||!control||control===sound||!control.closest(".mast,.hero,.launch,#explorer"))return;
    tap(Number(control.dataset.pad??(control.matches("a")?1:5)));
  },true);

  // The SVG stays a single illustration. Native anchors supply touch areas,
  // focus order, accessible names, and normal open-in-new-tab behavior.
  const repair=$("#repair"),center=$('[data-pad="4"]');
  function syncKey(){
    const changed=repair.getAttribute("aria-pressed")==="true";
    center.dataset.note=changed?"Undo fix":"Try the fix";
    center.setAttribute("aria-pressed",String(changed));
  }
  center.onclick=()=>repair.click();
  new MutationObserver(syncKey).observe(repair,{attributes:true,attributeFilter:["aria-pressed"]});
  all(".pad-link").forEach((pad,i)=>{
    const key=i===4?$(".machine .lid"):$(".cap-"+i);
    let dustTimer;
    const press=()=>{
      if(document.body.classList.contains("beam-paused")||!key)return;
      if(i===4){
        key.animate([
          {translate:"0 0"},
          {translate:"0 12px",offset:.24},
          {translate:"0 -6px",offset:.56},
          {translate:"0 2px",offset:.78},
          {translate:"0 0"}
        ],{duration:360,easing:"cubic-bezier(.22,.68,.24,1)"});
        clearTimeout(dustTimer);
        dustTimer=setTimeout(()=>document.dispatchEvent(new Event("prix-dust")),55);
      }else if(!reduce.matches){
        key.animate([{translate:"0 0"},{translate:"0 8px",offset:.29},{translate:"0 -3px",offset:.76},{translate:"0 0"}],{duration:255,easing:"ease-out"});
      }
    };
    pad.addEventListener("pointerdown",press);
    pad.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")press()});
    for(const type of ["pointerenter","focus"])pad.addEventListener(type,()=>key?.classList.add("key-hover"));
    for(const type of ["pointerleave","blur"])pad.addEventListener(type,()=>key?.classList.remove("key-hover"));
  });

  const section=$("#explorer"),board=$(".routing"),svg=$(".net"),canvas=$(".stream");
  const ctx=canvas.getContext("2d");
  const small=matchMedia("(max-width:760px)");
  const ports=Object.fromEntries(all("[data-port]").map(el=>[el.dataset.port,el]));
  const play=$("#trace-play"),caption=$(".trace-caption");
  let units=0,patched=false,selected="file",auto=true,watching=false,clock;
  let animation=0,elapsed=0,last=0,width,height,beams=[],colors;
  const rotor=$(".dial").animate([{transform:"rotate(0deg)"},{transform:"rotate(360deg)"}],
    {duration:14500,iterations:Infinity});
  rotor.pause();
  const ns="http://www.w3.org/2000/svg";
  function draw(container,tag,attrs){
    const node=document.createElementNS(ns,tag);
    for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);
    container.append(node);
    return node;
  }
  // Round each bend using the neighboring straight segments as tangents.
  // All ports are derived from the rendered controls, never the viewport.
  function route(points,radius=15){
    let d="M"+points[0];
    for(let i=1;i<points.length-1;i++){
      const [x,y]=points[i];
      const near=([a,b])=>{
        const t=Math.min(.49,radius/(Math.hypot(a-x,b-y)||1));
        return [(x+(a-x)*t).toFixed(2),(y+(b-y)*t).toFixed(2)];
      };
      d+="L"+near(points[i-1])+"Q"+points[i]+" "+near(points[i+1]);
    }
    return d+"L"+points.at(-1);
  }
  function palette(){
    const style=getComputedStyle(section);
    colors=["--beam","--output"].map(key=>style.getPropertyValue(key).trim());
  }
  function rebuild(){
    width=board.clientWidth;height=board.clientHeight;
    if(!width||!height)return;
    const narrow=small.matches,px=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*px);canvas.height=Math.round(height*px);
    ctx?.setTransform(px,0,0,px,0,0);
    const tracks=svg.querySelector(".paths"),detail=svg.querySelector(".etch");
    tracks.replaceChildren();detail.replaceChildren();beams=[];
    // Work in flow coordinates, rotating to top-to-bottom on phones.
    const at=(x,y)=>narrow?[y,x]:[x,y];
    const length=narrow?height:width,span=narrow?width:height;
    const port=name=>{
      const el=ports[name];
      return at(el.offsetLeft,el.offsetTop);
    };
    const path=(parent,points,kind,r=14)=>draw(parent,"path",{class:kind,d:route(points.map(p=>at(...p)),r)});
    const via=(parent,x,y,r=3.7)=>{
      const [cx,cy]=at(x,y);
      draw(parent,"circle",{class:"via",cx,cy,r});
      draw(parent,"circle",{class:"via-dot",cx,cy,r:r*.41});
    };
    function beam(line,index,delay,quiet=false){
      const size=line.getTotalLength(),count=Math.max(15,Math.ceil(size/2.6)),points=[];
      for(let i=0;i<=count;i++)points.push(line.getPointAtLength(i*size/count));
      beams.push({points,size,index,delay,quiet});
    }
    const [cx,cy]=port("engine"),[gx]=port("gate"),[fx]=port("fork");
    // Two signal buses connect the four endpoints, two junctions and die.
    for(const [index,name] of ["qty","file","pay","print"].entries()){
      const out=index>1,dir=out?-1:1,group=draw(tracks,"g",{class:out?"out":"in"});
      const [center,y]=port(name),end=out?fx:gx,side=index%2?1:-1;
      const x=center+dir*(narrow?ports[name].offsetHeight:ports[name].offsetWidth)/2;
      const offset=narrow?0:dir*5;
      const elbow=narrow?x+(end-x)*.51:end-dir*Math.min(51,width*.041,Math.abs(end-x)*.49);
      const run=(k)=>{
        const t=k*side;
        const p=narrow?
          [[x,y+t],[elbow-t,y+t],[elbow-t,cy+side*24+t],[end,cy+side*12+t],[end,cy]]:
          [[x,y+t],[elbow-t*dir,y+t],[end+offset-t*dir,cy+side*38+t],[end+offset-t*dir,cy+side*18],[end,cy]];
        return out?p.reverse():p;
      };
      if(!narrow)for(const k of [-6,6])path(group,run(k),"rib",12);
      const line=path(group,run(0),"line",16);
      beam(line,+out,[0,.35,.08,.49][index]);
      if(!narrow){
        via(group,x+(elbow-x)*.42,y);
        const tail=[[x,y+side*10],[x+(elbow-x)*.37,y+side*10],[elbow-dir*6,y+side*40],[cx-dir*width*.112,y+side*40]];
        path(detail,tail,"",8);
        via(detail,...tail.at(-1),3);
      }
    }
    for(const [origin,target,index] of [[gx,cx,0],[cx,fx,1]]){
      const group=draw(tracks,"g",{class:index?"out":"in"});
      if(!narrow)for(const k of [-1,1]){
        const a=index?target:origin,b=index?origin:target;
        const trunk=[[a,cy+k*6],[a+(b-a)*.3,cy+k*6],[a+(b-a)*.46,cy+k*20],[b,cy+k*20]];
        path(group,trunk,"rib",8);
        via(group,trunk[2][0]+(index?-13:13),cy+k*20,3);
      }
      const main=path(group,[
        [origin+(index?ports.engine:ports.gate).offsetWidth/2,cy],
        [target-(index?ports.fork:ports.engine).offsetWidth/2,cy]
      ],"line");
      beam(main,index,.2+index*.46);
    }
    const rate=port("rate");
    beam(path(tracks,[rate,[cx,cy]],"line"),0,.53,true);
    // Faint auxiliary routes terminate at plated vias on desktop; keep mobile clean and quiet.
    if(!narrow)for(const s of [-1,1])for(const k of [-1,1]){
      const x=t=>cx+s*t*length,y=t=>cy+k*t*span;
      const points=[[x(.015),y(.2)],[x(.078),y(.2)],[x(.115),y(.091)],[x(.19),y(.091)],[x(.223),y(.017)],[x(.37),y(.017)]];
      const wire=path(detail,points,"",9);
      beam(wire,s>0?1:0,k*.2+s*.13,true);
      const branch=[[x(.12),y(.091)],[x(.148),y(.091)],[x(.17),y(.17)],[x(.17),y(.31)]];
      path(detail,branch,"guide",11);
      via(detail,...branch.at(-1),3);
      const ruler=[[x(.3),y(.25)],[x(.49),y(.25)],[x(.517),y(.16)],[x(.54),y(.16)]];
      path(detail,ruler,"",10);via(detail,...ruler.at(-1),3);
      via(detail,...points.at(-1),3);
      for(const [a,b] of [[.11,.43],[.455,.025],[.505,.42]]){
        const [u,v]=at(x(a),y(b));
        draw(detail,"path",{d:"M"+(u-4)+" "+v+"h8m-4 -4v8"});
      }
    }
    palette();
    paintBeams();
  }
  function paintBeams(){
    if(!ctx||!colors||!width||!height)return;
    ctx.clearRect(0,0,width,height);
    ctx.lineCap="round";ctx.lineJoin="round";
    for(const {points,size,index,delay,quiet} of beams){
      if(quiet&&reduce.matches)continue;
      const color=colors[index],total=points.length-1;
      const ms=quiet?1630:Math.max(400,size*(small.matches?4.1:3.4));
      const phase=(elapsed/(ms*(reduce.matches?1.45:1))+1+delay)%1;
      const head=Math.floor(total*phase);
      const tail=Math.max(0,head-Math.ceil(total*Math.min(.61,82/size)));
      if(head<=tail)continue;
      const a=points[tail],b=points[head];
      const gradient=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
      gradient.addColorStop(0,color+"00");
      gradient.addColorStop(.72,color);
      gradient.addColorStop(1,color);
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      for(let i=tail+1;i<=head;i++)ctx.lineTo(points[i].x,points[i].y);
      ctx.strokeStyle=gradient;
      if(small.matches){
        ctx.globalAlpha=quiet?.12:.18;ctx.lineWidth=quiet?3:5;ctx.stroke();
        ctx.globalAlpha=quiet?.45:.92;ctx.lineWidth=quiet?1.2:2;ctx.stroke();
        if(quiet)continue;
        ctx.beginPath();ctx.arc(b.x,b.y,2.2,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
        ctx.beginPath();ctx.arc(b.x,b.y,1.1,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();
        continue;
      }
      ctx.globalAlpha=quiet ? .1 : .08;ctx.lineWidth=quiet?5:15;ctx.stroke();
      if(!quiet){ctx.globalAlpha=.21;ctx.lineWidth=8;ctx.stroke()}
      ctx.globalAlpha=quiet ? .5 : 1;ctx.lineWidth=quiet?1.6:3.2;ctx.stroke();
      if(quiet)continue;
      const spot=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,12);
      spot.addColorStop(0,"#ffffff");spot.addColorStop(.21,color);spot.addColorStop(1,color+"00");
      ctx.fillStyle=spot;ctx.fillRect(b.x-12,b.y-12,24,24);
      ctx.beginPath();ctx.arc(b.x,b.y,1.75,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function tick(t){
    // Skip frames on low-power displays and do no work outside the viewport.
    if(t-last>=(small.matches||reduce.matches?31:15)){
      elapsed+=last?Math.min(70,t-last):0;last=t;
      paintBeams();
    }
    animation=requestAnimationFrame(tick);
  }
  const sequence=["file","engine","pay","print"];
  function paint(){
    const counted=patched?(units??1):(units||1);
    const value=counted*25,total="$"+value.toFixed(2);
    const wrong=counted!==units;
    const operator=patched?"??":"||";
    const notes={
      file:["qty "+operator+" 1",wrong?"The fallback bills for one item when the cart is empty.":units?"A positive quantity passes through unchanged.":"The fix keeps zero and defaults only missing quantities."],
      gate:["units = "+counted,wrong?"The || operator treats zero as a missing quantity.":"The quantity reaches the calculation unchanged."],
      engine:["lineTotal(25, "+units+")",wrong?"The price is $25. The cart should cost $0.":counted+" × $25 gives the expected "+total+"."],
      fork:["total = "+value,"Both checkout and the receipt read this total."],
      pay:["charge("+value+")",wrong?"Checkout charges $25 for an empty cart.":"Checkout charges "+total+" for "+units+(units===1?" item.":" items.")],
      print:["printAmount("+value+")",wrong?"The receipt repeats the same $25 error.":"The receipt matches the expected "+total+"."]
    };
    section.classList.toggle("valid",!wrong);
    $("#item-count").textContent=units;
    $("#operator").textContent=operator;
    $("#unit-count").textContent=counted;
    all(".bill").forEach(b=>b.textContent=total);
    all("[data-adjust]").forEach(b=>b.disabled=units+Number(b.dataset.adjust)<0||units+Number(b.dataset.adjust)>9);
    all("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(patched===(b.dataset.mode==="after"))));
    all("[data-inspect]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.inspect===selected)));
    caption.querySelector("code").textContent=notes[selected][0];
    caption.querySelector("p").textContent=notes[selected][1];
    if(watching&&!reduce.matches)caption.animate([{opacity:.44,translate:"0 4px"},{opacity:1,translate:"0 0"}],{duration:260});
    palette();paintBeams();
  }
  function sync(delay=1670){
    clearTimeout(clock);
    const running=auto&&watching&&!document.hidden;
    if(running&&!animation){last=0;animation=requestAnimationFrame(tick)}
    if(!running){cancelAnimationFrame(animation);animation=0}
    if(running&&!reduce.matches)rotor.play();else rotor.pause();
    play.title=auto?"Pause trace":"Play trace";
    play.setAttribute("aria-label",play.title);
    play.querySelector("use").setAttribute("href",auto?"#pause":"#play");
    if(running)clock=setTimeout(()=>{
      const i=sequence.indexOf(selected);
      if(i===sequence.length-1)patched=!patched;
      selected=sequence[(i+1)%sequence.length];
      paint();sync();
    },delay);
  }
  function inspect(name){
    selected=name;paint();sync(4400);
  }
  all("[data-inspect]").forEach(b=>b.onclick=()=>inspect(b.dataset.inspect));
  all("[data-mode]").forEach(b=>b.onclick=()=>{patched=b.dataset.mode==="after";inspect("file")});
  all("[data-adjust]").forEach(b=>b.onclick=()=>{
    units=Math.min(9,Math.max(0,units+Number(b.dataset.adjust)));
    inspect("engine");
  });
  play.onclick=()=>{auto=!auto;sync()};
  document.addEventListener("visibilitychange",()=>sync());
  reduce.addEventListener("change",()=>sync());
  new MutationObserver(()=>{palette();paintBeams()}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  new IntersectionObserver(([entry])=>{watching=entry.isIntersecting;sync()},{threshold:0}).observe(board);
  new ResizeObserver(rebuild).observe(board);
  document.fonts.ready.then(rebuild);
  paint();
})();

}
