/* =====================================================================
   student.js — Portal សិស្ស + ផ្ទាំង admin គ្រប់គ្រងសិស្ស
   ត្រូវផ្ទុកមុន script.js (ប្រើអថេរពី script.js តែពេលហៅប៉ុណ្ណោះ)
   ចំណាំសុវត្ថិភាព: សិស្សទទួលទិន្នន័យតាម RPC my_portal() តែមួយ (student-portal.sql)
   ការបិទ/បើកដោយ admin ត្រូវបានអនុវត្តនៅ Server មិនមែនត្រឹមតែលាក់ក្នុង UI ទេ។
   ===================================================================== */
var SP_KEYS=[['scores','ពិន្ទុផ្ទាល់ខ្លួន'],['rank','ចំណាត់ថ្នាក់ក្នុងថ្នាក់'],['attendance','អវត្តមានផ្ទាល់ខ្លួន'],['announce','សេចក្តីជូនដំណឹង'],['timetable','កាលវិភាគ'],['docs','ឯកសារសម្រាប់សិស្ស'],['poster','បោះពុម្ពប័ណ្ណពិន្ទុ (Poster)']];
var SP_EXT={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation'};
var STU_PREV=false,STU=null,STU_TAB='home';
const _q=s=>document.querySelector(s);
const _e=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const _dt=d=>{if(!d)return '';const x=new Date(d);return isNaN(x)?'':String(x.getDate()).padStart(2,'0')+'/'+String(x.getMonth()+1).padStart(2,'0')+'/'+x.getFullYear()};
const _sz=n=>!n?'':n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const _MN=['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];
const _GR=p=>p==null?'-':(p>=90?'A':p>=80?'B':p>=70?'C':p>=60?'D':p>=50?'E':'F');
const _GCL={A:'#E5383B',B:'#E0309A',C:'#1F9D6B',D:'#2F6FD6',E:'#7C3AED',F:'#F97316'};
const _GL=g=>`<b class="gl" style="--gc:${_GCL[g]||'#333'}">${g}</b>`;
const _GB=g=>g=='-'?'-':`<span class="g g${g}">${g}</span>`;

// ---------- ចូលជាសិស្ស ----------
async function stuEnter(user){
  try{
    const {data,error}=await _supabase.rpc('my_portal');
    if(error||!data||!data.ok)return false;
    STU=data;document.body.dataset.role='student';
    _q('.app').hidden=true;_q('#noPerm').hidden=true;_q('#login').hidden=true;_q('#pwScreen').hidden=true;
    _q('#stuApp').hidden=false;stuDraw();return true
  }catch(e){console.warn('stuEnter',e);return false}}
async function stuReload(){
  const {data}=await _supabase.rpc('my_portal');if(data&&data.ok){STU=data;stuDraw()}}

function stuTabs(){
  const c=STU.cfg||{},t=[['home','ទំព័រដើម']];
  if(c.scores){t.push(['scores','ពិន្ទុ']);if(c.poster!==false)t.push(['poster','ប័ណ្ណ Poster'])}
  if(c.attendance)t.push(['att','អវត្តមាន']);
  if(c.announce)t.push(['ann','ជូនដំណឹង']);
  if(c.timetable)t.push(['tt','កាលវិភាគ']);
  if(c.docs)t.push(['docs','ឯកសារ']);
  return t}
function stuDraw(){
  const s=STU.student,tabs=stuTabs();
  if(!tabs.some(t=>t[0]==STU_TAB))STU_TAB='home';
  const ob=_q('#stuOut');if(STU_PREV){ob.textContent='← ត្រឡប់ទៅ Admin';ob.onclick=stuPreviewClose}else{ob.textContent='ចាកចេញ';ob.onclick=logout}
  _q('#stuName').textContent=(STU_PREV?'👁 មើលជា៖ ':'')+s.name;_q('#stuCls').textContent='ថ្នាក់ '+s.cls;
  _q('#stuNav').innerHTML=tabs.map(([k,n])=>`<button class="${k==STU_TAB?'on':''}" onclick="stuGo('${k}')">${n}</button>`).join('');
  const B=_q('#stuBody');
  B.innerHTML=({home:stuHome,scores:stuScores,att:stuAtt,ann:stuAnn,poster:stuPoster,tt:()=>stuFiles('timetable'),docs:()=>stuFiles('doc')})[STU_TAB]();
  if(STU_TAB=='scores'){const m=_q('#stuMon');if(m)m.onchange=()=>{_q('#stuScBox').innerHTML=stuScoreTable(m.value)}}}
function stuGo(k){STU_TAB=k;stuDraw()}

// ---------- ទំព័រដើម ----------
function stuHome(){
  const s=STU.student,c=STU.cfg||{},ms=stuMonths(),last=ms[ms.length-1];
  let h=`<div class="stu-hello"><h2>សួស្តី ${_e(s.name)} 👋</h2><p>ថ្នាក់ ${_e(s.cls)} · សូមស្វាគមន៍មកកាន់ប្រព័ន្ធព័ត៌មានសិស្ស</p></div><div class="stu-cards">`;
  if(c.scores&&last){const r=stuCalc(last);h+=`<div class="stu-card"><small>ពិន្ទុខែ${_MN[+last-1]}</small><b>${r?Math.round(r.pct*10)/10+'%':'-'}</b><span>${r?_GB(_GR(r.pct)):''}</span></div>`}
  if(c.rank&&last&&STU.ranks&&STU.ranks[last]){const k=STU.ranks[last];h+=`<div class="stu-card"><small>ចំណាត់ថ្នាក់ខែ${_MN[+last-1]}</small><b>${k.rank}<i>/${k.n}</i></b></div>`}
  if(c.attendance){const a=stuAttCount();h+=`<div class="stu-card"><small>អវត្តមាន (សរុប)</small><b>${a.X+a.E}<i> ថ្ងៃ</i></b><span>អត់ច្បាប់ ${a.X} · មានច្បាប់ ${a.E}</span></div>`}
  if(c.announce&&STU.ann&&STU.ann.length)h+=`<div class="stu-card wide"><small>ជូនដំណឹងចុងក្រោយ</small><b class="t">${_e(STU.ann[0].title)}</b></div>`;
  return h+'</div>'}

// ---------- ពិន្ទុ ----------
function stuMonths(){return Object.keys(STU.scores||{}).filter(m=>STU.scores[m]&&Object.keys(STU.scores[m]).length).sort((a,b)=>stuOrd(a)-stuOrd(b))}
const stuAllM=()=>['10','11','12','01','02','03','04','05','06','07','08','09'];
const stuOrd=m=>(+m+3)%12;   // ឆ្នាំសិក្សាចាប់ពីខែ 10
function stuSubjList(){
  const g=String(STU.student.cls).slice(0,2),rows=STU.subjects||[],by={};
  rows.forEach(r=>{(by[r.level]??=[]).push([r.subject,r.max_score])});
  if(typeof OFF!='undefined')Object.keys(OFF).forEach(k=>{if(k.startsWith(g)&&!by[k])by[k]=OFF[k].map(x=>[x[0],x[1]])});
  const have=new Set();Object.values(STU.scores||{}).forEach(o=>Object.keys(o||{}).forEach(k=>have.add(k)));
  let best=null,bn=-1;
  Object.keys(by).forEach(k=>{const n=by[k].filter(x=>have.has(x[0])).length;if(n>bn){bn=n;best=k}});
  return best?by[best]:[]}
function stuCalc(m){
  const o=(STU.scores||{})[m]||{},L=stuSubjList();let t=0,mx=0,n=0;
  L.forEach(([j,x])=>{if(typeof o[j]=='number'){t+=o[j];mx+=x;n++}});
  return n?{t,mx,pct:t/mx*100}:null}
function stuScoreTable(m){
  const o=(STU.scores||{})[m]||{},L=stuSubjList();
  const rows=L.filter(([j])=>typeof o[j]=='number').map(([j,x],i)=>{const p=o[j]/x*100;return`<tr><td>${_e(j)}</td><td class="n">${o[j]}</td><td class="n">${x}</td><td class="n">${Math.round(p*10)/10}%</td><td>${_GB(_GR(p))}</td></tr>`}).join('');
  const r=stuCalc(m),k=STU.ranks&&STU.ranks[m];
  if(!rows)return'<p class="stu-empty">មិនទាន់មានពិន្ទុខែនេះទេ</p>';
  return`<div class="tw"><table class="std-table stu-tb"><thead><tr><th>មុខវិជ្ជា</th><th>ពិន្ទុ</th><th>ពិន្ទុពេញ</th><th>ភាគរយ</th><th>និទ្ទេស</th></tr></thead><tbody>${rows}</tbody>
  <tfoot><tr><td><b>សរុប</b></td><td class="n"><b>${r.t}</b></td><td class="n">${r.mx}</td><td class="n"><b>${Math.round(r.pct*10)/10}%</b></td><td>${_GB(_GR(r.pct))}</td></tr></tfoot></table></div>
  ${k?`<div class="stu-rank">ចំណាត់ថ្នាក់ក្នុងថ្នាក់ៈ <b>${k.rank}</b> / ${k.n} នាក់</div>`:''}`}
function stuScores(){
  const ms=stuMonths();if(!ms.length)return'<p class="stu-empty">មិនទាន់មានពិន្ទុទេ</p>';
  const last=ms[ms.length-1];
  return`<div class="stu-bar"><label>ជ្រើសខែ <select id="stuMon">${stuAllM().map(m=>`<option value="${m}" ${m==last?'selected':''}>ខែ${_MN[+m-1]}${ms.includes(m)?'':' (មិនទាន់មាន)'}</option>`).join('')}</select></label></div><div id="stuScBox">${stuScoreTable(last)}</div>`}

// ---------- អវត្តមាន ----------
const _AN={P:'មក',E:'មានច្បាប់',L:'យឺត',X:'អត់ច្បាប់'};
function stuAttCount(){const c={P:0,E:0,L:0,X:0};Object.values(STU.att||{}).forEach(v=>{if(c[v]!=null)c[v]++});return c}
function stuAtt(){
  const A=STU.att||{},ks=Object.keys(A).sort().reverse(),c=stuAttCount();
  const rows=ks.filter(d=>A[d]!='P').map(d=>`<tr><td>${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}</td><td><span class="chip at-${A[d]}">${_AN[A[d]]||A[d]}</span></td></tr>`).join('');
  return`<div class="stu-cards"><div class="stu-card"><small>អត់ច្បាប់</small><b>${c.X}</b></div><div class="stu-card"><small>មានច្បាប់</small><b>${c.E}</b></div><div class="stu-card"><small>យឺត</small><b>${c.L}</b></div><div class="stu-card"><small>មក</small><b>${c.P}</b></div></div>
  ${rows?`<div class="tw"><table class="std-table stu-tb"><thead><tr><th>កាលបរិច្ឆេទ</th><th>ស្ថានភាព</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="stu-empty">មិនមានកំណត់ត្រាអវត្តមានទេ 🎉</p>'}`}

// ---------- ជូនដំណឹង ----------
function stuAnn(){
  const L=STU.ann||[];if(!L.length)return'<p class="stu-empty">មិនមានសេចក្តីជូនដំណឹងទេ</p>';
  return L.map(a=>`<div class="stu-ann ${a.pinned?'pin':''}"><div class="h"><b>${a.pinned?'⭐ ':''}${_e(a.title)}</b><small>${_dt(a.at)}${a.cls?' · ថ្នាក់ '+_e(a.cls):''}</small></div>${a.body?`<p>${_e(a.body).replace(/\n/g,'<br>')}</p>`:''}</div>`).join('')}

// ---------- កាលវិភាគ / ឯកសារ ----------
function stuFiles(kind){
  const L=(STU.files||[]).filter(f=>f.kind==kind);
  if(!L.length)return`<p class="stu-empty">មិនទាន់មាន${kind=='timetable'?'កាលវិភាគ':'ឯកសារ'}ទេ</p>`;
  return L.map(f=>`<div class="stu-file"><div><b>${_e(f.title)}</b><small>${_e(f.file_name||'')}${f.size?' · '+_sz(f.size):''}${f.cls?' · ថ្នាក់ '+_e(f.cls):''} · ${_dt(f.at)}</small></div><div><button class="btn sm" onclick="spOpen('student-files','${_e(f.path)}',0,'${_e((f.file_name||'').replace(/'/g,''))}')">បើក</button><button class="btn ghost sm" onclick="spOpen('student-files','${_e(f.path)}',1,'${_e((f.file_name||'').replace(/'/g,''))}')">ទាញយក</button></div></div>`).join('')}
async function spOpen(bucket,path,dl,name){
  const {data,error}=await _supabase.storage.from(bucket).createSignedUrl(path,120,dl?{download:name||true}:undefined);
  if(error||!data)return alert('បើកឯកសារមិនបាន៖ '+(error?error.message:''));
  const a=document.createElement('a');a.href=data.signedUrl;a.target='_blank';a.rel='noopener noreferrer';document.body.appendChild(a);a.click();a.remove()}

// =====================================================================
//  ផ្នែក admin: ផ្ទាំង "គណនីសិស្ស" (#pSP)
// =====================================================================
var SPD={cfg:{},acc:[],ann:[],files:[]},SP_INIT=false;
async function renderSP(){
  if(!isAdmin())return;
  if(!SP_INIT){SP_INIT=true;
    _q('#spTgl').innerHTML=SP_KEYS.map(([k,n])=>`<label class="sp-sw"><input type="checkbox" data-k="${k}" onchange="spToggle(this)"><span></span>${n}</label>`).join('');
    const co='<option value="">គ្រប់ថ្នាក់ (សិស្សទាំងអស់)</option>'+CLASSES.map(c=>`<option>${c}</option>`).join('');
    _q('#spAnCls').innerHTML=co;_q('#spFlCls').innerHTML=co;
    _q('#spPvCls').innerHTML='<option value="">ជ្រើសថ្នាក់</option>'+CLASSES.map(c=>`<option>${c}</option>`).join('');
    _q('#spLkCls').innerHTML='<option value="">ជ្រើសថ្នាក់</option>'+CLASSES.map(c=>`<option>${c}</option>`).join('')}
  const [a,b,c,d]=await Promise.all([
    _supabase.from('student_settings').select('*'),
    _supabase.rpc('admin_list_student_accounts'),
    _supabase.from('student_announce').select('*').order('created_at',{ascending:false}),
    _supabase.from('student_files').select('*').order('created_at',{ascending:false})]);
  if(a.error){_q('#spMsg').innerHTML='<b>មិនទាន់ដំណើរការ student-portal.sql ក្នុង Supabase ទេ។</b>';return}
  _q('#spMsg').textContent='';
  SPD.cfg={};(a.data||[]).forEach(r=>SPD.cfg[r.key]=r.enabled);
  SPD.acc=b.data||[];SPD.ann=c.data||[];SPD.files=d.data||[];
  document.querySelectorAll('#spTgl input').forEach(i=>i.checked=!!SPD.cfg[i.dataset.k]);
  spDraw()}
async function spToggle(el){
  const k=el.dataset.k,v=el.checked;
  const {error}=await _supabase.from('student_settings').upsert({key:k,enabled:v},{onConflict:'key'});
  if(error){el.checked=!v;return alert('រក្សាទុកមិនបាន៖ '+error.message)}
  SPD.cfg[k]=v;plToast((v?'បើក៖ ':'បិទ៖ ')+SP_KEYS.find(x=>x[0]==k)[1])}
function spStuOpts(){
  const c=_q('#spLkCls').value;
  _q('#spLkStu').innerHTML='<option value="">ជ្រើសសិស្ស</option>'+S.filter(s=>s.cls==c).sort((a,b)=>a.name.localeCompare(b.name,'km')).map(s=>`<option value="${s.id}">${_e(s.name)}</option>`).join('')}
function spDraw(){
  const nm=id=>{const s=S.find(x=>x.id==id);return s?`${_e(s.name)} · ${_e(s.cls)}`:'សិស្ស #'+id};
  _q('#spAcc').innerHTML=SPD.acc.length?SPD.acc.map(a=>`<tr><td>${_e(a.email)}</td><td>${nm(a.student_id)}</td><td>${a.active?'<span class="chip at-P">សកម្ម</span>':'<span class="chip at-X">បិទ</span>'}</td><td class="dc-act"><button class="btn ghost sm" onclick="spAccAct('${a.user_id}',${!a.active})">${a.active?'បិទ':'បើក'}</button><button class="btn ghost sm dc-del" onclick="spAccDel('${a.user_id}')">ដកចេញ</button></td></tr>`).join(''):'<tr><td colspan="4" class="empty">មិនទាន់មានគណនីសិស្សទេ</td></tr>';
  _q('#spAnL').innerHTML=SPD.ann.length?SPD.ann.map(a=>`<tr><td>${a.pinned?'⭐ ':''}<b>${_e(a.title)}</b><small>${_e((a.body||'').slice(0,80))}</small></td><td>${({students:'សិស្ស',teachers:'គ្រូ',all:'សិស្ស+គ្រូ'})[a.audience]||'សិស្ស'}${a.audience!='teachers'?' · '+(a.cls?_e(a.cls):'ទាំងអស់'):''}</td><td>${_dt(a.created_at)}</td><td class="dc-act"><button class="btn sm" onclick="spAnEdit('${a.id}')">កែ</button><button class="btn ghost sm" onclick="spAnPin('${a.id}')">${a.pinned?'ដកសញ្ញា':'គូស'}</button><button class="btn ghost sm dc-del" onclick="spAnDel('${a.id}')">លុប</button></td></tr>`).join(''):'<tr><td colspan="4" class="empty">មិនទាន់មានសេចក្តីជូនដំណឹងទេ</td></tr>';
  _q('#spFlL').innerHTML=SPD.files.length?SPD.files.map(f=>`<tr><td><b>${_e(f.title)}</b><small>${_e(f.file_name||'')} ${_sz(f.size)}</small></td><td>${f.kind=='timetable'?'កាលវិភាគ':'ឯកសារ'}</td><td>${f.cls?_e(f.cls):'ទាំងអស់'}</td><td class="dc-act"><button class="btn sm" onclick="spOpen('student-files','${f.path}',0,'')">បើក</button><button class="btn ghost sm" onclick="spFlEdit('${f.id}')">កែ</button><button class="btn ghost sm dc-del" onclick="spFlDel('${f.id}')">លុប</button></td></tr>`).join(''):'<tr><td colspan="4" class="empty">មិនទាន់មានឯកសារទេ</td></tr>'}
async function spLink(){
  const em=_q('#spLkEm').value.trim(),sid=_q('#spLkStu').value;
  if(!em||!sid)return plToast('សូមបញ្ចូលអ៊ីមែល និងជ្រើសសិស្ស');
  const {error}=await _supabase.rpc('admin_link_student',{p_email:em,p_student:+sid});
  if(error)return alert(error.message);
  _q('#spLkEm').value='';plToast('បានភ្ជាប់គណនី');renderSP()}
async function spAccAct(u,v){const {error}=await _supabase.rpc('admin_set_student_active',{p_user:u,p_active:v});if(error)return alert(error.message);renderSP()}
async function spAccDel(u){if(!confirm('ដកគណនីសិស្សនេះចេញពី Portal? (គណនី Supabase មិនត្រូវបានលុបទេ)'))return;const {error}=await _supabase.rpc('admin_unlink_student',{p_user:u});if(error)return alert(error.message);renderSP()}
var SP_EDIT=null;
function spAnEdit(id){
  const a=SPD.ann.find(x=>x.id==id);if(!a)return;SP_EDIT=id;
  _q('#spAnT').value=a.title;_q('#spAnB').value=a.body||'';_q('#spAnAud').value=a.audience||'students';_q('#spAnCls').value=a.cls||'';_q('#spAnPin').checked=!!a.pinned;
  _q('#spAnSave').textContent='រក្សាទុកការកែ';_q('#spAnCancel').hidden=false;_q('#spAnT').scrollIntoView({behavior:'smooth',block:'center'});_q('#spAnT').focus()}
function spAnCancel(){
  SP_EDIT=null;['spAnT','spAnB'].forEach(k=>_q('#'+k).value='');_q('#spAnPin').checked=false;_q('#spAnAud').value='students';_q('#spAnCls').value='';
  _q('#spAnSave').textContent='ផ្សាយ';_q('#spAnCancel').hidden=true}
async function spAnAdd(){
  const t=_q('#spAnT').value.trim();if(!t)return plToast('សូមបញ្ចូលចំណងជើង');
  const aud=_q('#spAnAud').value,row={title:t,body:_q('#spAnB').value.trim()||null,audience:aud,cls:aud=='teachers'?null:(_q('#spAnCls').value||null),pinned:_q('#spAnPin').checked};
  const {error}=SP_EDIT?await _supabase.from('student_announce').update(row).eq('id',SP_EDIT):await _supabase.from('student_announce').insert([row]);
  if(error)return alert(error.message);
  plToast(SP_EDIT?'បានកែរួច':'បានផ្សាយ');spAnCancel();renderSP()}
async function spAnPin(id){const a=SPD.ann.find(x=>x.id==id);const {error}=await _supabase.from('student_announce').update({pinned:!a.pinned}).eq('id',id);if(error)return alert(error.message);renderSP()}
async function spAnDel(id){if(!confirm('លុបសេចក្តីជូនដំណឹងនេះ?'))return;const {error}=await _supabase.from('student_announce').delete().eq('id',id);if(error)return alert(error.message);renderSP()}
async function spFlAdd(){
  const f=_q('#spFlF').files[0],t=_q('#spFlT').value.trim();
  if(!t)return plToast('សូមបញ្ចូលចំណងជើង');if(!f)return plToast('សូមជ្រើសឯកសារ');
  const ext=(f.name.split('.').pop()||'').toLowerCase();
  if(!SP_EXT[ext])return plToast('ប្រភេទឯកសារមិនអនុញ្ញាតទេ');
  if(f.size>20*1024*1024)return plToast('ឯកសារធំពេក (ត្រឹម 20 MB)');
  const btn=_q('#spFlSave');btn.disabled=true;btn.textContent='កំពុងផ្ទុកឡើង...';
  const path=crypto.randomUUID()+'.'+ext;
  try{
    const up=await _supabase.storage.from('student-files').upload(path,f,{contentType:SP_EXT[ext],upsert:false});
    if(up.error)throw up.error;
    const ins=await _supabase.from('student_files').insert([{kind:_q('#spFlK').value,title:t,cls:_q('#spFlCls').value||null,path,file_name:f.name,mime:SP_EXT[ext],size:f.size}]);
    if(ins.error){await _supabase.storage.from('student-files').remove([path]);throw ins.error}
    _q('#spFlT').value='';_q('#spFlF').value='';plToast('បានផ្ទុកឡើង');renderSP()
  }catch(e){alert('ផ្ទុកឡើងមិនបាន៖ '+(e.message||e))}
  finally{btn.disabled=false;btn.textContent='ផ្ទុកឡើង'}}
async function spFlDel(id){
  const f=SPD.files.find(x=>x.id==id);if(!f||!confirm('លុបឯកសារនេះ?'))return;
  const {error}=await _supabase.from('student_files').delete().eq('id',id);if(error)return alert(error.message);
  await _supabase.storage.from('student-files').remove([f.path]);renderSP()}

// ---------- Poster ពិន្ទុ (សិស្សព្រីនបាន) ----------
var PZ_ST=[['pz1','ក · ខៀវ-ទឹកប៊ិច'],['pz2','ខ · ក្រហម-មាស'],['pz3','គ · បៃតងស្រស់'],['pz4','ឃ · ស្វាយ-ផ្កាឈូក'],['pzm','🏆 ពានតាមមុខវិជ្ជា']];
var PZ={m:null,st:'pz1',off:{}};
function pzObj(m){
  if(m!='Y')return (STU.scores||{})[m]||{};
  const ms=stuMonths(),L=stuSubjList(),o={};
  L.forEach(([j])=>{const v=ms.map(k=>((STU.scores||{})[k]||{})[j]).filter(x=>typeof x=='number');if(v.length)o[j]=Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10});
  return o}
function pzCalc(m){
  if(m!='Y')return stuCalc(m);
  const R=stuMonths().map(stuCalc).filter(Boolean);if(!R.length)return null;
  const o=pzObj('Y');let t=0,mx=0;stuSubjList().forEach(([j,x])=>{if(typeof o[j]=='number'){t+=o[j];mx+=x}});
  return {t:Math.round(t*10)/10,mx,pct:R.reduce((a,b)=>a+b.pct,0)/R.length}}
const pzTitle=m=>m=='Y'?'ប្រចាំឆ្នាំសិក្សា (មធ្យមភាគទាំងឆ្នាំ)':'ប្រចាំខែ'+_MN[+m-1];
function pzMonths(){
  const ms=stuMonths();if(ms.length<1)return'';
  return`<div class="pz-mon"><small>ភាគរយតាមខែ</small><div>${ms.map(k=>{const r=stuCalc(k);const p=r?r.pct:0;return`<span><i style="height:${Math.max(4,p*0.7)}px"></i><b>${Math.round(p)}</b><em>${_MN[+k-1]}</em></span>`}).join('')}</div></div>`}
var _trc=0;
function pzTrophy(t,txt,sub){
  const C={gold:['#FFF3A6','#F5C518','#B8860B'],silver:['#FFFFFF','#CBD3DE','#7C8A9C'],bronze:['#FFD2A3','#D98A4B','#8A4B1B'],plain:['#D6E8FF','#6FA8E8','#2F62B0']}[t],id='tr'+(++_trc);
  return`<svg class="trp" viewBox="0 0 140 150" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C[0]}"/><stop offset=".5" stop-color="${C[1]}"/><stop offset="1" stop-color="${C[2]}"/></linearGradient></defs>
  <path d="M30 24 C8 24 6 58 34 66" fill="none" stroke="url(#${id})" stroke-width="8" stroke-linecap="round"/><path d="M110 24 C132 24 134 58 106 66" fill="none" stroke="url(#${id})" stroke-width="8" stroke-linecap="round"/>
  <path d="M28 14 H112 V52 C112 82 92 96 70 96 C48 96 28 82 28 52 Z" fill="url(#${id})" stroke="${C[2]}" stroke-width="2"/>
  <path d="M38 20 H50 V52 C50 72 56 84 62 90 C46 84 38 70 38 52 Z" fill="#fff" opacity=".35"/>
  <rect x="62" y="96" width="16" height="16" fill="url(#${id})" stroke="${C[2]}" stroke-width="1.5"/>
  <path d="M42 126 Q70 104 98 126 Z" fill="url(#${id})" stroke="${C[2]}" stroke-width="1.5"/><rect x="34" y="126" width="72" height="14" rx="4" fill="url(#${id})" stroke="${C[2]}" stroke-width="2"/>
  <path d="M70 6 l3 7 7 .5-5.5 4.5 2 7-6.5-4-6.5 4 2-7L60 13.5l7-.5z" fill="${C[1]}" stroke="${C[2]}" stroke-width="1"/>
  <text x="70" y="60" text-anchor="middle" font-size="28" font-weight="800" fill="#fff" stroke="${C[2]}" stroke-width=".8" paint-order="stroke">${txt}</text>
  <text x="70" y="79" text-anchor="middle" font-size="11" fill="#fff" stroke="${C[2]}" stroke-width=".5" paint-order="stroke">${sub}</text></svg>`}
function pzSub(j){PZ.off[j]=!PZ.off[j];stuPzDraw()}
function stuPoster(){
  const ms=stuMonths();if(!ms.length)return'<p class="stu-empty">មិនទាន់មានពិន្ទុទេ</p>';
  if(!PZ.m||(PZ.m!='Y'&&!ms.includes(PZ.m)))PZ.m='Y';
  return`<div class="stu-bar pz-bar"><label>ខែ <select onchange="PZ.m=this.value;stuPzDraw()"><option value="Y" ${PZ.m=='Y'?'selected':''}>ប្រចាំឆ្នាំ (ទាំងអស់ក្នុងមួយ Poster)</option>${ms.map(m=>`<option value="${m}" ${m==PZ.m?'selected':''}>ខែ${_MN[+m-1]}</option>`).join('')}</select></label>
  <div class="pz-sty">${PZ_ST.map(([k,n])=>`<button class="${k==PZ.st?'on':''}" onclick="PZ.st='${k}';stuPzDraw()">${n}</button>`).join('')}</div>
  <button class="btn" onclick="stuPzPrint()">🖨 បោះពុម្ព / រក្សាទុកជា PDF</button></div><div class="pz-pick"><b>ជ្រើសមុខវិជ្ជាដែលចង់បាន៖</b>${stuSubjList().filter(([j])=>typeof pzObj(PZ.m)[j]=='number').map(([j])=>`<label><input type="checkbox" ${PZ.off[j]?'':'checked'} onchange="pzSub(this.dataset.j)" data-j="${_e(j)}"> ${_e(j)}</label>`).join('')}</div><div class="pz-prev"><div id="stuPzBox">${stuPzHtml()}</div></div>`}
function stuPzDraw(){_q('#stuBody').innerHTML=stuPoster()}
function stuPzHtml(){
  const m=PZ.m,s=STU.student,o=pzObj(m),L=stuSubjList().filter(([j])=>typeof o[j]=='number'&&!PZ.off[j]),r=pzCalc(m),k=m!='Y'&&STU.ranks&&STU.ranks[m]&&STU.cfg.rank?STU.ranks[m]:null;
  if(!r)return'';
  const g=_GR(r.pct);
  if(PZ.st=='pzm'){
    const MT={A:'gold',B:'silver',C:'bronze'};
    const med=L.map(([j,x])=>{const p=o[j]/x*100,gg=_GR(p),t=MT[gg]||'plain';return`<div class="mdl ${t}">${pzTrophy(t,o[j],'/'+x)}<div class="mdl-n">${_e(j)}</div><div class="mdl-g"><b class="gl" style="--gc:${_GCL[gg]}">${gg}</b><span>${Math.round(p)}%</span></div></div>`}).join('');
    return`<div class="pz pzm"><div class="pz-h"><small>វិទ្យាល័យសាន់នីវូសំរោងធំ</small><h1>ពានលទ្ធផលសិក្សា</h1><p>${pzTitle(m)}</p></div><div class="pz-who"><b>${_e(s.name)}</b><span>ថ្នាក់ទី ${_e(s.cls)}</span></div><div class="mdl-grid">${med||'<p class="stu-empty">សូមជ្រើសមុខវិជ្ជា</p>'}</div>${pzMonths()}<div class="mdl-lg"><span class="gold">🏆 A មាស</span><span class="silver">🏆 B ប្រាក់</span><span class="bronze">🏆 C សំរិទ្ធ</span></div><div class="pz-f">★ សូមបន្តខិតខំប្រឹងប្រែង ★</div></div>`}
  const bars=L.map(([j,x])=>{const p=o[j]/x*100;return`<div class="pz-r"><span>${_e(j)}</span><div class="pz-b"><i style="width:${Math.min(100,p)}%"></i></div><b>${o[j]}<small>/${x}</small></b></div>`}).join('');
  return`<div class="pz ${PZ.st}"><div class="pz-h"><small>វិទ្យាល័យសាន់នីវូសំរោងធំ</small><h1>ប័ណ្ណលទ្ធផលសិក្សា</h1><p>${pzTitle(m)}</p></div>
  <div class="pz-who"><b>${_e(s.name)}</b><span>ថ្នាក់ទី ${_e(s.cls)}</span></div>
  <div class="pz-big"><div class="pz-pct">${Math.round(r.pct*10)/10}<i>%</i></div><div class="pz-gr">និទ្ទេស<b class="gl big" style="--gc:${_GCL[g]}">${g}</b></div>${k?`<div class="pz-rk">ចំណាត់ថ្នាក់<b>${k.rank}</b><small>/ ${k.n}</small></div>`:''}</div>
  <div class="pz-list">${bars}</div>
  ${pzMonths()}<div class="pz-tot">ពិន្ទុសរុប <b>${r.t}</b> / ${r.mx}</div>
  <div class="pz-f">★ សូមបន្តខិតខំប្រឹងប្រែង ★</div></div>`}
function stuPzPrint(){
  let p=_q('#stuPP');if(!p){p=document.createElement('div');p.id='stuPP';document.body.appendChild(p)}
  p.innerHTML=stuPzHtml();document.body.classList.add('stu-pr');
  const done=()=>{document.body.classList.remove('stu-pr');window.removeEventListener('afterprint',done)};
  window.addEventListener('afterprint',done);setTimeout(()=>window.print(),50)}

async function spFlEdit(id){
  const f=SPD.files.find(x=>x.id==id);if(!f)return;
  const t=prompt('កែចំណងជើង',f.title);if(t===null)return;if(!t.trim())return plToast('ចំណងជើងមិនអាចទទេ');
  const c=prompt('ថ្នាក់ (ទុកទទេ = ទាំងអស់) ឧ. 10A',f.cls||'');if(c===null)return;
  if(c.trim()&&!CLASSES.includes(c.trim()))return plToast('ថ្នាក់មិនត្រឹមត្រូវ');
  const {error}=await _supabase.from('student_files').update({title:t.trim(),cls:c.trim()||null}).eq('id',id);
  if(error)return alert(error.message);plToast('បានកែរួច');renderSP()}

// ----- សេចក្តីជូនដំណឹងសម្រាប់គ្រូ (បង្ហាញលើផ្ទាំងគ្រប់គ្រង) -----
async function loadTeacherAnn(){
  const box=_q('#tAnn');if(!box)return;
  try{
    const {data,error}=await _supabase.from('student_announce').select('title,body,pinned,created_at').in('audience',['teachers','all']).order('pinned',{ascending:false}).order('created_at',{ascending:false}).limit(5);
    if(error||!data||!data.length){box.innerHTML='';return}
    box.innerHTML='<div class="card t-ann"><h3>📢 សេចក្តីជូនដំណឹងដល់គ្រូ</h3>'+data.map(a=>`<div class="t-ann-i"><b>${a.pinned?'⭐ ':''}${_e(a.title)}</b><small>${_dt(a.created_at)}</small>${a.body?`<p>${_e(a.body).replace(/\n/g,'<br>')}</p>`:''}</div>`).join('')+'</div>'
  }catch(e){box.innerHTML=''}}

// ----- admin មើលជាសិស្ស -----
function spPvOpts(){
  const c=_q('#spPvCls').value;
  _q('#spPvStu').innerHTML='<option value="">ជ្រើសសិស្ស</option>'+S.filter(s=>s.cls==c).sort((a,b)=>a.name.localeCompare(b.name,'km')).map(s=>`<option value="${s.id}">${_e(s.name)}</option>`).join('')}
async function stuPreview(){
  const id=_q('#spPvStu').value;if(!id)return plToast('សូមជ្រើសសិស្ស');
  const {data,error}=await _supabase.rpc('admin_view_portal',{p_student:+id});
  if(error||!data||!data.ok)return alert('មើលមិនបាន៖ '+(error?error.message:'រកមិនឃើញសិស្ស (ត្រូវដំណើរការ student-portal.sql ថ្មី)'));
  STU=data;STU_PREV=true;STU_TAB='home';PZ.m=null;
  _q('.app').hidden=true;_q('#stuApp').hidden=false;window.scrollTo(0,0);stuDraw()}
function stuPreviewClose(){
  STU_PREV=false;STU=null;_q('#stuApp').hidden=true;_q('.app').hidden=false;document.body.dataset.role='admin'}

// ----- ផ្ទាំង "សិស្ស" សម្រាប់ admin: ស្វែងរកឈ្មោះ រួចមើលជាសិស្ស -----
function spStuPage(){
  const box=_q('#studentDashboard');if(!box)return;
  box.innerHTML=`<div class="card us-form"><h3>មើលទំព័ររបស់សិស្ស</h3><p class="hint">វាយឈ្មោះសិស្ស រួចចុចឈ្មោះដើម្បីមើលទំព័រដែលសិស្សនោះឃើញ (ពិន្ទុ ចំណាត់ថ្នាក់ អវត្តមាន ជូនដំណឹង ...) តាមការបិទ/បើកបច្ចុប្បន្ន។</p>
  <div class="tools"><input id="spFindQ" placeholder="ស្វែងរកឈ្មោះសិស្ស..." oninput="spFind()" style="flex:1;min-width:220px"></div><div id="spFindL" class="sp-find"></div></div>`;
  spFind()}
function spFind(){
  const q=(_q('#spFindQ').value||'').trim().toLowerCase();
  const L=(q?S.filter(s=>s.name.toLowerCase().includes(q)||String(s.cls).toLowerCase()==q):S.slice(0,0)).slice(0,40);
  _q('#spFindL').innerHTML=q?(L.length?L.map(s=>`<button onclick="spFindGo(${s.id})"><b>${_e(s.name)}</b><small>ថ្នាក់ ${_e(s.cls)}</small></button>`).join(''):'<p class="stu-empty">រកមិនឃើញ</p>'):'<p class="hint">វាយឈ្មោះ ឬថ្នាក់ (ឧ. 12A)</p>'}
function spFindGo(id){_q('#spPvStu').innerHTML=`<option value="${id}" selected>${id}</option>`;stuPreview()}
