// ResolveX – standalone version. Data lives in localStorage.
const CATEGORIES=["Academic Issues","Infrastructure and Facilities","Hostel and Accommodation","Transport","Examination and Results","Faculty and Staff Concerns","Harassment and Discrimination","Administrative Issues","Fees and Scholarships","Other"];
const DEPARTMENTS=["Academic Office","Facilities & Maintenance","Hostel Administration","Transport Office","Examination Cell","Human Resources","Administration","Accounts & Scholarships","Student Welfare"];
const STATUSES=["Submitted","Acknowledged","Under Review","Assigned","In Progress","Awaiting User Response","Resolved","Closed","Reopened","Escalated"];
const KEY="resolvex_v1";
let db=load(); let currentUser=null; let step=1;

function seedUsers(){return[
 {name:"Demo Student",email:"student@resolvex.demo",password:"demo1234",role:"Student"},
 {name:"Demo Officer",email:"officer@resolvex.demo",password:"demo1234",role:"Officer",department:"Facilities & Maintenance"},
 {name:"Demo Admin",email:"admin@resolvex.demo",password:"demo1234",role:"Admin"}];}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.users)return d;}catch(e){} return{users:seedUsers(),complaints:[],notifications:[],counter:0};}
function save(){localStorage.setItem(KEY,JSON.stringify(db));}
function $(id){return document.getElementById(id);}
function toast(m){const t=$("toast");t.textContent=m;t.classList.remove("hidden");setTimeout(()=>t.classList.add("hidden"),2600);}
function notify(email,text){db.notifications.push({id:Date.now()+Math.random(),email,text,at:new Date().toLocaleString(),read:false});}
function esc(s){return String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}

// Navigation
function show(view){document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));$("view-"+view).classList.remove("hidden");window.scrollTo(0,0);if(view==="home")renderHero();if(view==="dashboard")renderDashboard();}
document.addEventListener("click",e=>{const n=e.target.closest("[data-nav]");if(n){e.preventDefault();const v=n.dataset.nav;if(v==="dashboard"&&!currentUser){show("login");toast("Log in first");return;}show(v);}const d=e.target.closest("[data-demo]");if(d){loginDemo(d.dataset.demo);}});

// Theme
$("themeToggle").onclick=()=>{document.body.classList.toggle("dark");};

// Auth
let authMode="login";
$("tabLogin").onclick=()=>setAuth("login");$("tabRegister").onclick=()=>setAuth("register");
function setAuth(m){authMode=m;$("tabLogin").classList.toggle("active",m==="login");$("tabRegister").classList.toggle("active",m==="register");$("nameField").classList.toggle("hidden",m==="login");$("roleField").classList.toggle("hidden",m==="login");$("authTitle").textContent=m==="login"?"Log in to ResolveX":"Register on ResolveX";$("authSubmit").textContent=m==="login"?"Log in":"Register";}
$("pwToggle").onclick=()=>{const p=$("authPassword");p.type=p.type==="password"?"text":"password";};
$("forgotLink").onclick=e=>{e.preventDefault();toast("In this standalone demo, use a demo account or re-register. Email reset is not connected.");};
$("authForm").onsubmit=e=>{e.preventDefault();const email=$("authEmail").value.trim().toLowerCase(),pw=$("authPassword").value;
 if(authMode==="register"){if(db.users.find(u=>u.email===email)){$("authError").textContent="Account already exists. Log in instead.";return;}
  const u={name:$("authName").value.trim()||"User",email,password:pw,role:$("authRole").value};if(u.name.length<2){$("authError").textContent="Enter your full name.";return;}
  db.users.push(u);save();setUser(u);toast("Registered & logged in. (Email verification is shown in-app in this demo.)");show("dashboard");}
 else{const u=db.users.find(u=>u.email===email&&u.password===pw);if(!u){$("authError").textContent="Invalid email or password.";return;}setUser(u);toast("Welcome, "+u.name);show("dashboard");}};
