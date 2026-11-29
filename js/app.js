const CATS=["Electronics","ID / Cards","Books & Notes","Bags","Keys","Clothing","Bottles & Lunch","Other"];
const ICON={"Electronics":"🎧","ID / Cards":"🪪","Books & Notes":"📚","Bags":"🎒","Keys":"🔑","Clothing":"🧥","Bottles & Lunch":"🥤","Other":"📦"};
const ADMIN_PW="admin123";
const $=s=>document.querySelector(s);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- storage ---------- */
function load(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
function save(k,v){localStorage.setItem(k,JSON.stringify(v))}
function seed(){
  if(localStorage.getItem("su_items")) return;
  const d=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
  save("su_items",[
   {id:1,type:"found",title:"Black wireless earbuds case",category:"Electronics",date:d(1),place:"Canteen",desc:"Black case with a small scratch on the lid.",name:"Security Office",contact:"security@sai.edu",photo:"",status:"open"},
   {id:2,type:"lost",title:"Student ID card",category:"ID / Cards",date:d(2),place:"Bus bay",desc:"Blue lanyard, B.Tech CSE.",name:"Ravi K",contact:"9876500011",photo:"",status:"open"},
   {id:3,type:"found",title:"Data Structures notebook",category:"Books & Notes",date:d(3),place:"Library, 2nd floor",desc:"Green cover, name written inside.",name:"Library Desk",contact:"library@sai.edu",photo:"",status:"open"},
   {id:4,type:"lost",title:"Steel water bottle",category:"Bottles & Lunch",date:d(4),place:"Block C classroom 204",desc:"Silver, dent near the bottom.",name:"Anitha S",contact:"anitha@sai.edu",photo:"",status:"open"}]);
  save("su_claims",[]);
}
const items=()=>load("su_items",[]);
const claims=()=>load("su_claims",[]);

/* ---------- navigation ---------- */
function show(){
  const v=(location.hash||"#browse").slice(1);
  const id=["browse","report","admin"].includes(v)?v:"browse";
  document.querySelectorAll(".view").forEach(s=>s.classList.toggle("on",s.id===id));
  document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("on",a.dataset.view===id));
  if(id==="browse") renderGrid();
  if(id==="admin") renderAdmin();
}
addEventListener("hashchange",show);

/* ---------- browse ---------- */
function renderGrid(){
  const all=items();
  $("#stats").innerHTML=`<span>${all.filter(i=>i.type==="lost"&&i.status==="open").length} lost</span><span>${all.filter(i=>i.type==="found"&&i.status==="open").length} found</span><span>${all.filter(i=>i.status==="returned").length} returned</span>`;
  const q=$("#q").value.toLowerCase(),t=$("#fType").value,c=$("#fCat").value;
  const list=all.filter(i=>(!t||i.type===t)&&(!c||i.category===c)&&(`${i.title} ${i.place} ${i.desc}`.toLowerCase().includes(q))).sort((a,b)=>b.id-a.id);
  $("#grid").innerHTML=list.length?list.map(i=>`
   <article class="item" tabindex="0" data-id="${i.id}">
     <div class="ph" ${i.photo?`style="background-image:url('${i.photo}')"`:""}>${i.photo?"":ICON[i.category]||"📦"}</div>
     <div class="body"><span class="badge ${i.status==="returned"?"returned":i.type}">${i.status==="returned"?"Returned":i.type==="lost"?"Lost":"Found"}</span>
     <h3>${esc(i.title)}</h3><div class="meta">${esc(i.place)} · ${i.date}</div></div></article>`).join("")
   :`<p class="empty">No items match. Try a different search, or report the item yourself.</p>`;
}
function openItem(id){
  const i=items().find(x=>x.id==id); if(!i) return;
  const canClaim=i.status==="open";
  $("#dlgBody").innerHTML=`
   ${i.photo?`<img src="${i.photo}" alt="${esc(i.title)}">`:""}
   <h3>${esc(i.title)}</h3>
   <p class="meta">${i.type==="lost"?"Lost":"Found"} at ${esc(i.place)} on ${i.date} · ${esc(i.category)}</p>
   <p>${esc(i.desc)}</p>
   ${canClaim?`<label>${i.type==="found"?"Is this yours? Describe a detail only the owner would know":"Did you find this? Tell us where it is now"}<textarea id="proof" rows="2" required></textarea></label>
   <label>Your name<input id="cName" required></label><label>Phone or email<input id="cContact" required></label>
   <div class="row"><button class="btn ghost" value="cancel" formnovalidate>Close</button><button class="btn" id="sendClaim" value="x">${i.type==="found"?"Claim this item":"Send message to owner"}</button></div>`
   :`<p class="msg">This item has been returned to its owner.</p><button class="btn ghost" value="cancel">Close</button>`}`;
  $("#dlg").showModal();
  const b=$("#sendClaim");
  if(b) b.onclick=e=>{
    const f=$("#dlgBody"); if(!f.checkValidity()) return; e.preventDefault();
    const cl=claims(); cl.push({id:Date.now(),itemId:i.id,proof:$("#proof").value,name:$("#cName").value,contact:$("#cContact").value,status:"pending"});
    save("su_claims",cl); $("#dlg").close(); alert("Sent. The security office will contact you.");
  };
}
$("#grid").addEventListener("click",e=>{const a=e.target.closest(".item"); if(a) openItem(a.dataset.id)});
$("#grid").addEventListener("keydown",e=>{if(e.key==="Enter"){const a=e.target.closest(".item"); if(a) openItem(a.dataset.id)}});
["#q","#fType","#fCat"].forEach(s=>$(s).addEventListener("input",renderGrid));

