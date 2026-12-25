/* Migrated verbatim from PRIX static frontend src/scripts/studio.js */
export function initStudio() {
  if (typeof window === 'undefined') return;
  const key = '__prix_initStudio';
  if (window[key]) return;
  window[key] = true;
(() => {
  const $=q=>document.querySelector(q);
  const all=q=>Array.from(document.querySelectorAll(q));
  const icon=(el,id)=>el.querySelector("use").setAttribute("href","#"+id);
  const NS="http://www.w3.org/2000/svg";
  const reduce=matchMedia("(prefers-reduced-motion:reduce)");
  const animate=()=>window.gsap&&!document.body.classList.contains("still");

  // A small dot-matrix receipt uses the same JavaScript expression as the sample.
  const matrix=$("#matrix"),repair=$("#repair"),amount=$("#display-total");
  const pixels={
    "$":[4,15,20,14,5,30,4],"2":[14,17,1,2,4,8,31],"5":[31,16,16,30,1,17,14],
    ".":[0,0,0,0,0,6,6],"0":[14,17,17,17,17,17,14]," ":[0,0,0,0,0,0,0]
  };
  const dots=Array.from({length:210},(_,i)=>{
    const dot=document.createElementNS(NS,"circle");
    const d=Math.floor(i/35),column=i%5,row=Math.floor(i%35/5);
    dot.setAttribute("cx",5+d*58+column*10);
    dot.setAttribute("cy",5+row*10);
    dot.setAttribute("r",4.21);
    matrix.appendChild(dot);
    return {dot,d,column,row};
  });
  function paintReceipt(fixed){
    const qty=0, value=25*(fixed?(qty??1):(qty||1));
    const label="$"+value.toFixed(2);
    amount.textContent=label;
    const glyphs=label.padEnd(6," ");
    $("#quantity-code").textContent=fixed?"qty ?? 1":"qty || 1";
    repair.setAttribute("aria-pressed",String(fixed));
    repair.querySelector("span").textContent=fixed?"Undo fix":"Try the fix";
    $(".readout").classList.toggle("repaired",fixed);
    for(const {dot,d,column,row} of dots){
      const lit=Boolean(pixels[glyphs[d]][row]&(16>>column));
      dot.style.transitionDelay=(d*17+row*9)+"ms";
      dot.classList.toggle("lit",lit);
    }
  }
  paintReceipt(false);
  repair.onclick=()=>paintReceipt(repair.getAttribute("aria-pressed")!=="true");
  document.addEventListener("prix-home",()=>paintReceipt(false));

  // The YAML and sample source stay complete while a mask reveals each line.
  const studio=$(".studio"), code=$("#yaml"), sample=$("#sample-code code");
  const scrollBox=$(".terminal-body"), history=$("#history"), prompt=$("#prompt");
  let tab="yaml",fixed=false,typeTimeline;
  const writeLog=(message,kind="")=>{
    const line=document.createElement("div");
    line.className=kind;
    line.textContent=message;
    history.appendChild(line);
    if(history.children.length>60)history.firstElementChild.remove();
    scrollBox.scrollTop=scrollBox.scrollHeight;
    return line;
  };
  const cartSource=()=>[
    "export function lineTotal(price, qty) {",
    "  const units = qty "+(fixed?"??":"||")+" 1",
    "  return price * units",
    "}",
    "",
    "// A removed item should cost $0.",
    "const total = lineTotal(25, 0)",
    "console.log(total)",
    "",
    "// Price: $25. Quantity: 0.",
    "// Expected total: $0."
  ];
  function buildSample(){
    sample.replaceChildren();
    sample.classList.toggle("corrected",fixed);
    cartSource().forEach((text,i)=>{
      const row=document.createElement("span");
      row.className="code-line"+(i===1?" edit-line":"");
      row.dataset.no=String(i+1);
      row.textContent=text;
      if(text.startsWith("//"))row.classList.add("commentary");
      else{
        row.replaceChildren();
        for(const token of text.split(/(\b(?:const|function|export|return|lineTotal|console|log|\d+)\b|\?\?|\|\|)/)){
          if(!/^(?:const|function|export|return|lineTotal|console|log|\d+|\?\?|\|\|)$/.test(token)){
            row.append(token);
            continue;
          }
          const piece=document.createElement(/^(lineTotal|console|log)$/.test(token)?"span":/^\d/.test(token)?"i":"b");
          piece.textContent=token;row.append(piece);
        }
      }
      sample.append(row,document.createTextNode("\n"));
    });
  }
  function finishTyping(){
    typeTimeline?.progress(1).kill();
    typeTimeline=null;
    studio.classList.remove("is-typing");
    $("#lab-status").textContent=tab==="yaml"?"Workflow ready":fixed?"Fix applied":"Sample source";
    const re=$("#type-again");
    re.title="Replay code typing";
    re.setAttribute("aria-label",re.title);
    icon(re,"restart");
  }
  function typeLines(from=0,through=99){
    finishTyping();
    const box=tab==="yaml"?code:sample;
    const lines=Array.from(box.children).slice(from,through);
    if(!lines.length)return;
    const view=box.parentElement;
    view.scrollTop=from?Math.max(0,lines[0].offsetTop-view.offsetTop-50):0;
    if(!window.gsap)return;
    const re=$("#type-again");
    re.title="Show all code";
    re.setAttribute("aria-label",re.title);
    icon(re,"tick");
    $("#lab-status").textContent="Typing…";
    studio.classList.add("is-typing");
    typeTimeline=gsap.timeline({onComplete:()=>{
      typeTimeline=null;
      finishTyping();
    }});
    const count=Math.max(1,lines.reduce((total,line)=>total+line.textContent.length,0));
    const seconds=Math.min(3.75,.52+count*.007);
    for(const row of lines){
      const n=Math.max(row.textContent.length,1);
      const end=Math.min(1,(Math.min(n,70)+6)*parseFloat(getComputedStyle(row).fontSize)*.61/row.clientWidth);
      typeTimeline.fromTo(row,{clipPath:"inset(0 100% 0 0)"},{
        clipPath:"inset(0 "+(100-end*100)+"% 0 0)",duration:seconds*n/count,ease:"steps("+(animate()?n:Math.max(1,Math.ceil(n/3)))+")",
        onStart:()=>{
          row.classList.add("typing");
          if(row.offsetTop+row.offsetHeight-view.offsetTop>view.scrollTop+view.clientHeight-12)
            view.scrollTop=row.offsetTop+row.offsetHeight-view.offsetTop-view.clientHeight+24;
        },
        onComplete:()=>{row.classList.remove("typing");row.style.clipPath="";}
      });
    }
  }
  function showFile(name,play=true){
    tab=name;
    all("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab===tab)));
    code.parentElement.hidden=tab!=="yaml";
    sample.parentElement.hidden=tab!=="cart";
    $("#line-count").textContent=(name==="yaml"?code:sample).children.length+" lines";
    if(play)typeLines();
  }
  buildSample();
  all("[data-tab]").forEach(b=>b.onclick=()=>{showFile(b.dataset.tab)});
  code.addEventListener("regenerated",()=>{
    const trigger=document.activeElement;
    const start=trigger?.id==="replies"?1:trigger?.id==="inline-review"?code.children.length-4:code.children.length-3;
    showFile("yaml",false);
    
    typeLines(start,trigger?.id==="replies"?5:99);
    writeLog("Updated prix.yml · "+$("#provider-label").textContent+" · "+code.children.length+" lines","success");
  });
  
  $("#copy").addEventListener("click",finishTyping);
  $("#download").addEventListener("click",finishTyping);
  const runTest=qty=>{
    studio.dispatchEvent(new Event("prix-test"));
    const value=fixed?(qty??1):(qty||1);
    const actual=25*value,expected=25*(qty??1);
    writeLog((actual===expected?"PASS":"FAIL")+"  lineTotal(25, "+qty+") = $"+actual.toFixed(2)+"  ·  expected $"+expected.toFixed(2),actual===expected?"success":"failed");
  };
  const commands=[];
  let cursor=0;
  function execute(raw){
    const line=raw.trim();
    if(!line)return;
    commands.push(line);if(commands.length>60)commands.shift();cursor=commands.length;
    writeLog("$ "+line,"entered");
    const [cmd,arg,extra]=line.toLowerCase().split(/\s+/);
    if(cmd==="clear"){history.replaceChildren();return}
    if(cmd==="help"){
      writeLog("test 0 · test 2 · test missing · fix · reset");
      writeLog("open cart.js · open prix.yml · status · clear");
    }else if(cmd==="test"){
      if(extra||arg&&!/^(\d{1,4}|missing)$/.test(arg)){writeLog("Try test 0, test 2 or test missing.","failed");return}
      runTest(arg==="missing"?undefined:Number(arg||0));
    }else if(cmd==="fix"||cmd==="reset"){
      fixed=cmd==="fix";
      buildSample();showFile("cart",false);typeLines(1,2);
      writeLog(fixed?"Replaced || with ?? in the sample.":"Restored the original sample.","success");
      runTest(0);
    }else if(cmd==="open"&&["cart.js","prix.yml"].includes(arg)){
      showFile(arg==="cart.js"?"cart":"yaml");
    }else if(cmd==="status"){
      writeLog($("#provider-label").textContent+" · "+$("#config-description").textContent);
      writeLog("Sample cart · "+(fixed?"fixed":"original diff"));
    }else writeLog("Unknown demo command. Type help for options.","failed");
    scrollBox.scrollTop=scrollBox.scrollHeight;
  }
  $("#command").onsubmit=e=>{e.preventDefault();execute(prompt.value);prompt.value="";prompt.focus({preventScroll:true})};
  prompt.onkeydown=e=>{
    if(e.key==="ArrowUp"||e.key==="ArrowDown"){
      e.preventDefault();cursor=Math.max(0,Math.min(commands.length,cursor+(e.key==="ArrowUp"?-1:1)));prompt.value=commands[cursor]||"";
    }
  };
  $("#run").onclick=()=>{fixed=false;buildSample();showFile("cart");execute("test 0");prompt.focus({preventScroll:true})};
  writeLog("Local sample · Type help for commands.","helper");
  const screen=$("#screen-toggle");
  function zoom(active){
    studio.classList.toggle("maximized",active);
    document.body.classList.toggle("studio-open",active);
    screen.title=active?"Restore workspace":"Expand workspace";
    screen.setAttribute("aria-label",screen.title);
    icon(screen,active?"shrink":"expand");
    if(active)studio.setAttribute("data-lenis-prevent","");
    else studio.removeAttribute("data-lenis-prevent");
    $(".mast").inert=active;
    for(const el of all(".opening-scene,main>section:not(#setup),footer,.lab-title,.instructions"))el.inert=active;
    if(!active)screen.focus({preventScroll:true});
  }
  // Robust inline scroll handoff: main-page Lenis smooth scroll glides straight over #setup
  // without stalling. Inner panes only capture wheel scroll after the user clicks inside
  // the workbench AND only while the hovered pane can still scroll in that direction.
  let wbEngaged=false;
  const SCROLLABLE_SEL=".wb-pane,.editor pre,.wb-view,.terminal-body,.wb-panel-body";
  studio.addEventListener("pointerdown",()=>{wbEngaged=true;studio.classList.add("is-engaged")});
  studio.addEventListener("pointerleave",()=>{wbEngaged=false;studio.classList.remove("is-engaged")});
  studio.addEventListener("wheel",e=>{
    if(studio.classList.contains("maximized"))return;
    if(!wbEngaged)return;
    const pane=e.target.closest?.(SCROLLABLE_SEL);
    if(!pane)return;
    const canY=pane.scrollHeight>pane.clientHeight+2;
    if(!canY)return;
    const atTop=pane.scrollTop<=1;
    const atBottom=pane.scrollTop+pane.clientHeight>=pane.scrollHeight-1;
    const goingDown=e.deltaY>0;
    const goingUp=e.deltaY<0;
    if((goingDown&&!atBottom)||(goingUp&&!atTop)){
      e.stopPropagation();
    }
  },{passive:true});
  // Keep vertical wheel scrolling unlocked on mobile/touch when inline
  document.addEventListener("pointerdown",e=>{
    if(wbEngaged&&!studio.contains(e.target)){wbEngaged=false;studio.classList.remove("is-engaged")}
  });
  screen.onclick=()=>zoom(!studio.classList.contains("maximized"));
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&studio.classList.contains("maximized"))zoom(false)});
  const demoButton=$("#auto-run");
  let task=0,watchEditor=false,manualStop=false,ended=false;
  let waitUntil=0,waitingFor=0,nextTimer,ghost;
  function demoLabel(){
    $("#setup").classList.toggle("demo-held",manualStop && !ended);
    const title=ended?"Replay demo":manualStop?"Resume demo":"Pause demo";
    demoButton.querySelector("span").textContent=title;
    demoButton.querySelector("use").setAttribute("href",ended?"#restart":manualStop?"#play":"#pause");
    demoButton.setAttribute("aria-label",title);
  }
  const queue=[];
  function add(fn,delay){queue.push({fn,delay})}
  function typeCommand(value,after){
    for(let j=0;j<=value.length;j++){
      add(()=>{
        if(!j){ghost=writeLog("$ ","entered");$("#command").hidden=true}
        ghost.textContent="$ "+value.slice(0,j)+"▌";
      },j===value.length?360:69);
    }
    add(()=>{
      ghost.remove();
      ghost=null;
      execute(value);
      $("#command").hidden=false;
      scrollBox.scrollTop=scrollBox.scrollHeight;
    },after);
  }
  add(()=>{
    fixed=false;
    buildSample();
    history.replaceChildren();
    writeLog("Preparing .github/workflows/prix.yml","helper");
    showFile("yaml");
  },4300);
  add(()=>{
    writeLog("Workflow ready · "+$("#provider-label").textContent,"success");
    showFile("cart");
  },2650);
  typeCommand("test 0",1700);
  typeCommand("fix",1900);
  typeCommand("test 2",1300);
  add(()=>{
    showFile("yaml",false);
    code.parentElement.scrollTop=0;
    writeLog("2 tests passed · prix.yml ready to download","success");
    finishTyping();
  },2300);
  function advance(){
    nextTimer=null;
    if(manualStop||!watchEditor||document.hidden)return;
    if(task>=queue.length)task=0;
    const step=queue[task++];
    step.fn();
    waitingFor=step.delay;
    waitUntil=performance.now()+waitingFor;
    nextTimer=setTimeout(advance,waitingFor);
  }
  function synchronize(){
    demoLabel();
    if(ended)return;
    if(manualStop||!watchEditor||document.hidden){
      if(nextTimer!==null&&nextTimer!==undefined){
        clearTimeout(nextTimer);nextTimer=null;
        waitingFor=Math.max(0,waitUntil-performance.now());
      }
      typeTimeline?.pause();
    }else if(!nextTimer){
      typeTimeline?.resume();
      waitUntil=performance.now()+waitingFor;
      nextTimer=setTimeout(advance,waitingFor);
    }
  }
  function interrupt(){
    if(ended)return;
    ended=true;
    clearTimeout(nextTimer);nextTimer=null;
    ghost?.remove();ghost=null;
    $("#command").hidden=false;
    finishTyping();
    demoLabel();
  }
  demoButton.onclick=()=>{
    if(ended){
      task=0;manualStop=false;ended=false;waitingFor=0;
      finishTyping();
    }else manualStop=!manualStop;
    synchronize();
  };
  for(const e of ["click","keydown","focusin"])studio.addEventListener(e,event=>{
    if(event.target.closest("button,input,label,a")&&!event.target.closest("#auto-run,#screen-toggle,#type-again"))interrupt();
  },true);
  $("#type-again").onclick=()=>{
    const writing=!!typeTimeline;
    interrupt();
    if(!writing)typeLines();else finishTyping();
  };
  document.addEventListener("visibilitychange",synchronize);

  new IntersectionObserver(([entry])=>{
    watchEditor=entry.isIntersecting&&entry.intersectionRatio>=.42;
    synchronize();
  },{threshold:.42,rootMargin:"-60px 0px 0px"}).observe($(".editor"));
  document.addEventListener("prix-motion",finishTyping);
  reduce.addEventListener("change",finishTyping);
})();

}