function loginDemo(email){const u=db.users.find(x=>x.email===email)||seedUsers().find(x=>x.email===email);if(!db.users.find(x=>x.email===email)){db.users.push(u);save();}setUser(u);toast("Logged in as "+u.role+" demo");show("dashboard");}
function setUser(u){currentUser=u;$("userChip").textContent=u.name+" · "+u.role;$("userChip").classList.remove("hidden");$("logoutBtn").classList.remove("hidden");$("loginBtn").classList.add("hidden");$("navDashboard").classList.remove("hidden");$("bellBtn").classList.remove("hidden");renderBell();}
$("logoutBtn").onclick=()=>{currentUser=null;location.reload();};
function renderBell(){if(!currentUser)return;const n=db.notifications.filter(x=>x.email===currentUser.email&&!x.read);$("bellCount").textContent=n.length;$("bellCount").classList.toggle("hidden",!n.length);}
$("bellBtn").onclick=()=>{const list=db.notifications.filter(x=>currentUser&&(x.email===currentUser.email));$("notifList").innerHTML=list.length?list.slice().reverse().map(n=>`<div class="row"><span>${esc(n.text)}</span><small>${esc(n.at)}</small></div>`).join(""):"<p>No notifications yet.</p>";list.forEach(n=>n.read=true);save();renderBell();$("notifPanel").classList.remove("hidden");};
$("closeNotif").onclick=()=>$("notifPanel").classList.add("hidden");

// Home
$("categoryChips").innerHTML=CATEGORIES.map(c=>`<button class="chip" onclick="quickCategory('${c}')">${c}</button>`).join("");
window.quickCategory=c=>{show("submit");$("fCategory").value=c;};
function statsFor(list){return{total:list.length,resolved:list.filter(c=>["Resolved","Closed"].includes(c.status)).length,active:list.filter(c=>!["Resolved","Closed"].includes(c.status)).length,overdue:list.filter(c=>isOverdue(c)).length};}
function isOverdue(c){return !["Resolved","Closed"].includes(c.status)&&c.expected&&new Date(c.expected)<new Date(new Date().toDateString());}
function renderHero(){const s=statsFor(db.complaints);$("heroStats").innerHTML=[["Complaints Resolved",s.resolved],["Active Cases",s.active],["Total Complaints",s.total],["Avg. Resolution","— (from resolved cases)"]].map(x=>`<div class="stat"><b>${x[1]}</b><span>${x[0]} (demo records)</span></div>`).join("");}

// Submit form
$("fCategory").innerHTML=CATEGORIES.map(c=>`<option>${c}</option>`).join("");
$("fDepartment").innerHTML=DEPARTMENTS.map(d=>`<option>${d}</option>`).join("");
$("statusFilter").innerHTML='<option value="">All statuses</option>'+STATUSES.map(s=>`<option>${s}</option>`).join("");
const draft=localStorage.getItem("resolvex_draft");if(draft){try{const d=JSON.parse(draft);$("fTitle").value=d.title||"";$("fDesc").value=d.desc||"";}catch(e){}}
function suggest(){const t=($("fTitle").value+" "+$("fDesc").value).toLowerCase();let cat="Other",dept="Administration",pri="Medium";
 if(/hostel|room|mess|accommodation/.test(t)){cat="Hostel and Accommodation";dept="Hostel Administration";}
 else if(/exam|result|marks|grade/.test(t)){cat="Examination and Results";dept="Examination Cell";}
 else if(/bus|transport|vehicle/.test(t)){cat="Transport";dept="Transport Office";}
 else if(/fee|scholarship|payment/.test(t)){cat="Fees and Scholarships";dept="Accounts & Scholarships";}
 else if(/harass|discrimin|ragging|bully/.test(t)){cat="Harassment and Discrimination";dept="Student Welfare";pri="Critical";}
 else if(/water|electric|wifi|internet|repair|broken|facility|classroom|lab/.test(t)){cat="Infrastructure and Facilities";dept="Facilities & Maintenance";}
 else if(/teacher|faculty|class|lecture|course/.test(t)){cat="Academic Issues";dept="Academic Office";}
 if(/urgent|emergency|danger|no water|no power|safety/.test(t))pri="High";
 return{cat,dept,pri};}
