// ResolveX COMPLETE – main UI (index.html) running on Firebase Auth + Firestore + Storage.
// Project: resolvex-6a83f. Run via a local server (http://localhost:8000), NOT file://.
import { auth, db, fbRegister, fbLogin, fbLogout, fbOnUser, fbUserProfile, fbSubmitGrievance, fbTrack, fbUpdateStatus, fbAddRemark, STATUSES } from "./firebase-app.js";
import { collection, getDocs, doc, setDoc, deleteDoc, query, where } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const CATEGORIES=["Academic Issues","Infrastructure and Facilities","Hostel and Accommodation","Transport","Examination and Results","Faculty and Staff Concerns","Harassment and Discrimination","Administrative Issues","Fees and Scholarships","Other"];
const DEPARTMENTS=["Academic Office","Facilities & Maintenance","Hostel Administration","Transport Office","Examination Cell","Human Resources","Administration","Accounts & Scholarships","Student Welfare"];
let cache=[]; let currentUser=null; let profile=null; let step=1;
const $=id=>document.getElementById(id);
const esc=s=>String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function toast(m){const t=$("toast");t.textContent=m;t.classList.remove("hidden");setTimeout(()=>t.classList.add("hidden"),2800);}
async function loadCache(){ try{ const snap=await getDocs(collection(db,"grievances")); cache=snap.docs.map(d=>({firestoreId:d.id,...d.data()})); }catch(e){ console.warn("Firestore load failed – enable Firestore + rules. ",e); cache=[]; } renderHero(); if(currentUser) renderDashboard(); }
function show(view){document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));$("view-"+view).classList.remove("hidden");window.scrollTo(0,0);if(view==="home")renderHero();if(view==="dashboard")renderDashboard();}
document.addEventListener("click",e=>{const n=e.target.closest("[data-nav]");if(n){e.preventDefault();const v=n.dataset.nav;if(v==="dashboard"&&!currentUser){show("login");toast("Log in first");return;}show(v);}const d=e.target.closest("[data-demo]");if(d){demoLogin(d.dataset.demo);}});
$("themeToggle").onclick=()=>document.body.classList.toggle("dark");

// Auth (Firebase)
let authMode="login";
$("tabLogin").onclick=()=>setAuth("login");$("tabRegister").onclick=()=>setAuth("register");
function setAuth(m){authMode=m;$("tabLogin").classList.toggle("active",m==="login");$("tabRegister").classList.toggle("active",m==="register");$("nameField").classList.toggle("hidden",m==="login");$("roleField").classList.toggle("hidden",m==="login");$("authTitle").textContent=m==="login"?"Log in to ResolveX":"Register on ResolveX";$("authSubmit").textContent=m==="login"?"Log in":"Register";}
$("pwToggle").onclick=()=>{const p=$("authPassword");p.type=p.type==="password"?"text":"password";};
$("forgotLink").onclick=async e=>{e.preventDefault();const em=$("authEmail").value.trim();if(!em){toast("Enter your email first, then click Forgot password");return;}const {fbResetPassword}=await import("./firebase-app.js");fbResetPassword(em).then(()=>toast("Password reset email sent (check inbox/spam)")).catch(err=>toast(err.message));};
$("authForm").onsubmit=async e=>{e.preventDefault();$("authError").textContent="";const email=$("authEmail").value.trim(),pw=$("authPassword").value;
 try{ if(authMode==="register"){ await fbRegister($("authName").value.trim()||"User",email,pw,$("authRole").value); toast("Registered in Firebase ✔"); } else { await fbLogin(email,pw); toast("Logged in ✔"); } show("dashboard"); }
 catch(err){ $("authError").textContent=err.message; }};
