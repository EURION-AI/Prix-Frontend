export function initExperience(scope) {
  const $=selector=>document.querySelector(selector);
  const all=selector=>Array.from(document.querySelectorAll(selector));

  // Run both versions of the default against the selected sample input.
  for(const b of all("[data-qty]")){
    b.onclick=()=>{
      for(const button of all("[data-qty]"))button.setAttribute("aria-pressed",String(button===b));
      const qty=b.dataset.qty==="missing"?undefined:Number(b.dataset.qty);
      const before=25*(qty||1), expected=25*(qty??1);
      $(".test-result code").textContent=`lineTotal(25, ${qty})`;
      const result=$(".test-result .error");
      result.textContent="$"+before.toFixed(2);
      result.classList.toggle("valid",expected===before);
      $(".expect").textContent=(expected===before?"Matches ":"Expected ")+"$"+expected.toFixed(2);
      if(!$("#workflow").classList.contains("scroll-review")&&$("#player").innerText==="Pause")$("#player").click();
    };
  }
  for(const b of all("[data-file]")){
    b.onclick=()=>{
      all("[data-file]").forEach(v=>v.setAttribute("aria-pressed",String(v===b)));
      const tag=document.createElement("code");
      tag.textContent=b.dataset.file+".js";
      $(".note").replaceChildren(tag,b.dataset.file==="checkout"?
        " uses the result to calculate the charge.":" prints that amount on the order receipt.");
      if(!$("#workflow").classList.contains("scroll-review")&&$("#player").innerText==="Pause")$("#player").click();
    };
  }

  const search=$("#query");
  const topics=all(".filters button");
  const questions=all(".questions details");
  // Two independent stacks keep the opposite column still when a
  // question opens. Redistribute on filtering, never on expand/collapse.
  const columns=[document.createElement("div"),document.createElement("div")];
  columns.forEach(column=>column.className="faq-stack");
  $(".questions").prepend(...columns);
  const list = $(".questions");
  scope.onDispose(() => {
    list.append(...questions);
    columns.forEach(column => column.remove());
  });
  scope.listen(document,"keydown",e=>{
    if(e.key!=="/" || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input,textarea,[contenteditable]"))return;
    const bounds=$("#faq").getBoundingClientRect();
    if(bounds.top>innerHeight || bounds.bottom<0 || $("#faq").inert)return;
    e.preventDefault();
    search.focus();
  });
  const normalize=str=>str.toLowerCase().replace(/[-_]/g," ");
  function filter(topic){
    const words=normalize(search.value.trim()).split(/\s+/);
    let hits=0;
    for(const item of questions) {
      const content=normalize(item.textContent);
      item.hidden=!(topic==="All"||item.dataset.topic===topic)||!words.every(w=>content.includes(w));
      if(item.hidden)item.open=false;
      else hits++;
    }
    const split=Math.ceil(hits/2);
    let pos=0;
    for(const item of questions){
      columns[!item.hidden && pos++>=split?1:0].append(item);
    }
    columns[0].hidden=hits===0;
    columns[1].hidden=hits<2;
    $(".result-count").textContent=hits===1?"1 question":hits+" questions";
    $(".no-hits").hidden=Boolean(hits);
    topics.forEach(b=>b.setAttribute("aria-pressed",String(b.textContent===topic)));
  }
  topics.forEach(b=>b.onclick=()=>filter(b.textContent));
  search.oninput=()=>filter($('.filters [aria-pressed=true]').textContent);
  $(".no-hits button").onclick=()=>{search.value="";filter("All");search.focus()};
  filter("All");

}
