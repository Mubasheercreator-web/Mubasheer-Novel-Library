const DB_NAME="mubasheerNovelLibrary", DB_VERSION=1, STORE="books";
let db, currentBook=null, currentParts=[], currentPart=0, activeFilter="all", fontLarge=false, toastTimer;
const $=id=>document.getElementById(id);
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:"id"});req.onsuccess=()=>{db=req.result;resolve(db)};req.onerror=()=>reject(req.error)})}
function tx(mode="readonly"){return db.transaction(STORE,mode).objectStore(STORE)}
function allBooks(){return new Promise((res,rej)=>{const r=tx().getAll();r.onsuccess=()=>res(r.result.sort((a,b)=>b.added-a.added));r.onerror=()=>rej(r.error)})}
function saveBook(book){return new Promise((res,rej)=>{const r=tx("readwrite").put(book);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function deleteBook(id){return new Promise((res,rej)=>{const r=tx("readwrite").delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2400)}
function escapeHTML(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function titleFromName(name){return name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim()||"Untitled novel"}
function countChapters(text){return (text.match(/^\s*(?:chapter|episode|part)\s+[\wIVXLCDM-]+/gim)||[]).length||1}
async function importFiles(files){
 let added=0;
 for(const file of [...files]){
  const ext=file.name.split(".").pop().toLowerCase();
  if(!["txt","md","html","htm","pdf"].includes(ext)){toast("Unsupported file: "+file.name);continue}
  try{
   const isPdf=ext==="pdf";let raw=isPdf?await file.arrayBuffer():await file.text();
   if(["html","htm"].includes(ext)){const doc=new DOMParser().parseFromString(raw,"text/html");raw=doc.body.innerText||doc.body.textContent||raw;}
   const book={id:crypto.randomUUID(),title:titleFromName(file.name),fileName:file.name,type:isPdf?"pdf":"text",content:isPdf?raw:raw,added:Date.now(),updated:Date.now(),lastPosition:0,favourite:false,chapters:isPdf?0:countChapters(raw),lastRead:0};
   await saveBook(book);added++;
  }catch(e){console.error(e)}
 }
 await render();if(added)toast(`${added} novel${added>1?"s":""} added to your library`);
}
function makeCard(b){
 const card=document.createElement("article");card.className="book-card";
 const cover=document.createElement("div");cover.className="cover";const word=document.createElement("span");word.textContent=b.title;cover.append(word);
 const info=document.createElement("div");info.className="book-info";
 const h=document.createElement("h3");h.textContent=b.title;
 const meta=document.createElement("div");meta.className="book-meta";meta.textContent=b.type==="pdf"?"PDF document":`${b.chapters} chapter${b.chapters===1?"":"s"} · ${b.lastRead?"Reading":"Not started"}`;
 const actions=document.createElement("div");actions.className="card-actions";
 const read=document.createElement("button");read.className="read-btn";read.textContent=b.lastRead?"Continue reading":"Start reading";read.onclick=()=>openBook(b.id);
 const fav=document.createElement("button");fav.className="mini-btn";fav.title="Favourite";fav.textContent=b.favourite?"★":"☆";fav.onclick=async()=>{b.favourite=!b.favourite;await saveBook(b);render()};
 const more=document.createElement("button");more.className="mini-btn";more.textContent="•••";more.onclick=()=>showDetails(b.id);
 actions.append(read,fav,more);info.append(h,meta,actions);card.append(cover,info);return card;
}
async function render(){
 const books=await allBooks();$("bookCount").textContent=books.length;$("chapterCount").textContent=books.reduce((n,b)=>n+(b.chapters||0),0);$("savedCount").textContent=books.filter(b=>b.favourite).length;
 const q=$("searchInput").value.toLowerCase();let list=books.filter(b=>b.title.toLowerCase().includes(q)||b.fileName.toLowerCase().includes(q));
 if(activeFilter==="favourites")list=list.filter(b=>b.favourite);if(activeFilter==="continue")list=list.filter(b=>b.lastRead>0);
 const root=$("library");root.innerHTML="";
 if(!list.length){const empty=document.createElement("div");empty.className="empty-state";empty.innerHTML='<div class="empty-icon">▤</div><h3>'+(books.length?"No stories found":"Your library is waiting")+'</h3><p>'+(books.length?"Try another search or filter.":"Add a story file from ChatGPT, Claude or your phone. Your collection will be saved on this device.")+'</p><button class="primary-btn" id="emptyAddBtn">Import a novel</button>';root.append(empty);$("emptyAddBtn").onclick=chooseFiles;return}
 list.forEach(b=>root.append(makeCard(b)));
}
function splitParts(text){
 const lines=text.replace(/\r/g,"").split("\n"), starts=[];
 const re=/^\s*(chapter|episode|part)\s+[\wIVXLCDM-]+.*$/i;
 lines.forEach((line,i)=>{if(re.test(line.trim()))starts.push(i)});
 if(starts.length<2)return [{title:"Full story",text}];
 const parts=[];if(starts[0]>0&&lines.slice(0,starts[0]).join("").trim())parts.push({title:"Opening",text:lines.slice(0,starts[0]).join("\n")});
 starts.forEach((s,i)=>parts.push({title:lines[s].trim(),text:lines.slice(s,starts[i+1]??lines.length).join("\n")}));
 return parts;
}
function renderText(text){
 const safe=escapeHTML(text);
 return safe.split(/\n{2,}/).map(block=>{const t=block.trim();if(!t)return "";if(/^#{1,3}\s/.test(t)){const level=(t.match(/^#+/)[0].length);return `<h${level}>${t.replace(/^#{1,3}\s*/,"")}</h${level}>`}if(/^(CHAPTER|EPISODE|PART)\b/i.test(t))return `<h2 class="chapter-heading">${t}</h2>`;return `<p>${t.replace(/\n/g,"<br>")}</p>`}).join("");
}
async function openBook(id){
 const b=(await allBooks()).find(x=>x.id===id);if(!b)return;currentBook=b;
 $("readerBookTitle").textContent=b.title;
 if(b.type==="pdf"){
  const blob=new Blob([b.content],{type:"application/pdf"}),url=URL.createObjectURL(blob);
  $("readerContent").innerHTML="";const frame=document.createElement("iframe");frame.src=url;frame.style="width:100%;height:100%;min-height:65vh;border:0;background:white";$("readerContent").append(frame);currentParts=[];$("chapterPosition").textContent="PDF";
 }else{
  currentParts=splitParts(b.content);currentPart=Math.min(b.lastPosition||0,currentParts.length-1);showPart();
 }
 $("readerDialog").showModal();b.lastRead=Date.now();await saveBook(b);render();
}
async function showPart(){
 const part=currentParts[currentPart];if(!part)return;$("readerContent").innerHTML=renderText(part.text);$("chapterPosition").textContent=`${currentPart+1} / ${currentParts.length}`;$("progressBar").style.width=((currentPart+1)/currentParts.length*100)+"%";$("prevChapter").disabled=currentPart===0;$("nextChapter").textContent=currentPart===currentParts.length-1?"Finish ✓":"Next →";
 currentBook.lastPosition=currentPart;await saveBook(currentBook);
}
$("prevChapter").onclick=()=>{if(currentPart>0){currentPart--;showPart();$("readerContent").scrollTop=0}};
$("nextChapter").onclick=()=>{if(currentPart<currentParts.length-1){currentPart++;showPart();$("readerContent").scrollTop=0}else toast("You've reached the end of this story!")};
$("closeReader").onclick=()=>{$("readerDialog").close();render()};
$("fontBtn").onclick=()=>{fontLarge=!fontLarge;document.documentElement.style.setProperty("--reader-size",fontLarge?"22px":"19px")};
async function showDetails(id){
 const b=(await allBooks()).find(x=>x.id===id);if(!b)return;
 $("detailBody").innerHTML=`<div class="eyebrow">BOOK DETAILS</div><h2>${escapeHTML(b.title)}</h2><p>File: ${escapeHTML(b.fileName)}<br>Format: ${b.type.toUpperCase()}<br>Chapters detected: ${b.chapters||"Not applicable"}<br>Added: ${new Date(b.added).toLocaleDateString()}</p><div class="detail-actions"><button class="primary-btn" id="detailRead">Read now</button><button class="secondary-btn" id="detailFav">${b.favourite?"Remove favourite":"Add to favourites"}</button><button class="secondary-btn" id="detailExport">Export file</button><button class="secondary-btn" id="detailDelete">Delete</button></div>`;
 $("detailDialog").showModal();
 $("detailRead").onclick=()=>{$("detailDialog").close();openBook(id)};
 $("detailFav").onclick=async()=>{b.favourite=!b.favourite;await saveBook(b);$("detailDialog").close();render()};
 $("detailExport").onclick=()=>downloadBook(b);
 $("detailDelete").onclick=async()=>{if(confirm("Delete this novel from your library?")){await deleteBook(id);$("detailDialog").close();render();toast("Novel deleted")}};
}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function downloadBook(b){const mime=b.type==="pdf"?"application/pdf":"text/plain";downloadBlob(new Blob([b.content],{type:mime}),b.fileName)}
function chooseFiles(){$("fileInput").click()}
async function backup(){
 const books=await allBooks();const payload={app:"Mubasheer Novel Library",version:1,exported:new Date().toISOString(),books:books.map(b=>({...b,content:b.type==="pdf"?Array.from(new Uint8Array(b.content)):b.content}))};
 downloadBlob(new Blob([JSON.stringify(payload)],{type:"application/json"}),"Mubasheer-Novel-Library-Backup.json");toast("Library backup created");
}
async function restore(file){
 try{const data=JSON.parse(await file.text());if(!Array.isArray(data.books))throw Error("Invalid backup");for(const raw of data.books){const b={...raw,id:crypto.randomUUID()};if(b.type==="pdf")b.content=new Uint8Array(b.content).buffer;await saveBook(b)}await render();toast("Backup imported successfully")}catch(e){toast("Could not read that backup file")}
}
$("addBtn").onclick=chooseFiles;$("emptyAddBtn")?.addEventListener("click",chooseFiles);$("bottomAddBtn").onclick=chooseFiles;
$("fileInput").onchange=e=>{importFiles(e.target.files);e.target.value=""};
$("backupBtn").onclick=backup;$("bottomBackupBtn").onclick=backup;$("restoreBtn").onclick=()=>$("backupInput").click();$("bottomRestoreBtn").onclick=()=>$("backupInput").click();
$("backupInput").onchange=e=>{if(e.target.files[0])restore(e.target.files[0]);e.target.value=""};

$("sortBtn").onclick=()=>toast("Showing newest additions first");
$("searchInput").oninput=render;
document.querySelectorAll(".filter").forEach(btn=>btn.onclick=()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));btn.classList.add("active");activeFilter=btn.dataset.filter;render()});
$("closeDetail").onclick=()=>$("detailDialog").close();
(async()=>{try{await openDB();await render();if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(console.warn)}catch(e){console.error(e);toast("Storage is unavailable in this browser")}})();