async function demoLogin(email){
 const role=email.startsWith("admin")?"Admin":email.startsWith("officer")?"Officer":"Student"; const name="Demo "+role;
 try{ await fbLogin(email,"demo1234"); }
 catch(e){ try{ const cred=await createUserWithEmailAndPassword(auth,email,"demo1234"); await setDoc(doc(db,"users",cred.user.uid),{name,email,role}); toast("Demo "+role+" account created in Firebase ✔"); }catch(e2){ toast(e2.message); return; } }
 // Ensure demo role profile (demo only – in production an Admin sets roles in Firestore)
 try{ const p=await fbUserProfile(auth.currentUser.uid); if(p&&p.role!==role){ await setDoc(doc(db,"users",auth.currentUser.uid),{name,email,role}); } }catch(e){}
 show("dashboard");
}
fbOnUser(async u=>{ currentUser=u; if(u){ profile=await fbUserProfile(u.uid).catch(()=>null); const role=profile?profile.role:"Student"; const name=profile?profile.name:u.email;
 $("userChip").textContent=name+" · "+role;$("userChip").classList.remove("hidden");$("logoutBtn").classList.remove("hidden");$("loginBtn").classList.add("hidden");$("navDashboard").classList.remove("hidden");$("bellBtn").classList.remove("hidden"); currentUser.role=role; currentUser.displayName=name; renderBell(); }
 loadCache(); });
$("logoutBtn").onclick=()=>fbLogout().then(()=>location.reload());
async function renderBell(){ if(!currentUser)return; try{ const snap=await getDocs(query(collection(db,"notifications"),where("userId","==",currentUser.uid))); $("bellCount").textContent=snap.size; $("bellCount").classList.toggle("hidden",!snap.size);}catch(e){} }
$("bellBtn").onclick=async()=>{ try{ const snap=await getDocs(query(collection(db,"notifications"),where("userId","==",currentUser.uid))); const list=snap.docs.map(d=>d.data()); $("notifList").innerHTML=list.length?list.map(n=>`<div class="row"><span>${esc(n.message)}</span></div>`).join(""):"<p>No notifications yet.</p>"; }catch(e){ $("notifList").innerHTML="<p>"+esc(e.message)+"</p>"; } $("notifPanel").classList.remove("hidden"); };
$("closeNotif").onclick=()=>$("notifPanel").classList.add("hidden");