$("fDesc").addEventListener("input",()=>{const s=suggest();$("aiHint").textContent="Smart suggestion: Category = "+s.cat+" · Department = "+s.dept+" · Priority = "+s.pri+" (you/officer can change it).";checkDup();});
$("fTitle").addEventListener("input",checkDup);
function similar(){const t=$("fTitle").value.toLowerCase().split(/\W+/).filter(w=>w.length>3);return db.complaints.filter(c=>t.some(w=>c.title.toLowerCase().includes(w)));}
function checkDup(){const s=similar();$("dupWarning").textContent=s.length?("Possible duplicate: a similar complaint already exists ("+s[0].id+"). You can still submit a legitimate complaint."):"";}
$("fFile").onchange=()=>{$("filePreview").textContent=$("fFile").files[0]?("Selected: "+$("fFile").files[0].name+" (file name recorded in this standalone version)"):"";};
function gotoStep(n){step=n;document.querySelectorAll(".form-step").forEach(s=>s.classList.toggle("hidden",+s.dataset.step!==n));document.querySelectorAll(".step-dot").forEach(s=>s.classList.toggle("active",+s.dataset.stepdot===n));$("submitFinal").classList.toggle("hidden",n!==3);$("nextStep").classList.toggle("hidden",n===3);}
$("nextStep").onclick=()=>{if(step===1){if($("fTitle").value.trim().length<5||$("fDesc").value.trim().length<20){$("formError").textContent="Title needs 5+ characters and description 20+ characters.";return;}const s=suggest();$("fCategory").value=s.cat;$("fDepartment").value=s.dept;$("fPriority").value=s.pri;}
 if(step===2){$("reviewBox").innerHTML=`<h3>Review</h3><p><b>${esc($("fTitle").value)}</b></p><p>${esc($("fDesc").value)}</p><p>Category: ${esc($("fCategory").value)} · Department: ${esc($("fDepartment").value)} · Priority: ${esc($("fPriority").value)} · Anonymous: ${$("fAnonymous").checked?"Yes":"No"}</p><p><i>Summary (auto): ${esc($("fDesc").value.slice(0,120))}…</i></p>`;}
 $("formError").textContent="";gotoStep(Math.min(3,step+1));};
$("prevStep").onclick=()=>gotoStep(Math.max(1,step-1));
$("saveDraft").onclick=()=>{localStorage.setItem("resolvex_draft",JSON.stringify({title:$("fTitle").value,desc:$("fDesc").value}));toast("Draft saved on this device");};
$("complaintForm").onsubmit=e=>{e.preventDefault();if(!$("fConfirm").checked){$("formError").textContent="Please confirm before submitting.";return;}
 db.counter++;const id="RVX-"+new Date().getFullYear()+"-"+String(db.counter).padStart(4,"0");
 const c={id,title:$("fTitle").value.trim(),desc:$("fDesc").value.trim(),category:$("fCategory").value,department:$("fDepartment").value,priority:$("fPriority").value,location:$("fLocation").value,date:$("fDate").value,contact:$("fContact").value,anonymous:$("fAnonymous").checked,attachment:$("fFile").files[0]?$("fFile").files[0].name:"",reporter:currentUser?currentUser.email:"guest",reporterName:currentUser?currentUser.name:"Guest",status:"Submitted",officer:"",created:new Date().toLocaleString(),expected:new Date(Date.now()+7*864e5).toISOString().slice(0,10),isDemo:false,timeline:[{status:"Submitted",note:"Complaint submitted",at:new Date().toLocaleString()}],remarks:[],feedback:null};
 db.complaints.unshift(c);if(currentUser)notify(currentUser.email,"Complaint "+id+" submitted successfully.");save();localStorage.removeItem("resolvex_draft");
 $("submitSuccess").classList.remove("hidden");$("submitSuccess").innerHTML=`<h3>Complaint submitted ✔</h3><p>Your reference ID is <b>${id}</b>. Keep it to track your complaint. Expected resolution date: ${c.expected}.</p><button class="btn primary" onclick="trackIdDirect('${id}')">Track it now</button>`;toast("Complaint submitted: "+id);e.target.reset();gotoStep(1);};
window.trackIdDirect=id=>{show("track");$("trackId").value=id;$("trackForm").requestSubmit();};