/* ---------- report ---------- */
$("#reportForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const f=new FormData(e.target),file=f.get("photo"),msg=$("#reportMsg");
  let photo="";
  if(file&&file.size){
    if(file.size>700*1024){msg.textContent="Photo must be under 700 KB.";msg.className="msg err";return}
    photo=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(file)});
  }
  const all=items();
  all.push({id:Date.now(),type:f.get("type"),title:f.get("title").trim(),category:f.get("category"),date:f.get("date"),place:f.get("place").trim(),desc:f.get("desc").trim(),name:f.get("name").trim(),contact:f.get("contact").trim(),photo,status:"open"});
  try{save("su_items",all)}catch(err){msg.textContent="Storage full. Use a smaller photo.";msg.className="msg err";return}
  e.target.reset(); e.target.date.value=new Date().toISOString().slice(0,10);
  msg.textContent="Report submitted. It now appears under Browse items.";msg.className="msg good";
});

/* ---------- admin ---------- */
function renderAdmin(){
  const on=sessionStorage.getItem("su_admin")==="1";
  $("#loginForm").hidden=on; $("#adminPanel").hidden=!on; if(!on) return;
  const its=items(),cl=claims().filter(c=>c.status==="pending");
  $("#claims").innerHTML=cl.length?cl.map(c=>{const i=its.find(x=>x.id===c.itemId)||{title:"(deleted)"};
   return `<div class="line"><div><b>${esc(i.title)}</b><div class="meta">${esc(c.name)} · ${esc(c.contact)}<br>“${esc(c.proof)}”</div></div>
   <div><button class="btn ok" data-a="approve" data-id="${c.id}">Mark returned</button> <button class="btn no" data-a="reject" data-id="${c.id}">Reject</button></div></div>`}).join(""):`<p class="msg">No pending requests.</p>`;
  $("#allItems").innerHTML=its.map(i=>`<div class="line"><div><span class="badge ${i.status==="returned"?"returned":i.type}">${i.status==="returned"?"Returned":i.type}</span> <b>${esc(i.title)}</b><div class="meta">${esc(i.name)} · ${esc(i.contact)}</div></div>
   <button class="btn ghost" data-a="del" data-id="${i.id}">Delete</button></div>`).join("");
}
$("#loginForm").addEventListener("submit",e=>{
  e.preventDefault();
  if($("#pw").value===ADMIN_PW){sessionStorage.setItem("su_admin","1");$("#pw").value="";renderAdmin()}
  else{$("#loginMsg").textContent="Wrong password. Try again.";$("#loginMsg").className="msg err"}
});
$("#logout").onclick=()=>{sessionStorage.removeItem("su_admin");renderAdmin()};
$("#adminPanel").addEventListener("click",e=>{
  const b=e.target.closest("button[data-a]"); if(!b) return;
  const id=+b.dataset.id,a=b.dataset.a;
  if(a==="del"){ if(confirm("Delete this item?")){save("su_items",items().filter(i=>i.id!==id));save("su_claims",claims().filter(c=>c.itemId!==id))} }
  else{
    const cl=claims(),c=cl.find(x=>x.id===id);
    c.status=a==="approve"?"approved":"rejected"; save("su_claims",cl);
    if(a==="approve"){const its=items();its.find(i=>i.id===c.itemId).status="returned";save("su_items",its)}
  }
  renderAdmin();
});

/* ---------- init ---------- */
seed();
CATS.forEach(c=>{$("#fCat").add(new Option(c,c));$("#catSel").add(new Option(c,c))});
$("#reportForm").date.value=new Date().toISOString().slice(0,10);
show();