// Home / stats
$("categoryChips").innerHTML=CATEGORIES.map(c=>`<button class="chip" data-cat="${esc(c)}">${c}</button>`).join("");
document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{show("submit");$("fCategory").value=b.dataset.cat;});
const isResolved=c=>["Resolved","Closed"].includes(c.status);
const isOverdue=c=>!isResolved(c)&&c.expectedResolutionDate&&c.expectedResolutionDate<new Date().toISOString().slice(0,10);
function renderHero(){ const s={total:cache.length,resolved:cache.filter(isResolved).length,active:cache.filter(c=>!isResolved(c)).length};
 $("heroStats").innerHTML=[["Complaints Resolved",s.resolved],["Active Cases",s.active],["Total Complaints",s.total],["Data Source","Firebase (live)"]].map(x=>`<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join(""); }

// Submit
$("fCategory").innerHTML=CATEGORIES.map(c=>`<option>${c}</option>`).join("");
$("fDepartment").innerHTML=DEPARTMENTS.map(d=>`<option>${d}</option>`).join("");
$("statusFilter").innerHTML='<option value="">All statuses</option>'+STATUSES.map(s=>`<option>${s}</option>`).join("");
function suggest(){const t=($("fTitle").value+" "+$("fDesc").value).toLowerCase();let cat="Other",dept="Administration",pri="Medium";
 if(/hostel|room|mess/.test(t)){cat="Hostel and Accommodation";dept="Hostel Administration";} else if(/exam|result|marks/.test(t)){cat="Examination and Results";dept="Examination Cell";}
 else if(/bus|transport/.test(t)){cat="Transport";dept="Transport Office";} else if(/fee|scholarship/.test(t)){cat="Fees and Scholarships";dept="Accounts & Scholarships";}
 else if(/harass|discrimin|ragging/.test(t)){cat="Harassment and Discrimination";dept="Student Welfare";pri="Critical";}
 else if(/water|electric|wifi|repair|broken|lab|classroom/.test(t)){cat="Infrastructure and Facilities";dept="Facilities & Maintenance";}
 else if(/teacher|faculty|lecture|course/.test(t)){cat="Academic Issues";dept="Academic Office";}
 if(/urgent|emergency|danger|no water|no power/.test(t))pri="High"; return{cat,dept,pri};}
$("fDesc").addEventListener("input",()=>{const s=suggest();$("aiHint").textContent="Smart suggestion: "+s.cat+" · "+s.dept+" · "+s.pri; checkDup();});
$("fTitle").addEventListener("input",checkDup);
function checkDup(){const w=$("fTitle").value.toLowerCase().split(/\W+/).filter(x=>x.length>3);const dup=cache.find(c=>w.some(x=>c.title.toLowerCase().includes(x)));$("dupWarning").textContent=dup?("Possible duplicate: "+dup.trackingId+" – you can still submit."):"";}
$("fFile").onchange=()=>{$("filePreview").textContent=$("fFile").files[0]?("Selected: "+$("fFile").files[0].name+" – will upload to Firebase Storage"):"";};
function gotoStep(n){step=n;document.querySelectorAll(".form-step").forEach(s=>s.classList.toggle("hidden",+s.dataset.step!==n));document.querySelectorAll(".step-dot").forEach(s=>s.classList.toggle("active",+s.dataset.stepdot===n));$("submitFinal").classList.toggle("hidden",n!==3);$("nextStep").classList.toggle("hidden",n===3);}
$("nextStep").onclick=()=>{if(step===1){if($("fTitle").value.trim().length<5||$("fDesc").value.trim().length<20){$("formError").textContent="Title 5+ and description 20+ characters required.";return;}const s=suggest();$("fCategory").value=s.cat;$("fDepartment").value=s.dept;$("fPriority").value=s.pri;}
 if(step===2){$("reviewBox").innerHTML=`<h3>Review</h3><p><b>${esc($("fTitle").value)}</b></p><p>${esc($("fDesc").value)}</p><p>${esc($("fCategory").value)} · ${esc($("fDepartment").value)} · ${esc($("fPriority").value)} · Anonymous: ${$("fAnonymous").checked?"Yes":"No"}</p>`;}
 $("formError").textContent="";gotoStep(Math.min(3,step+1));};
$("prevStep").onclick=()=>gotoStep(Math.max(1,step-1));
$("saveDraft").onclick=()=>{localStorage.setItem("resolvex_draft",JSON.stringify({title:$("fTitle").value,desc:$("fDesc").value}));toast("Draft saved on this device");};
$("complaintForm").onsubmit=async e=>{e.preventDefault();if(!currentUser){toast("Please login/register first – Firebase needs a user to submit");show("login");return;}if(!$("fConfirm").checked){$("formError").textContent="Please confirm before submitting.";return;}
 try{ const r=await fbSubmitGrievance({title:$("fTitle").value.trim(),description:$("fDesc").value.trim(),category:$("fCategory").value,department:$("fDepartment").value,priority:$("fPriority").value,location:$("fLocation").value,incidentDate:$("fDate").value,isAnonymous:$("fAnonymous").checked},$("fFile").files[0]||null);
  $("submitSuccess").classList.remove("hidden");$("submitSuccess").innerHTML=`<h3>Complaint submitted to Firebase ✔</h3><p>Reference ID: <b>${r.trackingId}</b></p>${r.attachmentWarning?`<p class="error">⚠ ${r.attachmentWarning}</p>`:""}<button class="btn primary" id="goTrack">Track it now</button>`;
  $("goTrack").onclick=()=>{show("track");$("trackId").value=r.trackingId;$("trackForm").requestSubmit();}; await loadCache(); e.target.reset(); gotoStep(1); }
 catch(err){ $("formError").textContent=err.message; }};

// Track + detail
$("trackForm").onsubmit=async e=>{e.preventDefault();try{const c=await fbTrack($("trackId").value);if(!c){$("trackError").textContent="No complaint found with that ID.";$("trackResult").innerHTML="";return;}$("trackError").textContent="";$("trackResult").innerHTML=detailHTML(c);wireDetail(c);}catch(err){$("trackError").textContent=err.message;}};
function progressHTML(c){const main=["Submitted","Acknowledged","Under Review","Assigned","In Progress","Resolved","Closed"];const idx=main.indexOf(c.status);return`<div class="progress">${main.map((s,i)=>`<span class="${c.status===s?"current":(idx>=i?"done":"")}">${s}</span>`).join("")}</div><p>Status: <b>${esc(c.status)}</b> · Priority: <b>${esc(c.priority||"Medium")}</b></p>`;}
function detailHTML(c){return`<h3>${esc(c.trackingId)} – ${esc(c.title)}</h3>${progressHTML(c)}
 <p>Category: ${esc(c.category)} · Department: ${esc(c.department)} · Officer: ${esc(c.officer||"Not assigned yet")}</p>
 <p>Expected resolution: ${esc(c.expectedResolutionDate||"")} ${isOverdue(c)?'<span class="pill high">OVERDUE</span>':""}</p><p>${esc(c.description)}</p>
 <h4>Activity timeline</h4><div class="timeline">${(c.timeline||[]).map(t=>`<div><b>${esc(t.status)}</b> – ${esc(t.note)}<br><small>${esc(t.at)}</small></div>`).join("")}</div>
 <h4>Remarks</h4>${(c.remarks||[]).length?c.remarks.map(r=>`<p><b>${esc(r.by)}:</b> ${esc(r.text)} <small>${esc(r.at)}</small></p>`).join(""):"<p>No remarks yet.</p>"}
 <div class="track-row"><input id="remarkText" placeholder="Add a remark"><button class="btn outline" id="addRemark">Add</button></div>
 ${(currentUser&&["Officer","Admin"].includes(currentUser.role))?`<h4>Officer/Admin – move progress</h4><div class="track-row"><select id="newStatus">${STATUSES.map(s=>`<option ${s===c.status?"selected":""}>${s}</option>`).join("")}</select><input id="newOfficer" placeholder="Officer name" value="${esc(c.officer||"")}"></div><div class="track-row" style="margin-top:8px"><input id="statusNote" placeholder="Note / resolution details"><button class="btn primary" id="updateStatus">Update Status</button></div>`:""}
 ${c.status==="Resolved"?`<h4>Feedback</h4><div class="track-row"><select id="fbRating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select><input id="fbText" placeholder="Feedback"><button class="btn primary" id="fbBtn">Submit & Close</button><button class="btn outline" id="reopenBtn">Reopen</button></div>`:""}`;}
function wireDetail(c){const fid=c.firestoreId;const r=$("addRemark");if(r)r.onclick=async()=>{const v=$("remarkText").value.trim();if(!v)return;await fbAddRemark(fid,v);toast("Remark added");await loadCache();const f=await fbTrack(c.trackingId);if(f){const el=$("trackResult").innerHTML?$("trackResult"):$("detailBody");el.innerHTML=detailHTML(f);wireDetail(f);}};
 const u=$("updateStatus");if(u)u.onclick=async()=>{await fbUpdateStatus(fid,$("newStatus").value,$("statusNote").value,$("newOfficer").value);toast("Status updated in Firebase ✔");await loadCache();};
 const fb=$("fbBtn");if(fb)fb.onclick=async()=>{await fbUpdateStatus(fid,"Closed","Feedback: "+$("fbRating").value+"★ – "+$("fbText").value);toast("Closed with feedback");await loadCache();};
 const ro=$("reopenBtn");if(ro)ro.onclick=async()=>{await fbUpdateStatus(fid,"Reopened","Reopened by reporter");toast("Reopened");await loadCache();};}
window.openDetail=async id=>{const c=cache.find(x=>x.trackingId===id);if(!c)return;$("detailBody").innerHTML=detailHTML(c);wireDetail(c);$("detailModal").classList.remove("hidden");};
$("closeDetail").onclick=()=>$("detailModal").classList.add("hidden");

// Dashboard
function visible(){if(!currentUser)return[];if(["Admin","Officer"].includes(currentUser.role))return cache;return cache.filter(c=>c.userId===currentUser.uid);}
function renderDashboard(){if(!currentUser)return;const list=visible();
 $("dashTitle").textContent=(currentUser.role||"Student")+" Dashboard – "+(currentUser.displayName||currentUser.email);
 $("dashStats").innerHTML=[["Total",list.length],["Under Review",list.filter(c=>["Under Review","Acknowledged","Assigned"].includes(c.status)).length],["In Progress",list.filter(c=>c.status==="In Progress").length],["Resolved",list.filter(isResolved).length],["Overdue",list.filter(isOverdue).length],["Requiring Action",list.filter(c=>c.status==="Awaiting User Response").length]].map(x=>`<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join("");
 $("adminPanels").classList.toggle("hidden",currentUser.role!=="Admin");
 if(currentUser.role==="Admin"){barChart("catChart",countBy(list,"category"));barChart("deptChart",countBy(list,"department"));$("adminTable").innerHTML="<p>Analytics are calculated live from Firestore grievances. Resolution rate: "+(list.length?Math.round(list.filter(isResolved).length/list.length*100):0)+"%</p>";}
 renderList();}
function countBy(list,k){const m={};list.forEach(c=>m[c[k]]=(m[c[k]]||0)+1);return m;}
function barChart(id,m){const max=Math.max(1,...Object.values(m));$(id).innerHTML=Object.keys(m).length?Object.entries(m).map(([k,v])=>`<div>${esc(k)} – ${v}<div class="bar"><i style="width:${v/max*100}%"></i></div></div>`).join(""):"<p>No data yet.</p>";}
$("searchBox").addEventListener("input",renderList);$("statusFilter").addEventListener("change",renderList);
function renderList(){if(!currentUser)return;const q=($("searchBox").value||"").toLowerCase(),f=$("statusFilter").value;const list=visible().filter(c=>(!f||c.status===f)&&(!q||(c.title+c.trackingId+c.category).toLowerCase().includes(q)));
 $("complaintList").innerHTML=list.length?list.map(c=>`<div class="row" onclick="openDetail('${c.trackingId}')"><span><b>${esc(c.trackingId)}</b> – ${esc(c.title)}<br><small>${esc(c.category)}</small></span><span class="pill ${c.status==="Resolved"?"resolved":""}">${esc(c.status)}</span><span class="pill ${["High","Critical"].includes(c.priority)?"high":""}">${esc(c.priority||"")}</span></div>`).join(""):'<p style="padding:16px">No complaints yet. Submit one, or load demo data (login required).</p>';}
$("seedBtn").onclick=async()=>{if(!currentUser){toast("Login first");return;}const demo=[["No water in Hostel Block B","Infrastructure and Facilities","Facilities & Maintenance","High"],["Delay in exam results","Examination and Results","Examination Cell","Medium"],["Bus route 4 is irregular","Transport","Transport Office","Medium"],["Scholarship not credited","Fees and Scholarships","Accounts & Scholarships","High"],["Broken projector in Lab 3","Infrastructure and Facilities","Facilities & Maintenance","Low"],["Mess food quality","Hostel and Accommodation","Hostel Administration","Medium"]];
 for(const d of demo){await fbSubmitGrievance({title:d[0],description:"Demo complaint for presentation: "+d[0]+". Sample data in Firebase.",category:d[1],department:d[2],priority:d[3],isDemo:true});} toast("Demo complaints added to Firebase ✔");await loadCache();};
$("clearDemoBtn").onclick=async()=>{if(!currentUser){toast("Login first");return;}const demos=cache.filter(c=>c.isDemo||(c.description||"").startsWith("Demo complaint"));if(!demos.length){toast("No demo complaints found");return;}try{for(const c of demos){await deleteDoc(doc(db,"grievances",c.firestoreId));}toast(demos.length+" demo complaint(s) removed");}catch(e){toast("Could not remove demo data: "+e.message+" (deploy the updated firestore.rules)");}await loadCache();};

// AI assistant (rule-based)
$("aiFab").onclick=()=>$("aiPanel").classList.toggle("hidden");
$("aiSend").onclick=()=>{const q=$("aiInput").value.toLowerCase();let a="Use Submit to file a complaint, then Track with your reference ID. Officers move the status forward.";
 if(q.includes("hostel"))a="Hostel issues: Hostel Administration, category Hostel and Accommodation.";else if(q.includes("exam")||q.includes("result"))a="Exam issues: Examination Cell.";else if(q.includes("fee")||q.includes("scholarship"))a="Fees: Accounts & Scholarships.";else if(q.includes("track"))a="Go to Track and enter your RVX ID to see the timeline.";
 $("aiChat").innerHTML+=`<p><strong>You:</strong> ${esc($("aiInput").value)}</p><p><strong>Assistant:</strong> ${a}</p>`;$("aiInput").value="";};

gotoStep(1); loadCache();
