/* Migrated verbatim from PRIX static frontend src/scripts/workbench.js */
export function initWorkbench() {
  if (typeof window === 'undefined') return;
  const key = '__prix_initWorkbench';
  if (window[key]) return;
  window[key] = true;
(() => {
  const $=q=>document.querySelector(q);
  const all=q=>Array.from(document.querySelectorAll(q));
  const studio=$(".studio.wb");
  if(!studio)return;

  // Illustrative PR #284 commit graph, file tree, diffs, and MCP context preview.
  // Topologically ordered 4-lane orthogonal Git DAG (single continuous SVG).
  // Lanes: 0 = main (#5eaef0), 1 = feature/cart (#c49be8), 2 = remedy/pr-284 (#d9f747), 3 = fix/checkout-tax (#f08c4b)
  const laneColors=["#5eaef0","#c49be8","#d9f747","#f08c4b"];
  const commits=[
    {
      id:"merge-282",sha:"c8e20b4",branch:"main",author:"PRIX team",time:"1m ago",
      msg:"Merge PR #282: fix/checkout-tax into main",tag:"merge",tagClass:"merge",
      lane:0,parents:["main-1","hotfix-1"],isMerge:true,
      file:"src/checkout.js",hunk:"@@ -21,6 +21,8 @@ merge fix/checkout-tax",
      rows:[
        {type:"ctx",oldLn:21,newLn:21,code:"export function finalizeTotal(subtotal, rate) {"},
        {type:"del",oldLn:22,newLn:"",code:"  return subtotal * (1 + rate)"},
        {type:"add",oldLn:"",newLn:22,code:"  const rounded = Math.round(subtotal * 100) / 100"},
        {type:"add",oldLn:"",newLn:23,code:"  return Math.round(rounded * (1 + rate) * 100) / 100"},
        {type:"ctx",oldLn:23,newLn:24,code:"}"}
      ],
      comment:{
        line:"src/checkout.js:22",
        text:"Merged cleanly from <code>fix/checkout-tax</code>. Rebase note: <code>feature/cart</code> should be re-checked after tax rounding lands.",
        reply:"Parents: 61e4b3a (main) + f12a7c8 (fix/checkout-tax)"
      }
    },
    {
      id:"remedy-2",sha:"9d3a1f0",branch:"remedy/pr-284",author:"prix-bot",time:"2m ago",
      msg:"test(remedy): add qty=0 regression assertion",tag:"Remedy",tagClass:"mcp",
      lane:2,parents:["remedy-1"],
      file:"src/cart.test.js",hunk:"@@ -1,6 +1,8 @@ regression tests",
      rows:[
        {type:"ctx",oldLn:1,newLn:1,code:"import { lineTotal } from './cart.js'"},
        {type:"ctx",oldLn:2,newLn:2,code:""},
        {type:"add",oldLn:"",newLn:3,code:"// Removed item must evaluate to $0"},
        {type:"add",oldLn:"",newLn:4,code:"assert.equal(lineTotal(25, 0), 0)"},
        {type:"ctx",oldLn:3,newLn:5,code:"assert.equal(lineTotal(25, 2), 50)"},
        {type:"ctx",oldLn:4,newLn:6,code:"assert.equal(lineTotal(25, undefined), 25)"}
      ],
      comment:{
        line:"src/cart.test.js:4",
        text:"Added a focused regression test covering <code>qty = 0</code> alongside the existing positive and <code>undefined</code> cases.",
        reply:"Branch remedy/pr-284 passes 3/3 sample assertions."
      }
    },
    {
      id:"remedy-1",sha:"7c4f2b1",branch:"remedy/pr-284",author:"prix-bot",time:"4m ago",
      msg:"chore(remedy): use nullish coalescing in lineTotal",tag:"PR #285",tagClass:"mcp",
      lane:2,parents:["feat-3"],
      file:"src/cart.js",hunk:"@@ -1,6 +1,6 @@ export function lineTotal(price, qty)",
      rows:[
        {type:"ctx",oldLn:1,newLn:1,code:"export function lineTotal(price, qty) {"},
        {type:"del",oldLn:2,newLn:"",code:"  const units = qty || 1"},
        {type:"add",oldLn:"",newLn:2,code:"  const units = qty ?? 1"},
        {type:"ctx",oldLn:3,newLn:3,code:"  return price * units"},
        {type:"ctx",oldLn:4,newLn:4,code:"}"},
        {type:"ctx",oldLn:5,newLn:5,code:""},
        {type:"ctx",oldLn:6,newLn:6,code:"// Verified: lineTotal(25, 0) === 0, lineTotal(25, undefined) === 25"}
      ],
      comment:{
        line:"src/cart.js:2",
        text:"Replacing <code>||</code> with <code>??</code> keeps <code>0</code> as a valid removed-item quantity while falling back to <code>1</code> for <code>null</code> or <code>undefined</code>. Opened on a separate branch so your team chooses whether to merge.",
        reply:"@ai-pr-reviewer which edge cases did you check? → Tested 0, 2, null, and undefined in sample runner."
      }
    },
    {
      id:"feat-3",sha:"e41a8d9",branch:"feature/cart",author:"PRIX team",time:"9m ago",
      msg:"feat(cart): add default quantity fallback",tag:"Flagged",tagClass:"warn",
      lane:1,parents:["feat-mcp"],
      file:"src/cart.js",hunk:"@@ -1,8 +1,8 @@ export function lineTotal(price, qty)",
      rows:[
        {type:"ctx",oldLn:1,newLn:1,code:"export function lineTotal(price, qty) {"},
        {type:"del",oldLn:2,newLn:"",code:"  return price * qty"},
        {type:"add",oldLn:"",newLn:2,code:"  const units = qty || 1"},
        {type:"add",oldLn:"",newLn:3,code:"  return price * units"},
        {type:"ctx",oldLn:4,newLn:4,code:"}"},
        {type:"ctx",oldLn:5,newLn:5,code:""},
        {type:"ctx",oldLn:6,newLn:6,code:"// A removed item should cost $0."},
        {type:"ctx",oldLn:7,newLn:7,code:"const total = lineTotal(25, 0)"}
      ],
      comment:{
        line:"src/cart.js:2",
        text:"<code>qty || 1</code> treats <code>0</code> as falsy, so removing an item charges <code>$25.00</code> downstream in <code>checkout.js</code> and <code>receipt.js</code>. Suggested fix: <code>qty ?? 1</code>.",
        reply:"Impact trace: src/cart.js → src/checkout.js:18 → src/receipt.js:9"
      }
    },
    {
      id:"hotfix-1",sha:"f12a7c8",branch:"fix/checkout-tax",author:"PRIX team",time:"14m ago",
      msg:"fix(tax): round subtotal before currency format",tag:"hotfix",tagClass:"hotfix",
      lane:3,parents:["main-1"],
      file:"src/checkout.js",hunk:"@@ -21,4 +21,5 @@ round subtotal cents",
      rows:[
        {type:"ctx",oldLn:21,newLn:21,code:"export function roundCents(value) {"},
        {type:"del",oldLn:22,newLn:"",code:"  return Number(value)"},
        {type:"add",oldLn:"",newLn:22,code:"  return Math.round(Number(value) * 100) / 100"},
        {type:"ctx",oldLn:23,newLn:23,code:"}"}
      ],
      comment:{
        line:"src/checkout.js:22",
        text:"Eliminates floating-point drift (e.g. <code>24.99999999</code>) prior to tax calculation and receipt rendering.",
        reply:"Branched from main (61e4b3a) · Merged in c8e20b4"
      }
    },
    {
      id:"feat-mcp",sha:"b45d9e2",branch:"feature/cart",author:"PRIX team",time:"18m ago",
      msg:"feat(mcp): register symbol-trace & rules URIs",tag:"MCP",tagClass:"mcp",
      lane:1,parents:["feat-2"],
      file:".prix/mcp-context.json",hunk:"@@ -1,6 +1,11 @@ mcp context providers",
      rows:[
        {type:"ctx",oldLn:1,newLn:1,code:"{"},
        {type:"ctx",oldLn:2,newLn:2,code:'  "sources": ['},
        {type:"add",oldLn:"",newLn:3,code:'    "mcp://prix/ast/symbols?entry=src/cart.js",'},
        {type:"add",oldLn:"",newLn:4,code:'    "mcp://repo/fs/.prix/clean-architecture.md"'},
        {type:"ctx",oldLn:3,newLn:5,code:"  ]"},
        {type:"ctx",oldLn:4,newLn:6,code:"}"}
      ],
      comment:{
        line:".prix/mcp-context.json:3",
        text:"Connects the sample AST symbol graph and architecture rules so review prompts include downstream callers automatically.",
        reply:"Open the MCP tab to inspect the full JSON-RPC 2.0 bundle."
      }
    },
    {
      id:"feat-2",sha:"a90c3e5",branch:"feature/cart",author:"PRIX team",time:"21m ago",
      msg:"refactor(checkout): call lineTotal for subtotal",tag:"Downstream",tagClass:"ok",
      lane:1,parents:["feat-1"],
      file:"src/checkout.js",hunk:"@@ -15,7 +15,8 @@ export function computeCharge(item)",
      rows:[
        {type:"ctx",oldLn:15,newLn:15,code:"import { lineTotal } from './cart.js'"},
        {type:"ctx",oldLn:16,newLn:16,code:""},
        {type:"ctx",oldLn:17,newLn:17,code:"export function computeCharge(item) {"},
        {type:"del",oldLn:18,newLn:"",code:"  const amount = item.price * item.qty"},
        {type:"add",oldLn:"",newLn:18,code:"  const amount = lineTotal(item.price, item.qty)"},
        {type:"add",oldLn:"",newLn:19,code:"  return { sku: item.sku, amount }"},
        {type:"ctx",oldLn:20,newLn:20,code:"}"}
      ],
      comment:{
        line:"src/checkout.js:18",
        text:"No direct defect here, but this caller inherits the falsy-zero bug from <code>lineTotal()</code>. Once <code>cart.js</code> uses <code>??</code>, zero-qty charges drop back to <code>$0.00</code>.",
        reply:"Verified export trace via AST symbol graph."
      }
    },
    {
      id:"main-1",sha:"61e4b3a",branch:"main",author:"PRIX team",time:"29m ago",
      msg:"chore(ci): pin PRIX action to commit SHA",tag:"main",tagClass:"main",
      lane:0,parents:["base-0"],
      file:".github/workflows/prix.yml",hunk:"@@ -16,3 +16,3 @@ pin action SHA",
      rows:[
        {type:"ctx",oldLn:16,newLn:16,code:"      - uses: actions/checkout@v6"},
        {type:"del",oldLn:17,newLn:"",code:"      - uses: EURION-AI/PRIX@main"},
        {type:"add",oldLn:"",newLn:17,code:"      - uses: EURION-AI/PRIX@22c4daf251ed1c87567ce67278546f25bd894056"}
      ],
      comment:{
        line:".github/workflows/prix.yml:17",
        text:"Pinned workflow action to an immutable commit SHA so upstream updates cannot unexpectedly alter PR review runs.",
        reply:"Recommended supply-chain best practice."
      }
    },
    {
      id:"feat-1",sha:"52b71c0",branch:"feature/cart",author:"PRIX team",time:"34m ago",
      msg:"feat(receipt): format line subtotal for order summary",tag:"Receipt",tagClass:"ok",
      lane:1,parents:["base-0"],
      file:"src/receipt.js",hunk:"@@ -6,6 +6,7 @@ export function formatReceipt(charge)",
      rows:[
        {type:"ctx",oldLn:6,newLn:6,code:"export function formatReceipt(charge) {"},
        {type:"ctx",oldLn:7,newLn:7,code:"  const label = charge.sku"},
        {type:"del",oldLn:8,newLn:"",code:"  return `${label}: $${charge.amount}`"},
        {type:"add",oldLn:"",newLn:8,code:"  const total = charge.amount.toFixed(2)"},
        {type:"add",oldLn:"",newLn:9,code:"  return `${label}: $${total}`"},
        {type:"ctx",oldLn:10,newLn:10,code:"}"}
      ],
      comment:{
        line:"src/receipt.js:9",
        text:"Formatting looks clean. Keep an eye on upstream <code>computeCharge()</code> output when <code>qty === 0</code>.",
        reply:"Zero-item receipt expectation: $0.00"
      }
    },
    {
      id:"base-0",sha:"22c4daf",branch:"main",author:"PRIX team",time:"2h ago",
      msg:"ci: add PRIX review workflow and clean-arch rules",tag:"base",tagClass:"main",
      lane:0,parents:[],isBase:true,
      file:".prix/clean-architecture.md",hunk:"@@ -0,0 +1,6 @@",
      rows:[
        {type:"add",oldLn:"",newLn:1,code:"# Architecture Review Rules"},
        {type:"add",oldLn:"",newLn:2,code:""},
        {type:"add",oldLn:"",newLn:3,code:"- Keep data access in the service layer."},
        {type:"add",oldLn:"",newLn:4,code:"- Flag falsy defaults (||) on numeric prices or quantities."},
        {type:"add",oldLn:"",newLn:5,code:"- Collect automated patches on a separate Remedy PR branch."},
        {type:"add",oldLn:"",newLn:6,code:"- Always include a human review checkpoint before merge."}
      ],
      comment:{
        line:".prix/clean-architecture.md:4",
        text:"Loaded into PRIX review context as repository policy. Rules from this file are included in the MCP context bundle when enabled.",
        reply:"Synced from base commit 22c4daf."
      }
    }
  ];

  const files=[
    {group:".github/workflows",name:"prix.yml",ext:"yml",badge:"M",add:24,del:0,action:"yaml"},
    {group:"src",name:"cart.js",ext:"js",badge:"M",add:2,del:1,commitId:"feat-3"},
    {group:"src",name:"checkout.js",ext:"js",badge:"M",add:2,del:1,commitId:"feat-2"},
    {group:"src",name:"receipt.js",ext:"js",badge:"M",add:2,del:1,commitId:"feat-1"},
    {group:".prix",name:"clean-architecture.md",ext:"md",badge:"A",add:6,del:0,commitId:"base-0"},
    {group:".prix",name:"mcp-context.json",ext:"json",badge:"A",add:18,del:0,action:"mcp"}
  ];

  const mcpSources=[
    {id:"github-diff",name:"GitHub PR Diff",desc:"Pulls commits, base/head hunks, and review comments for PR #284.",uri:"mcp://github/repos/storefront/pulls/284/diff",enabled:true},
    {id:"symbol-graph",name:"Symbol Trace Graph",desc:"Traces exported lineTotal() callers across checkout.js & receipt.js.",uri:"mcp://prix/ast/symbols?entry=src/cart.js",enabled:true},
    {id:"repo-rules",name:"Repository Rules",desc:"Reads .prix/clean-architecture.md policy constraints.",uri:"mcp://repo/fs/.prix/clean-architecture.md",enabled:true},
    {id:"runner-checks",name:"Runner Syntax Check",desc:"Runs temporary snippet verification when tooling is present.",uri:"mcp://runner/checks/verify-snippet",enabled:true}
  ];

  let activeRail="commits";
  let activeCommit=commits[3]; // e41a8d9 (flagged commit) by default
  let diffMode="split";
  let wbTab=null; // null = studio.js yaml/cart visible; "diff" | "mcp" = wb-view visible
  let fixApplied=false;
  let activePanel="terminal";

  const railButtons=all("[data-rail]");
  const sidePanes=all("[data-pane]");
  const wbTabs=all("[data-wb-tab]");
  const baseTabs=all("[data-tab]");
  const diffView=$("#wb-diff-view");
  const mcpView=$("#wb-mcp-view");
  const workflowPre=$("#workflow-code");
  const samplePre=$("#sample-code");
  const panelButtons=all("[data-panel]");

  function setRail(name){
    activeRail=name;
    railButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.rail===name)));
    sidePanes.forEach(p=>{p.hidden=p.dataset.pane!==name});
  }
  railButtons.forEach(b=>b.onclick=()=>setRail(b.dataset.rail));

  function showWbTab(name){
    wbTab=name;
    if(name){
      baseTabs.forEach(b=>b.setAttribute("aria-pressed","false"));
      wbTabs.forEach(b=>{
        const on=b.dataset.wbTab===name;
        b.setAttribute("aria-pressed",String(on));
        b.classList.toggle("active-wb",on);
      });
      workflowPre.hidden=true;
      samplePre.hidden=true;
      diffView.hidden=name!=="diff";
      mcpView.hidden=name!=="mcp";
      $("#lab-status").textContent=name==="diff"?`Diff · ${activeCommit.sha}`:"MCP context ready";
      $("#line-count").textContent=name==="diff"?`${activeCommit.rows.length} lines`:`${mcpSources.filter(m=>m.enabled).length}/4 sources`;
      if(name==="diff")renderDiff();
      if(name==="mcp")renderMcp();
    }else{
      wbTabs.forEach(b=>{
        b.setAttribute("aria-pressed","false");
        b.classList.remove("active-wb");
      });
      diffView.hidden=true;
      mcpView.hidden=true;
    }
  }
  wbTabs.forEach(b=>b.onclick=()=>showWbTab(b.dataset.wbTab));
  baseTabs.forEach(b=>b.addEventListener("click",()=>showWbTab(null),true));

  let suppressAutoSwitch=false;
  // Keep studio.js automated tab switches cleanly visible when it switches tabs.
  const syncFromStudio=()=>{
    if(suppressAutoSwitch)return;
    if(!workflowPre.hidden||!samplePre.hidden){
      if(wbTab!==null)showWbTab(null);
    }
  };
  new MutationObserver(syncFromStudio).observe(workflowPre,{attributes:true,attributeFilter:["hidden"]});
  new MutationObserver(syncFromStudio).observe(samplePre,{attributes:true,attributeFilter:["hidden"]});

  // Single continuous orthogonal SVG Git graph (GitKraken / VS Code Git Graph style).
  // Sharp vertical rails + 8px rounded 90-degree elbows, zero gaps, clean bridge cutouts.
  function renderCommitTree(){
    const list=$("#wb-commit-list");
    list.replaceChildren();
    const indexById=Object.fromEntries(commits.map((c,i)=>[c.id,i]));
    const laneX=[12,26,40,54];
    const H=48, R=8, totalH=commits.length*H;
    const nodeY=i=>i*H+H/2;

    const svgWrap=document.createElement("div");
    svgWrap.className="wb-dag-wrap";
    svgWrap.style.height=totalH+"px";

    let rails="", bridges="", nodes="";
    // First pass: draw straight vertical rails, then orthogonal elbows with subtle bridge cutouts.
    for(const [ci,c] of commits.entries()){
      const x1=laneX[c.lane], y1=nodeY(ci);
      for(const pid of c.parents){
        const pi=indexById[pid];
        if(pi===undefined)continue;
        const p=commits[pi];
        const x2=laneX[p.lane], y2=nodeY(pi);
        const color=c.isMerge && p.lane!==c.lane ? laneColors[p.lane] : laneColors[c.lane];
        if(x1===x2){
          rails+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
        }else if(c.isMerge && p.lane>c.lane){
          // Merge-in: child is on left (x1, y1), parent rises up from right (x2, y2) and turns left into (x1, y1)
          const d=`M${x2} ${y2} V${y1+R} Q${x2} ${y1} ${x2-R} ${y1} H${x1}`;
          bridges+=`<path d="${d}" fill="none" stroke="#201f29" stroke-width="4.4" stroke-linecap="round"/>`;
          bridges+=`<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
        }else if(c.lane>p.lane){
          // Branch-out: parent is on left (x2, y2), leaves right and turns straight up into (x1, y1)
          const d=`M${x2} ${y2} H${x1-R} Q${x1} ${y2} ${x1} ${y2-R} V${y1}`;
          bridges+=`<path d="${d}" fill="none" stroke="#201f29" stroke-width="4.4" stroke-linecap="round"/>`;
          bridges+=`<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
        }else{
          // Right-to-left branch fallback
          const d=`M${x2} ${y2} H${x1+R} Q${x1} ${y2} ${x1} ${y2-R} V${y1}`;
          bridges+=`<path d="${d}" fill="none" stroke="#201f29" stroke-width="4.4" stroke-linecap="round"/>`;
          bridges+=`<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
        }
      }
    }
    // Second pass: crisp dots on top of every rail
    for(const [ci,c] of commits.entries()){
      const cx=laneX[c.lane], cy=nodeY(ci);
      const isSelected=c.id===activeCommit.id;
      const dotColor=c.tagClass==="warn"?"#ff9882":laneColors[c.lane];
      if(isSelected){
        nodes+=`<circle cx="${cx}" cy="${cy}" r="8" fill="${dotColor}" opacity=".22"/>`;
      }
      if(c.isMerge){
        nodes+=`<circle cx="${cx}" cy="${cy}" r="5.3" fill="#201f29" stroke="${dotColor}" stroke-width="2.1"/>`;
        nodes+=`<circle cx="${cx}" cy="${cy}" r="2.1" fill="${dotColor}"/>`;
      }else{
        nodes+=`<circle cx="${cx}" cy="${cy}" r="4.6" fill="${dotColor}" stroke="#201f29" stroke-width="1.9"/>`;
      }
    }
    svgWrap.innerHTML=`<svg class="wb-dag-svg" width="66" height="${totalH}" viewBox="0 0 66 ${totalH}" aria-hidden="true">${rails}${bridges}${nodes}</svg>`;

    const rowsWrap=document.createElement("div");
    rowsWrap.className="wb-dag-rows";
    commits.forEach(c=>{
      const btn=document.createElement("button");
      btn.type="button";
      btn.className="wb-commit-row";
      btn.setAttribute("aria-pressed",String(c.id===activeCommit.id));
      btn.innerHTML=`<span class="wb-commit-info"><span class="wb-commit-msg">${esc(c.msg)}</span><span class="wb-commit-sub"><span class="wb-commit-sha">${c.sha}</span><span>${c.time}</span><span class="wb-commit-tag ${c.tagClass}">${c.tag}</span></span></span>`;
      btn.onclick=()=>{
        activeCommit=c;
        renderCommitTree();
        showWbTab("diff");
      };
      rowsWrap.append(btn);
    });

    const board=document.createElement("div");
    board.className="wb-dag-board";
    board.append(svgWrap,rowsWrap);
    list.append(board);
  }

  // Render File Explorer Tree
  function renderFiles(){
    const wrap=$("#wb-file-tree");
    wrap.replaceChildren();
    let lastGroup="";
    for(const f of files){
      if(f.group!==lastGroup){
        lastGroup=f.group;
        const g=document.createElement("div");
        g.className="wb-tree-group";
        g.textContent="▾ "+f.group;
        wrap.append(g);
      }
      const btn=document.createElement("button");
      btn.type="button";
      btn.className="wb-tree-item";
      const active=(f.action==="yaml"&&wbTab===null&&!workflowPre.hidden)
        ||(f.action==="mcp"&&wbTab==="mcp")
        ||(f.commitId&&wbTab==="diff"&&activeCommit.id===f.commitId);
      btn.setAttribute("aria-pressed",String(Boolean(active)));
      btn.innerHTML=`<span class="wb-file-ext ${f.ext}">${f.ext.toUpperCase()}</span><span class="wb-file-name">${f.name}</span><span class="wb-file-stat"><span class="add">+${f.add}</span><span class="del">-${f.del}</span></span><span class="wb-file-badge ${f.badge}">${f.badge}</span>`;
      btn.onclick=()=>{
        if(f.action==="yaml"){showWbTab(null);$('[data-tab="yaml"]').click()}
        else if(f.action==="mcp"){showWbTab("mcp")}
        else if(f.commitId){
          activeCommit=commits.find(c=>c.id===f.commitId)||commits[1];
          renderCommitTree();
          showWbTab("diff");
        }
        renderFiles();
      };
      wrap.append(btn);
    }
  }

  // Escape HTML safely for code lines
  const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

  // Render Split / Unified Diff View
  function renderDiff(){
    const c=activeCommit;
    const isUnified=diffMode==="unified";
    const head=`
      <div class="wb-diff-head">
        <div class="wb-diff-head-left">
          <span class="wb-diff-sha">${c.sha}</span>
          <span class="wb-diff-file">${esc(c.file)}</span>
          <span class="wb-diff-commit">· ${esc(c.branch)} · ${esc(c.author)} (${c.time})</span>
        </div>
        <div class="wb-diff-head-right">
          <span class="wb-commit-tag ${c.tagClass}">${c.tag}</span>
        </div>
      </div>`;

    let body="";
    if(isUnified){
      const rowsHtml=c.rows.map(r=>`<div class="wb-diff-row ${r.type}"><span class="wb-diff-ln">${r.oldLn}</span><span class="wb-diff-ln">${r.newLn}</span><span class="wb-diff-sig">${r.type==="add"?"+":r.type==="del"?"−":" "}</span><span class="wb-diff-code">${esc(r.code)||" "}</span></div>`).join("");
      body=`<div class="wb-diff-grid unified"><div class="wb-diff-hunk">${esc(c.hunk)}</div>${rowsHtml}</div>`;
    }else{
      const leftRows=[],rightRows=[];
      let i=0;
      while(i<c.rows.length){
        const r=c.rows[i];
        if(r.type==="ctx"){leftRows.push(r);rightRows.push(r);i++}
        else if(r.type==="del"&&c.rows[i+1]?.type==="add"){leftRows.push(r);rightRows.push(c.rows[i+1]);i+=2}
        else if(r.type==="del"){leftRows.push(r);rightRows.push({type:"empty",newLn:"",code:""});i++}
        else{leftRows.push({type:"empty",oldLn:"",code:""});rightRows.push(r);i++}
      }
      const mkRow=(r,side)=>`<div class="wb-diff-row ${r.type}"><span class="wb-diff-ln">${side==="l"?r.oldLn:r.newLn}</span><span class="wb-diff-sig">${r.type==="add"?"+":r.type==="del"?"−":" "}</span><span class="wb-diff-code">${esc(r.code)||" "}</span></div>`;
      body=`
        <div class="wb-diff-grid">
          <div class="wb-diff-col">
            <div class="wb-diff-col-head"><span>Base · main</span><span>${esc(c.file)}</span></div>
            ${leftRows.map(r=>mkRow(r,"l")).join("")}
          </div>
          <div class="wb-diff-col">
            <div class="wb-diff-col-head"><span>Head · ${esc(c.branch)}</span><span>${c.sha}</span></div>
            ${rightRows.map(r=>mkRow(r,"r")).join("")}
          </div>
        </div>`;
    }

    const canApply=c.file==="src/cart.js";
    const thread=`
      <div class="wb-review-thread">
        <div class="wb-review-top">
          <span class="wb-review-author"><span class="wb-review-bot">PRIX</span> Inline Review · ${esc(c.comment.line)}</span>
          <span class="wb-pane-meta">${fixApplied&&canApply?"Fix verified in sample":"Human review required"}</span>
        </div>
        <div class="wb-review-body">
          <p>${c.comment.text}</p>
          ${canApply?`<div class="wb-review-actions"><button type="button" class="wb-apply-btn ${fixApplied?"applied":""}" id="wb-apply-fix">${fixApplied?"✓ Applied in sample (undo)":"Apply fix in sample"}</button><button type="button" class="wb-mcp-copy" id="wb-open-checks">View PR checks</button></div>`:""}
          <div class="wb-review-reply">${esc(c.comment.reply)}</div>
        </div>
      </div>`;

    diffView.innerHTML=head+body+thread;
    const applyBtn=$("#wb-apply-fix");
    if(applyBtn){
      applyBtn.onclick=()=>{
        fixApplied=!fixApplied;
        const cmdInput=$("#prompt"), form=$("#command");
        if(cmdInput&&form){
          suppressAutoSwitch=true;
          cmdInput.value=fixApplied?"fix":"reset";
          form.dispatchEvent(new Event("submit",{cancelable:true,bubbles:true}));
          workflowPre.hidden=true;
          samplePre.hidden=true;
          diffView.hidden=false;
          mcpView.hidden=true;
          requestAnimationFrame(()=>{suppressAutoSwitch=false});
        }
        renderDiff();
        renderChecks();
        renderLog();
      };
    }
    const checkBtn=$("#wb-open-checks");
    if(checkBtn)checkBtn.onclick=()=>setPanel("checks");
  }

  // Split / Unified mode switch
  all("[data-diff-mode]").forEach(btn=>{
    btn.onclick=()=>{
      diffMode=btn.dataset.diffMode;
      all("[data-diff-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.diffMode===diffMode)));
      if(wbTab!=="diff")showWbTab("diff");
      else renderDiff();
    };
  });

  // MCP Sidebar & JSON-RPC preview
  function updateMcpBadge(){
    const count=mcpSources.filter(m=>m.enabled).length;
    const badge=$("#wb-mcp-count");
    if(badge)badge.textContent=String(count);
    const sb=$("#wb-sb-mcp");
    if(sb)sb.textContent=`MCP: ${count}/${mcpSources.length}`;
  }
  function renderMcpSidebar(){
    const wrap=$("#wb-mcp-list");
    wrap.replaceChildren();
    for(const m of mcpSources){
      const card=document.createElement("div");
      card.className="wb-mcp-card";
      card.innerHTML=`
        <div class="wb-mcp-top">
          <span class="wb-mcp-name"><span class="wb-mcp-dot ${m.enabled?"":"off"}"></span>${esc(m.name)}</span>
          <input class="wb-mcp-toggle" type="checkbox" ${m.enabled?"checked":""} aria-label="Toggle ${esc(m.name)}">
        </div>
        <div class="wb-mcp-desc">${esc(m.desc)}</div>
        <div class="wb-mcp-uri">${esc(m.uri)}</div>`;
      card.querySelector("input").onchange=e=>{
        m.enabled=e.target.checked;
        card.querySelector(".wb-mcp-dot").classList.toggle("off",!m.enabled);
        updateMcpBadge();
        if(wbTab==="mcp")renderMcp();
      };
      wrap.append(card);
    }
    updateMcpBadge();
  }
  function syntaxJson(obj){
    const raw=esc(JSON.stringify(obj,null,2));
    return raw
      .replace(/"([^"]+)":/g,'<span class="k">"$1"</span>:')
      .replace(/: "([^"]*)"/g,': <span class="s">"$1"</span>')
      .replace(/: (\d+)/g,': <span class="n">$1</span>')
      .replace(/: (true|false)/g,': <span class="b">$1</span>');
  }
  function renderMcp(){
    const active=mcpSources.filter(m=>m.enabled);
    const payload={
      jsonrpc:"2.0",
      method:"prix/reviewContext",
      params:{
        sample:true,
        repository:"storefront",
        pull_request:284,
        head_branch:"feature/cart",
        base_branch:"main",
        provider:$("#provider-label")?.textContent||"Groq",
        active_commit:activeCommit.sha,
        sources:active.map(s=>({id:s.id,uri:s.uri,status:"attached"})),
        policy:{
          inline_suggestions:Boolean($("#inline-review")?.checked),
          thread_replies:Boolean($("#replies")?.checked),
          remedy_pr_branch:"remedy/pr-284",
          human_approval_required:true
        }
      }
    };
    mcpView.innerHTML=`
      <div class="wb-mcp-view">
        <div class="wb-mcp-summary">
          <div class="wb-mcp-badges">
            <span class="wb-mcp-pill"><strong>SAMPLE</strong> · MCP Context Bundle</span>
            <span class="wb-mcp-pill">Sources: <strong>${active.length}/${mcpSources.length}</strong></span>
            <span class="wb-mcp-pill">Commit: <strong>${activeCommit.sha}</strong></span>
          </div>
          <button type="button" class="wb-mcp-copy" id="wb-copy-mcp">Copy JSON</button>
        </div>
        <pre class="wb-json">${syntaxJson(payload)}</pre>
      </div>`;
    $("#wb-copy-mcp").onclick=async e=>{
      try{await navigator.clipboard.writeText(JSON.stringify(payload,null,2));e.target.textContent="Copied ✓"}
      catch{e.target.textContent="Ready"}
      setTimeout(()=>{if(e.target)e.target.textContent="Copy JSON"},1800);
    };
  }
  $("#wb-open-mcp-tab").onclick=()=>showWbTab("mcp");

  // Bottom Panel Tabs (Terminal / PR Checks / Review Log)
  function setPanel(name){
    activePanel=name;
    panelButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.panel===name)));
    $(".terminal-body").hidden=name!=="terminal";
    $("#wb-checks-panel").hidden=name!=="checks";
    $("#wb-log-panel").hidden=name!=="log";
    if(name==="checks")renderChecks();
    if(name==="log")renderLog();
  }
  panelButtons.forEach(b=>b.onclick=()=>setPanel(b.dataset.panel));

  function renderChecks(){
    const checks=[
      {name:"build / bundle",detail:"Static assets & ESM check (sample)",state:"pass"},
      {name:"unit-tests / cart.js",detail:fixApplied?"lineTotal(25, 0) = $0.00 · expected $0.00":"FAIL lineTotal(25, 0) = $25.00 · expected $0.00",state:fixApplied?"pass":"fail"},
      {name:"prix / symbol-trace",detail:"Mapped lineTotal → checkout.js:18 → receipt.js:9",state:"info"},
      {name:"prix / syntax-check",detail:fixApplied?"Proposed fix (??) passed sample check":"Ready to validate suggested patch",state:"pass"},
      {name:"prix / clean-arch",detail:"No direct database query in controller",state:"pass"}
    ];
    $("#wb-checks-panel").innerHTML=checks.map(ch=>`<div class="wb-check-row"><span class="wb-check-dot ${ch.state}"></span><span class="wb-check-name">${esc(ch.name)}</span><span class="wb-check-detail">${esc(ch.detail)}</span><span class="wb-check-state ${ch.state}">${ch.state}</span></div>`).join("");
    const badge=$("#wb-checks-count");
    if(badge)badge.textContent=fixApplied?"5/5":"4/5";
  }

  function renderLog(){
    const events=[
      {state:"info",name:"fetch-pr #284",detail:"Loaded 10 commits across 4 branches (main, feature/cart, remedy/pr-284, fix/checkout-tax)"},
      {state:"info",name:"attach-mcp",detail:`Attached ${mcpSources.filter(m=>m.enabled).length} context sources to review prompt`},
      {state:"info",name:"trace-symbols",detail:"Followed lineTotal() from src/cart.js to checkout.js & receipt.js"},
      {state:fixApplied?"pass":"fail",name:"review-line cart.js:2",detail:fixApplied?"Fix applied in sample: qty ?? 1 returns $0.00":"Flagged falsy fallback qty || 1 (charges $25.00 for qty=0)"},
      {state:"pass",name:"remedy-pr ready",detail:"Branch remedy/pr-284 awaiting human approval to merge"}
    ];
    $("#wb-log-panel").innerHTML=events.map(ev=>`<div class="wb-check-row"><span class="wb-check-dot ${ev.state}"></span><span class="wb-check-name">${esc(ev.name)}</span><span class="wb-check-detail">${esc(ev.detail)}</span><span class="wb-check-state ${ev.state}">${ev.state}</span></div>`).join("");
  }

  // Sync fix state if user runs `fix`/`reset` from terminal or changes provider
  $("#history") && new MutationObserver(()=>{
    const lastText=$("#history").lastElementChild?.textContent||"";
    if(lastText.includes("Replaced || with ??"))fixApplied=true;
    else if(lastText.includes("Restored the original sample"))fixApplied=false;
    else return;
    if(activePanel==="checks")renderChecks();
    if(activePanel==="log")renderLog();
    if(wbTab==="diff")renderDiff();
  }).observe($("#history"),{childList:true});

  ["#inline-review","#replies"].forEach(sel=>{
    const el=$(sel);
    if(el)el.addEventListener("change",()=>{if(wbTab==="mcp")renderMcp()});
  });

  // Initial render
  renderCommitTree();
  renderFiles();
  renderMcpSidebar();
  renderChecks();
  renderLog();
  setRail("commits");
  setPanel("terminal");
})();

}