// Track
$("trackForm").onsubmit=e=>{e.preventDefault();const id=$("trackId").value.trim().toUpperCase();const c=db.complaints.find(x=>x.id.toUpperCase()===id);if(!c){$("trackError").textContent="No complaint found with that ID.";$("trackResult").innerHTML="";return;}$("trackError").textContent="";$("trackResult").innerHTML=complaintDetailHTML(c,false);wireDetail(c);};
function progressHTML(c){const main=["Submitted","Acknowledged","Under Review","Assigned","In Progress","Resolved","Closed"];const idx=main.indexOf(c.status);return`<div class="progress">${main.map((s,i)=>`<span class="${c.status===s?"current":(idx>=i?"done":"")}">${s}</span>`).join("")}</div><p>Status: <b>${esc(c.status)}</b> · Priority: <b>${esc(c.priority)}</b></p>`;}
function complaintDetailHTML(c,full){return`<h3>${esc(c.id)} – ${esc(c.title)}</h3>${progressHTML(c)}
 <p>Category: ${esc(c.category)} · Department: ${esc(c.department)} · Officer: ${esc(c.officer||"Not assigned yet")}</p>
 <p>Submitted: ${esc(c.created)} · Expected resolution: ${esc(c.expected)} ${isOverdue(c)?'<span class="pill high">OVERDUE</span>':""}</p>
 <p>${esc(c.desc)}</p><p><i>Reporter: ${c.anonymous?"Anonymous":esc(c.reporterName)}</i></p>
 <h4>Activity timeline</h4><div class="timeline">${c.timeline.map(t=>`<div><b>${esc(t.status)}</b> – ${esc(t.note)}<br><small>${esc(t.at)}</small></div>`).join("")}</div>
 <h4>Remarks / Messages</h4>${c.remarks.length?c.remarks.map(r=>`<p><b>${esc(r.by)}:</b> ${esc(r.text)} <small>${esc(r.at)}</small></p>`).join(""):"<p>No remarks yet.</p>"}
 <div class="track-row"><input id="remarkText" placeholder="Add a remark / message"><button class="btn outline" id="addRemark">Add</button></div>
 ${full?officerControlsHTML(c):""}
 ${c.status==="Resolved"?feedbackHTML(c):""}`;}
function officerControlsHTML(c){if(!currentUser||!["Officer","Admin"].includes(currentUser.role))return"";
 return`<h4>Officer / Admin actions – move progress</h4><div class="track-row"><select id="newStatus">${STATUSES.map(s=>`<option ${s===c.status?"selected":""}>${s}</option>`).join("")}</select><input id="newOfficer" placeholder="Assigned officer" value="${esc(c.officer)}"></div>
 <div class="track-row" style="margin-top:8px"><input id="statusNote" placeholder="Note / resolution details"><button class="btn primary" id="updateStatus">Update Status</button><button class="btn outline" id="escalateBtn">Escalate</button></div>`;}
function feedbackHTML(c){return c.feedback?`<p><b>Your feedback:</b> ${"★".repeat(c.feedback.rating)} – ${esc(c.feedback.text)}</p>`:`<h4>Feedback</h4><div class="track-row"><select id="fbRating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select><input id="fbText" placeholder="How was the resolution?"><button class="btn primary" id="fbBtn">Submit feedback</button><button class="btn outline" id="reopenBtn">Reopen</button></div>`;}
function wireDetail(c){const r=$("addRemark");if(r)r.onclick=()=>{const v=$("remarkText").value.trim();if(!v)return;c.remarks.push({by:currentUser?currentUser.name+" ("+currentUser.role+")":"Guest",text:v,at:new Date().toLocaleString()});save();toast("Remark added");refreshDetail(c);};
 const u=$("updateStatus");if(u)u.onclick=()=>{const ns=$("newStatus").value;c.status=ns;c.officer=$("newOfficer").value.trim();c.timeline.push({status:ns,note:$("statusNote").value.trim()||("Status changed to "+ns),at:new Date().toLocaleString()});notify(c.reporter,"Complaint "+c.id+" is now "+ns);save();toast("Status updated to "+ns);refreshDetail(c);renderDashboard();};
 const es=$("escalateBtn");if(es)es.onclick=()=>{c.status="Escalated";c.timeline.push({status:"Escalated",note:"Escalated by "+currentUser.name,at:new Date().toLocaleString()});save();toast("Escalated");refreshDetail(c);};
 const fb=$("fbBtn");if(fb)fb.onclick=()=>{c.feedback={rating:+$("fbRating").value,text:$("fbText").value};c.status="Closed";c.timeline.push({status:"Closed",note:"Feedback submitted, complaint closed",at:new Date().toLocaleString()});save();toast("Thank you for your feedback");refreshDetail(c);};
 const ro=$("reopenBtn");if(ro)ro.onclick=()=>{c.status="Reopened";c.timeline.push({status:"Reopened",note:"Reopened by reporter – issue not resolved",at:new Date().toLocaleString()});save();toast("Complaint reopened");refreshDetail(c);};}
