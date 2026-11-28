import "./style.css";
import { retrieve, inspectBytes, short, toJSON, addressPattern, asObject, canonical, hashBytes } from "./evidence.js";
import { connectWallet, walletAddress, clearWallet, readReview, readReceipt, readCount, write, settle, contractAddress } from "./chain.js";

const $=id=>document.getElementById(id);
const escape=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let view="overview", selected="", reviews=[], busy=false, packageData=null, stage=null;
try{stage=JSON.parse(localStorage.getItem("formpath.pending")||"null");}catch{localStorage.removeItem("formpath.pending");}
let connection="", mode="wallet";
const stored=()=>{try{return JSON.parse(localStorage.getItem("formpath.reviews")||"[]");}catch{return [];}};
const remember=id=>{const all=stored();const key=contractAddress()+":"+id;if(!all.includes(key))localStorage.setItem("formpath.reviews",JSON.stringify([...all,key].slice(-100)));};
const menu=[["overview","Overview","◫"],["new","New verification","＋"],["evidence","Evidence packages","▤"],["method","How verification works","◇"]];
const badge=(label)=>'<span class="badge '+escape(String(label).toLowerCase())+'">'+escape(label)+'</span>';
const empty='<div class="empty"><span class="empty-symbol">⌘</span><h3>No reviews loaded yet</h3><p>Start a verification or open an existing review by its ID.</p><button class="primary" data-nav="new">Create verification</button></div>';
const txHTML=()=>stage?'<section class="transaction" aria-live="polite"><div><span class="eyebrow">TRANSACTION LIFECYCLE</span><strong>'+escape(stage.stage.replaceAll("_"," "))+'</strong><p>'+escape(stage.method||"")+(stage.hash?' · '+escape(short(stage.hash)):"")+'</p></div>'+(stage.hash?'<button id="copy-hash" class="secondary">Copy transaction hash</button>':"")+'<button class="secondary" id="resume">Check pending transaction</button></section>':"";
function shell(content){
  $("app").innerHTML='<aside><a class="brand" href="#" data-nav="overview"><span class="brand-icon">F</span> FormPath<span class="brand-dot">.</span></a><div class="workspace-label">VERIFICATION WORKSPACE</div><nav>'+menu.map(([id,label,icon])=>'<button class="nav '+(view===id?"active":"")+'" data-nav="'+id+'"><span>'+icon+'</span>'+label+'</button>').join("")+'</nav><div class="aside-bottom"><div class="network"><span class="dot"></span>GenLayer Studionet<small>Development network · 61999</small></div><button class="nav '+(view==="settings"?"active":"")+'" data-nav="settings"><span>⚙</span>Network settings</button><a class="source-link" href="https://github.com/ANZA24k/FormPath" target="_blank" rel="noopener">Source & documentation ↗</a></div></aside><div class="workspace"><header><div class="breadcrumb">Workspace <span>/</span> '+escape(view==="detail"?"Verification":menu.find(x=>x[0]===view)?.[1]||"Network settings")+'</div><div class="wallet-actions"><button class="secondary" id="studio-mode">Studio wallet</button><button class="wallet" id="connect">'+(connection?escape(short(connection)):"Connect MetaMask")+'</button></div></header><main>'+txHTML()+content+'</main><footer>FormPath · Evidence before conclusions.<span>Powered by GenLayer consensus</span></footer></div><div id="toast" role="status"></div>';
  bind();
}
function title(kicker,heading,description,action=""){return '<div class="page-title"><div><span class="eyebrow">'+kicker+'</span><h1>'+heading+'</h1><p>'+description+'</p></div>'+action+'</div>';}
function render(){
  if(view==="overview")overview();else if(view==="new")newReview();else if(view==="evidence")evidence();else if(view==="method")method();else if(view==="settings")settings();else detail();

}
function overview(){
  const counts={COMPLIANT:0,INCONSISTENT:0,INCONCLUSIVE:0};
  for(const r of reviews)counts[r.verdict]++;
  const content=title("POLICY MEETS PRACTICE","Every applicant deserves<br>a path that makes sense.","Verify that your digital form follows the rules you publish.",'<button class="primary" data-nav="new">＋ New verification</button>')+
  '<section class="intro"><div><span class="tag">A CLEARER STANDARD FOR FORMS</span><h2>Your policy says one thing.<br>Does your form agree?</h2><p>Trace every branch, check required fields, and let independent validators examine the interpretation.</p><button class="light-button" data-nav="method">Explore the verification process</button></div><div class="path-visual" aria-label="Policy to form logic to verified result"><div class="path-card"><span>▤</span>Published policy<small>Immutable evidence</small></div><div class="path-line"></div><div class="path-split"><div class="path-card compact">Form paths</div><div class="path-card compact">Policy meaning</div></div><div class="path-line"></div><div class="path-card final-card">✓ Evidence-linked verdict</div></div></section>'+
  '<section class="stats"><div><span>Loaded reviews</span><strong>'+reviews.length+'</strong><small>From this browser’s review list</small></div>'+Object.entries(counts).map(([k,v])=>'<div><span>'+k[0]+k.slice(1).toLowerCase()+'</span><strong>'+v+'</strong><small>'+({COMPLIANT:"Model and policy agree",INCONSISTENT:"An evidenced inconsistency",INCONCLUSIVE:"Further review needed"}[k])+'</small></div>').join("")+'</section>'+
  '<section class="panel"><div class="section-heading"><div><h2>Verification register</h2><p>Live contract state for the reviews you open.</p></div><button class="secondary" id="refresh">Refresh state</button></div><form id="open-form" class="inline-form"><label for="open-id">Open review</label><input id="open-id" placeholder="Review ID" required maxlength="40"/><button class="secondary" type="submit">Load review</button></form>'+
  (reviews.length?'<div class="table-wrap"><table><thead><tr><th>Review / evidence</th><th>Phase</th><th>Verdict</th><th>Receipt chain</th><th></th></tr></thead><tbody>'+reviews.map(r=>'<tr><td><strong>'+escape(r.title)+'</strong><small>'+escape(r.id)+' · SHA-256 '+escape(short(r.sha256))+'</small></td><td>'+badge(r.phase)+'</td><td>'+badge(r.verdict)+'</td><td>'+r.receipt_count+' entries</td><td><button class="text-button" data-review="'+escape(r.id)+'">View review</button></td></tr>').join("")+'</tbody></table></div>':empty)+'</section><div class="scope-note"><span>◇</span><div><strong>A verdict with a defined scope.</strong><p>FormPath checks your submitted model and pinned policy. It does not certify an unsubmitted production form or make decisions about individual people.</p></div></div>';
  shell(content);
}
function newReview(){
  shell(title("START A REVIEW","Bring the policy.<br>We’ll follow the paths.","Pin a public evidence package before requesting consensus.")+
  '<div class="two-column"><section class="panel"><div class="section-heading"><div><h2>Review details</h2><p>Evidence is immutable after creation.</p></div><span class="step-label">01 / EVIDENCE</span></div><form id="create-form"><label for="review-title">Review name</label><input id="review-title" required maxlength="160" placeholder="e.g. Workshop registration · release 1.2"/><label for="case-id">Unique review ID</label><input id="case-id" required pattern="[A-Za-z][A-Za-z0-9_-]{0,39}" value="review-'+crypto.randomUUID().replaceAll("-","").slice(0,16)+'"/><label for="source-url">Commit-pinned package URL</label><input id="source-url" type="url" required placeholder="https://raw.githubusercontent.com/owner/repo/40-char-commit/package.json"/><p class="field-help">Full commit SHA required. Branch names and mutable links are rejected.</p><div class="button-row"><button type="button" class="secondary" id="inspect">Inspect package</button><label class="file-label">Inspect a local file<input id="file" type="file" accept=".json,application/json"/></label></div><div id="package-preview" aria-live="polite"></div><div class="divider"></div><p class="field-help">Only public, non-personal evidence belongs on a public chain. An organization must establish the authority of its own policy source.</p><button class="primary full" type="submit">Create immutable review</button></form></section><div><section class="panel guidance"><span class="eyebrow">YOUR EVIDENCE PACKAGE</span><h2>One package.<br>A complete view.</h2><ol><li><strong>Published requirements</strong><p>Full policy text, scope, and exact quotations for each rule.</p></li><li><strong>Form logic</strong><p>Finite answer domains, branch nodes, visibility and required conditions.</p></li><li><strong>Expected scenarios</strong><p>Named acceptance and rejection cases, bound to the same commit.</p></li></ol><a href="https://github.com/ANZA24k/FormPath/blob/main/docs/EVIDENCE.md" target="_blank" rel="noopener">Read the package specification ↗</a></section><div class="small-note">Up to 8 fields · 16 branch nodes · 256 exhaustive states · 24 KiB</div></div></div>');
  packageData=null;
}
function previewPackage(value){
  const b=value.data;
  $("package-preview").innerHTML='<div class="package-summary"><div>'+badge("LOCAL INSPECTION")+'<strong>'+escape(b.title)+'</strong></div><dl><dt>SHA-256</dt><dd class="hash">'+value.sha256+'</dd><dt>Raw byte length</dt><dd>'+value.byteLength+'</dd><dt>Fields / branches</dt><dd>'+b.fields.length+' / '+b.nodes.length+'</dd><dt>Publisher (self-reported)</dt><dd>'+escape(b.publisher)+'</dd></dl><p>Hash verified locally. Schema and verdict require contract execution.</p></div>';
}
function evidence(){
  shell(title("REPRODUCIBLE INPUTS","Evidence you can trace.","Start with a fictional sample package, then adapt it to your organization.")+'<div class="cards">'+[["compliant","Consistent model","A complete two-field workshop registration with a faithful adult-status rule."],["inconsistent","Unintended exclusion","A contact gate rejects a valid registration path."],["hidden-required","Hidden required field","An otherwise eligible path requires a field that the form hides."]].map(([id,name,desc])=>'<article class="panel fixture"><span class="fixture-icon">▤</span><h2>'+name+'</h2><p>'+desc+'</p><a class="secondary" download href="/fixtures/'+id+'.json">Download package</a><a class="text-button" href="https://github.com/ANZA24k/FormPath/blob/main/fixtures/'+id+'.json" target="_blank" rel="noopener">View source ↗</a></article>').join("")+'</div><section class="panel"><h2>Source authority is part of your review process.</h2><p>The samples are fictional and test reproducibility. A commit and a checksum prove which bytes were checked; they do not prove who had the authority to publish a policy. For real reviews, use an organization-controlled repository, preserve the policy version and cite its official publication.</p></section>');
}
function method(){
  shell(title("HOW IT WORKS","Two kinds of checks.<br>One accountable result.","Deterministic logic and independent semantic review each have a defined job.")+
  '<div class="method-grid">'+[["Pin & lock","Bind the full package URL, raw SHA-256 and byte count. The owner locks the case before any retrieval."],["Exhaust the model","The contract enumerates every declared assignment, traverses branches, finds cycles and unreachable nodes, and checks required-field parity."],["Validate the meaning","GenLayer validators independently re-run the semantic task against the same policy. Mapping and completeness decisions must agree."],["Keep the evidence","Review, challenge, and adjudication append linked receipts. Disputes keep the earlier verdict in the receipt chain."]].map(([a,b],i)=>'<section class="panel method-card"><span class="method-number">'+(i+1)+'</span><h2>'+a+'</h2><p>'+b+'</p></section>').join("")+'</div><section class="panel"><h2>What the verdict means</h2><div class="verdict-def">'+badge("COMPLIANT")+'<p>All exhaustive model checks pass, and independent consensus accepts a faithful and complete policy translation.</p>'+badge("INCONSISTENT")+'<p>A clear policy mistranslation, or an exhaustive mismatch against a faithfully translated complete policy model.</p>'+badge("INCONCLUSIVE")+'<p>Ambiguous mapping, incomplete policy coverage, or a pending dispute. A failed network transaction never becomes a verdict.</p></div><p class="field-help">A finite enum model cannot prove arbitrary JavaScript behavior. Numeric ranges must be partitioned into complete boundary classes before submission. No AI judgment bypasses deterministic findings. Network failures may leave the preceding on-chain state unchanged.</p></section>');
}
function settings(){
  let address="";try{address=contractAddress();}catch{}
  shell(title("NETWORK & WALLETS","Connect to the right contract.","Studionet · Chain ID 61999 · Development use")+'<section class="panel narrow"><h2>FormPath contract</h2><p>No deployed address is bundled until its source and lifecycle are verified. Setting an address here does not certify that deployment.</p><form id="settings-form"><label for="contract">Contract address</label><input id="contract" required pattern="0x[0-9a-fA-F]{40}" placeholder="0x…" value="'+escape(address)+'"/><button class="primary" type="submit">Save for this session</button></form><div class="divider"></div><h2>Use the Studio built-in wallet</h2><p>Studio keeps its own wallet. FormPath cannot sign as that address. Copy a method and its arguments from the review, execute it in Studio, then refresh the review here to read the resulting state.</p><a class="secondary" href="https://studio.genlayer.com/contracts" target="_blank" rel="noopener">Open GenLayer Studio ↗</a><p class="field-help">Never paste a private key or seed phrase into FormPath.</p><div class="divider"></div><h2>Deployment status</h2><p>Contract deployment, website publication and live wallet execution are pending verification. Source and automated checks are tracked in GitHub.</p></section>');
}
function detail(){
  const r=reviews.find(r=>r.id===selected);
  if(!r){view="overview";overview();return;}
  const d=r.deterministic||{},s=r.semantic||{};
  let b=null;try{b=r.evidence?JSON.parse(r.evidence):null;}catch{}
  const owner=connection&&r.owner.toLowerCase()===connection.toLowerCase();
  const actions=[];
  if(r.phase==="DRAFT")actions.push(["lock_review","Lock review",[r.id],!owner&&mode!=="studio"]);
  if(r.phase==="LOCKED")actions.push(["submit_evidence","Retrieve & check evidence",[r.id],false]);
  if(r.phase==="SUBMITTED")actions.push(["review","Request GenLayer review",[r.id],false]);
  if(r.phase==="REVIEWED"&&r.verdict==="INCONCLUSIVE"&&r.attempts<2)actions.push(["retry_inconclusive","Open one retry",[r.id],!owner&&mode!=="studio"]);
  if(r.phase==="DISPUTED")actions.push(["adjudicate","Adjudicate challenge",[r.id],false]);
  shell(title("REVIEW / "+escape(r.id),escape(r.title),"Immutable source. Reproducible paths. Accountable interpretation.",'<button class="secondary" id="refresh">Refresh state</button>')+
  '<div class="review-state"><div>'+badge(r.phase)+badge(r.verdict)+'</div><span>Owner '+escape(short(r.owner))+' · '+r.receipt_count+' receipts</span></div>'+
  '<div class="action-bar">'+actions.map(([fn,label,args,disabled])=>'<button class="primary" data-action="'+fn+'" '+(disabled?"disabled title=\"Connect the review owner wallet to continue\"":"")+'>'+label+'</button>').join("")+'<button class="secondary" id="export">Export review</button><button class="secondary" id="receipts">Load receipt chain</button></div>'+
  (mode==="studio"?'<section class="studio-banner"><strong>Studio wallet workflow</strong><p>Action buttons copy the exact method and arguments. Execute them in Studio with your built-in wallet; return here and refresh. No transaction is reported as sent by copying instructions.</p><a href="https://studio.genlayer.com/contracts" target="_blank" rel="noopener">Open Studio ↗</a></section>':"")+
  '<div class="two-column"><section class="panel"><div class="section-heading"><div><h2>Deterministic path analysis</h2><p>Every combination in the declared domains.</p></div>'+badge(d.states?d.states+" STATES":"PENDING")+'</div>'+
  (d.states?'<div class="mini-stats"><div><strong>'+d.states+'</strong><span>states checked</span></div><div><strong>'+d.finding_count+'</strong><span>findings</span></div><div><strong>'+(d.scenarios||[]).filter(x=>x.passed).length+'/'+(d.scenarios||[]).length+'</strong><span>scenarios pass</span></div></div>'+
  '<div class="finding-list">'+(d.findings?.length?d.findings.map(x=>'<details><summary>'+escape(x.code.replaceAll("_"," "))+' <span>'+escape(x.target)+'</span></summary><p>'+escape(x.detail)+'</p><pre>'+escape(toJSON(x.answers))+'</pre></details>').join(""):'<p class="success-note">✓ No inconsistency found in the declared model.</p>')+'</div>'+(d.truncated?'<p class="field-help">First 32 findings shown. The full finding count is preserved.</p>':""):'<div class="empty compact-empty"><p>Lock the review and retrieve evidence to run path analysis.</p></div>')+
  '</section><section class="panel"><div class="section-heading"><div><h2>Policy interpretation</h2><p>Independent GenLayer consensus.</p></div></div>'+
  (s.mapping?'<dl><dt>Model mapping</dt><dd>'+badge(s.mapping)+'</dd><dt>Policy coverage</dt><dd>'+badge(s.coverage)+'</dd></dl><blockquote>'+escape(s.quote)+'</blockquote><p>'+escape(s.reason)+'</p>':'<div class="empty compact-empty"><span class="empty-symbol">◇</span><p>Request review after the evidence is checked. No AI verdict has been recorded yet.</p></div>')+'</section></div>'+
  '<section class="panel"><div class="section-heading"><div><h2>Source commitment</h2><p>Exact bytes reviewed by the contract.</p></div></div><dl><dt>Source URL</dt><dd>'+(r.url.startsWith("https://raw.githubusercontent.com/")?'<a href="'+escape(r.url)+'" target="_blank" rel="noopener">'+escape(r.url)+'</a>':escape(r.url))+'</dd><dt>SHA-256</dt><dd class="hash">'+escape(r.sha256)+'</dd><dt>Raw bytes</dt><dd>'+r.bytes+'</dd><dt>Receipt head</dt><dd class="hash">'+escape(r.head)+'</dd></dl>'+(b?'<details><summary>View pinned policy and schema</summary><pre>'+escape(toJSON(b))+'</pre></details>':"")+'</section>'+
  (r.phase==="REVIEWED"&&!r.challenge?'<section class="panel"><h2>Challenge this interpretation</h2><p>One grounded challenge is permitted. It marks the review as disputed until independent adjudication.</p><form id="challenge-form"><label for="reason">What was misinterpreted?</label><textarea id="reason" required minlength="20" maxlength="1200" rows="3"></textarea><label for="quote">Exact quotation from the pinned policy</label><textarea id="quote" required minlength="5" maxlength="800" rows="2"></textarea><button class="secondary" type="submit">Submit grounded challenge</button></form></section>':"")+
  (r.challenge?'<section class="panel"><h2>Challenge record</h2><pre>'+escape(toJSON(asObject(r.challenge)))+'</pre><p>Challenger '+escape(r.challenger)+'</p></section>':"")+'<section class="panel" id="receipt-panel" hidden><h2>Append-only receipt chain</h2><div id="receipt-list"></div></section>');
  for(const [fn,,args] of actions)document.querySelector('[data-action="'+fn+'"]')?.addEventListener("click",()=>perform(fn,args));
}
function toast(message,error=false){
  const t=$("toast");if(!t)return;t.textContent=message;t.className="show"+(error?" error":"");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.className="",7000);
}
async function guard(fn){
  if(busy)return;busy=true;document.querySelectorAll("button").forEach(b=>{b.dataset.wasDisabled=String(b.disabled);b.disabled=true;});
  try{await fn();}catch(e){toast(e.message||String(e),true);}
  finally{busy=false;document.querySelectorAll("[data-was-disabled]").forEach(b=>{b.disabled=b.dataset.wasDisabled==="true";delete b.dataset.wasDisabled;});}
}
function txStage(value){stage=value;const existing=document.querySelector(".transaction");if(existing)existing.outerHTML=txHTML();else document.querySelector("main")?.insertAdjacentHTML("afterbegin",txHTML());bindTx();}
async function perform(fn,args){
  if(mode==="studio"){
    let address;try{address=contractAddress();}catch(e){toast(e.message,true);return;}
    const task={contract:address,chainId:61999,method:fn,args};
    await navigator.clipboard.writeText(toJSON(task));toast("Method and arguments copied. Execute in Studio, then refresh this review.");return;
  }
  await guard(async()=>{
    await write(fn,args,txStage);
    if(args[0])await loadReview(args[0],false);
  });
}
async function loadReview(id,navigate=true){
  if(!/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(id))throw Error("Enter a valid review ID.");
  const result=await readReview(id);
  remember(id);reviews=reviews.filter(x=>x.id!==id);reviews.unshift(result);
  if(navigate){selected=id;view="detail";}render();
}
async function refresh(){
  const address=contractAddress();
  const ids=stored().filter(x=>x.startsWith(address+":")).map(x=>x.slice(address.length+1));
  const results=await Promise.allSettled(ids.map(id=>readReview(id)));
  reviews=results.filter(x=>x.status==="fulfilled").map(x=>x.value);
  if(results.some(x=>x.status==="rejected"))toast("Some reviews could not be refreshed. Check the address and RPC availability.",true);
  render();
}
async function create(){
  const id=$("case-id").value,title=$("review-title").value,url=$("source-url").value;
  // Re-fetch the URL at creation; a local file inspection alone is never a source commitment.
  const pkg=await retrieve(url);
  const args=[id,title,url,pkg.sha256,pkg.byteLength];
  if(mode==="studio"){
    await navigator.clipboard.writeText(toJSON({contract:contractAddress(),chainId:61999,method:"create_review",args}));
    toast("Create method copied. Execute in Studio, then open review "+id+".");
    return;
  }
  await write("create_review",args,txStage);await loadReview(id);
}
function download(value,name){
  const url=URL.createObjectURL(new Blob([toJSON(value)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function bind(){
  document.querySelectorAll("[data-nav]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();if(busy)return;view=b.dataset.nav;render();}));
  document.querySelectorAll("[data-review]").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.review;view="detail";render();}));
  $("connect")?.addEventListener("click",()=>guard(async()=>{connection=await connectWallet();mode="wallet";render();toast("Wallet connected to Studionet.");}));
  $("studio-mode")?.addEventListener("click",()=>{mode=mode==="studio"?"wallet":"studio";if(view!=="detail"&&view!=="new")view="settings";render();toast(mode==="studio"?"Studio workflow selected. Execute copied methods in Studio.":"MetaMask workflow selected.");});
  $("refresh")?.addEventListener("click",()=>guard(refresh));
  $("open-form")?.addEventListener("submit",e=>{e.preventDefault();const id=$("open-id").value;guard(()=>loadReview(id));});
  $("inspect")?.addEventListener("click",async()=>{try{packageData=await retrieve($("source-url").value);previewPackage(packageData);}catch(e){toast(e.message,true);}});
  $("file")?.addEventListener("change",async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>24576)throw Error("Package exceeds 24 KiB.");packageData=await inspectBytes(new Uint8Array(await file.arrayBuffer()));previewPackage(packageData);}catch(e){toast(e.message,true);}});
  $("create-form")?.addEventListener("submit",e=>{e.preventDefault();guard(create);});
  $("settings-form")?.addEventListener("submit",e=>{e.preventDefault();const value=$("contract").value;if(!addressPattern.test(value)){toast("Invalid address.",true);return;}sessionStorage.setItem("formpath.contract",value);reviews=[];toast("Address saved for this session.");});
  $("challenge-form")?.addEventListener("submit",e=>{e.preventDefault();perform("challenge",[selected,$("reason").value,$("quote").value]);});
  $("export")?.addEventListener("click",()=>download(reviews.find(x=>x.id===selected),"formpath-"+selected+".json"));
  $("receipts")?.addEventListener("click",async()=>{
    try{
      const r=reviews.find(x=>x.id===selected);
      const receipts=await Promise.all(Array.from({length:r.receipt_count},(_,i)=>readReceipt(r.id,i)));
      let previous="0".repeat(64);
      for(const receipt of receipts){const {hash,...payload}=receipt;if(receipt.previous!==previous||await hashBytes(new TextEncoder().encode(canonical(payload)))!==hash)throw Error("Receipt chain hash mismatch.");previous=hash;}
      if(previous!==r.head)throw Error("Receipt chain does not match the review head.");
      $("receipt-panel").hidden=false;
      $("receipt-list").innerHTML=receipts.map(x=>'<details><summary>'+x.seq+' · '+escape(x.event)+' · '+escape(x.verdict)+'</summary><pre>'+escape(toJSON(x))+'</pre></details>').join("");
    }catch(e){toast(e.message,true);}
  });
  bindTx();
}
window.ethereum?.on?.("accountsChanged",()=>{clearWallet();connection="";render();toast("Wallet account changed. Reconnect before signing.");});
window.ethereum?.on?.("chainChanged",()=>{clearWallet();connection="";render();toast("Wallet network changed. Reconnect to Studionet.");});
render();

function bindTx(){
  document.querySelectorAll("#resume").forEach(b=>{b.onclick=()=>guard(async()=>{
    const raw=localStorage.getItem("formpath.pending");if(!raw)throw Error("No pending transaction in this browser.");
    const pending=JSON.parse(raw);await settle(pending,txStage);if(pending.args?.[0])await loadReview(pending.args[0]);else await refresh();
  });});
  if($("copy-hash"))$("copy-hash").onclick=()=>navigator.clipboard.writeText(stage.hash).then(()=>toast("Transaction hash copied."));
}