function refreshDetail(c){const inTrack=$("trackResult");if(inTrack&&inTrack.innerHTML) {inTrack.innerHTML=complaintDetailHTML(c,false);wireDetail(c);} const dbEl=$("detailBody");if(dbEl&&!$("detailModal").classList.contains("hidden")){dbEl.innerHTML=complaintDetailHTML(c,true);wireDetail(c);}}

// Dashboard
function visibleComplaints(){if(!currentUser)return[];if(currentUser.role==="Admin")return db.complaints;if(currentUser.role==="Officer")return db.complaints.filter(c=>!c.department||true);return db.complaints.filter(c=>c.reporter===currentUser.email);}
function renderDashboard(){if(!currentUser)return;const list=visibleComplaints();const s=statsFor(list);
 $("dashTitle").textContent=(currentUser.role==="Admin"?"Administrator":currentUser.role==="Officer"?"Grievance Officer":"Student")+" Dashboard – "+currentUser.name;
 $("dashStats").innerHTML=[["Total",s.total],["Under Review",list.filter(c=>["Under Review","Acknowledged","Assigned"].includes(c.status)).length],["In Progress",list.filter(c=>c.status==="In Progress").length],["Resolved",s.resolved],["Overdue",s.overdue],["Requiring Action",list.filter(c=>c.status==="Awaiting User Response").length]].map(x=>`<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join("");
 $("adminPanels").classList.toggle("hidden",currentUser.role!=="Admin");
 if(currentUser.role==="Admin"){barChart("catChart",countBy(list,"category"));barChart("deptChart",countBy(list,"department"));
  $("adminTable").innerHTML="<p><b>Users:</b> "+db.users.map(u=>esc(u.name)+" ("+esc(u.role)+")").join(" · ")+"</p><p><b>Satisfaction:</b> "+avgFeedback()+"</p><p>Resolution rate: "+(s.total?Math.round(s.resolved/s.total*100):0)+"% · Escalation rule (demo): flag cases past expected date as overdue.</p>";}
 renderList();}
function avgFeedback(){const f=db.complaints.filter(c=>c.feedback);return f.length?(f.reduce((a,c)=>a+c.feedback.rating,0)/f.length).toFixed(1)+" / 5 from "+f.length+" ratings":"No feedback yet";}
function countBy(list,k){const m={};list.forEach(c=>m[c[k]]=(m[c[k]]||0)+1);return m;}
function barChart(id,m){const max=Math.max(1,...Object.values(m));$(id).innerHTML=Object.keys(m).length?Object.entries(m).map(([k,v])=>`<div>${esc(k)} – ${v}<div class="bar"><i style="width:${v/max*100}%"></i></div></div>`).join(""):"<p>No data yet.</p>";}
$("searchBox")&&$("searchBox").addEventListener("input",renderList);$("statusFilter").addEventListener("change",renderList);
function renderList(){if(!currentUser)return;const q=($("searchBox").value||"").toLowerCase(),f=$("statusFilter").value;let list=visibleComplaints().filter(c=>(!f||c.status===f)&&(!q||(c.title+c.id+c.category).toLowerCase().includes(q)));
 $("complaintList").innerHTML=list.length?list.map(c=>`<div class="row" onclick="openDetail('${c.id}')"><span><b>${esc(c.id)}</b> – ${esc(c.title)}<br><small>${esc(c.category)} · ${esc(c.created)}</small></span><span class="pill ${c.status==="Resolved"?"resolved":""}">${esc(c.status)}</span><span class="pill ${c.priority==="High"||c.priority==="Critical"?"high":""}">${esc(c.priority)}</span></div>`).join(""):'<p style="padding:16px">No complaints here yet. Submit one, or load demo data above.</p>';}
window.openDetail=id=>{const c=db.complaints.find(x=>x.id===id);$("detailBody").innerHTML=complaintDetailHTML(c,true);wireDetail(c);$("detailModal").classList.remove("hidden");};
$("closeDetail").onclick=()=>$("detailModal").classList.add("hidden");

// Demo data
$("seedBtn").onclick=()=>{if(db.complaints.some(c=>c.isDemo)){toast("Demo data already loaded");return;}
 const demo=[["No water in Hostel Block B","Infrastructure and Facilities","Facilities & Maintenance","High","In Progress"],["Delay in exam results","Examination and Results","Examination Cell","Medium","Under Review"],["Bus route 4 is irregular","Transport","Transport Office","Medium","Assigned"],["Scholarship amount not credited","Fees and Scholarships","Accounts & Scholarships","High","Acknowledged"],["Broken projector in Lab 3","Infrastructure and Facilities","Facilities & Maintenance","Low","Submitted"],["Ragging complaint – confidential","Harassment and Discrimination","Student Welfare","Critical","Escalated"],["Library timing issue","Administrative Issues","Administration","Low","Resolved"],["Mess food quality","Hostel and Accommodation","Hostel Administration","Medium","In Progress"]];
 demo.forEach((d,i)=>{db.counter++;const id="RVX-"+new Date().getFullYear()+"-"+String(db.counter).padStart(4,"0");db.complaints.push({id,title:d[0],desc:"Demo complaint for classroom presentation: "+d[0]+". Please treat this as sample data.",category:d[1],department:d[2],priority:d[3],location:"Campus",date:"",contact:"In-app",anonymous:d[1].includes("Harassment"),attachment:"",reporter:"student@resolvex.demo",reporterName:"Demo Student",status:d[4],officer:"Demo Officer",created:new Date().toLocaleString(),expected:new Date(Date.now()+5*864e5).toISOString().slice(0,10),isDemo:true,timeline:[{status:"Submitted",note:"Demo complaint submitted",at:new Date().toLocaleString()},{status:d[4],note:"Demo status",at:new Date().toLocaleString()}],remarks:[],feedback:null});});
 save();toast("Demo data loaded (labelled demo)");renderDashboard();renderHero();};
$("clearDemoBtn").onclick=()=>{db.complaints=db.complaints.filter(c=>!c.isDemo);save();toast("Demo data removed");renderDashboard();};

// AI Assistant (rule-based fallback, no external API)
$("aiFab").onclick=()=>$("aiPanel").classList.toggle("hidden");
$("aiSend").onclick=()=>{const q=$("aiInput").value.toLowerCase();let a="Use Submit to file a complaint, then Track with your reference ID. Officers move the status forward.";
 if(q.includes("hostel"))a="Hostel issues go to Hostel Administration, category: Hostel and Accommodation.";
 else if(q.includes("exam")||q.includes("result"))a="Exam/result issues go to the Examination Cell, category: Examination and Results.";
 else if(q.includes("fee")||q.includes("scholarship"))a="Fees/scholarship issues go to Accounts & Scholarships.";
 else if(q.includes("track"))a="Go to Track, enter your ID like RVX-2026-0001, and you will see the full timeline.";
 else if(q.includes("anonymous")||q.includes("harass"))a="You can submit anonymously / a sensitive complaint. Your name is hidden from officers, but admin technical records may still identify you — ResolveX does not promise absolute anonymity.";
 $("aiChat").innerHTML+=`<p><strong>You:</strong> ${esc($("aiInput").value)}</p><p><strong>Assistant:</strong> ${a}</p>`;$("aiInput").value="";};

renderHero();gotoStep(1);
