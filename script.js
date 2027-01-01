// លីងពីអ៊ីមែល (អញ្ជើញ / កំណត់ពាក្យសម្ងាត់) — ត្រូវអានមុន supabase សម្អាត URL
const AUTH_HASH=location.hash||'';
var NEEDPW=(AUTH_HASH.match(/type=(invite|recovery)/)||[])[1]||null,PW_MODE='set';
// ===== 1. SUPABASE CONFIGURATION =====
const SUPABASE_URL = 'https://pqtzhbpdgsqqgejxzpho.supabase.co';
const SUPABASE_KEY = 'sb_publishable_veLllK4Ar1C0RT_wu4S6ng_XHsAfDKD';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ===== 2. CONSTANTS & CONFIGURATIONS =====
const GRADES=[['A',90],['B',80],['C',70],['D',60],['E',50],['F',0]];
const CLASSES=[10,11,12].flatMap(g=>[...'ABCDE'].map(c=>g+c));
const MN=['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];
const NAME={P:'មក',E:'មានច្បាប់',L:'យឺត',X:'អត់ច្បាប់'};

const cp=L=>L.map(x=>[...x]);
const G10=[['អក្សរសាស្ត្រខ្មែរ',150],['គណិតវិទ្យា',150],['រូបវិទ្យា',50],['គីមីវិទ្យា',37],['ជីវវិទ្យា',38],['ផែនដី និងបរិស្ថានវិទ្យា',25],['ប្រវត្តិវិទ្យា',37],['ភូមិវិទ្យា',38],['សីលធម៌-ពលរដ្ឋវិជ្ជា',38],['សេដ្ឋកិច្ច',37],['ភាសាបរទេស',100],['អប់រំកាយ កីឡា និងសុខភាព',50],['បំណិនជីវិតតាមមូលដ្ឋាន',50]];
const TBL=[['អក្សរសាស្ត្រខ្មែរ',75,125,75,125],['គណិតវិទ្យា',125,75,125,75],['រូបវិទ្យា',75,50,75,50],['គីមីវិទ្យា',75,50,75,50],['ជីវវិទ្យា',75,50,75,50],['ផែនដី និងបរិស្ថានវិទ្យា',50,50,50,50],['ភូមិវិទ្យា',50,75,50,75],['ប្រវត្តិវិទ្យា',50,75,50,75],['សីលធម៌-ពលរដ្ឋវិជ្ជា',50,75,50,75],['ភាសាបរទេស',50,50,50,50],['អប់រំកាយ កីឡា និងសុខភាព',50,50,50,50],['សេដ្ឋកិច្ច',50,50,50,50],['អប់រំជីវៈជម្រើស',50,50,50,50]];
const col=i=>TBL.filter(r=>r[i]!=null).map(r=>[r[0],r[i]]);
const OFF={'10':G10,'11-sci':col(1),'11-soc':col(2),'12-sci':col(3),'12-soc':col(4)};

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const kh=n=>String(n);
const KHD=n=>String(n).replace(/\d/g,d=>'០១២៣៤៥៦៧៨៩'[d]);
const f1=v=>Math.round(v*10)/10;
const coef=mx=>Math.round(mx/50*100)/100;
const grade=v=>v==null?'-':GRADES.find(g=>v>=g[1])[0];
const badge=g=>g=='-'?'-':`<span class="g g${g}">${g}</span>`;
const curM=()=>String(new Date().getMonth()+1).padStart(2,'0');
const today=()=>new Date().toISOString().slice(0,10);

let S=[],SC={},AT={},CT={},SUBJ={},editId=null,isT=true,lv='10',draggedIndex=null;
const LV=[['10','ថ្នាក់ទី 10'],['11-sci','ថ្នាក់ទី 11 វិទ្យាសាស្ត្រ'],['11-soc','ថ្នាក់ទី 11 សង្គម'],['12-sci','ថ្នាក់ទី 12 វិទ្យាសាស្ត្រ'],['12-soc','ថ្នាក់ទី 12 សង្គម']];
let SEM={'11':1,'12':1,'01':1,'02':1,'03':2,'04':2,'05':2,'06':2,'07':2,'08':2,'09':0,'10':0};

for(const k in OFF)SUBJ[k]=cp(OFF[k]);

// ===== 3. SUPABASE SYNC FUNCTIONS =====
async function syncFromSupabase() {
  document.body.classList.add('syncing');
  try {
    const { data: dbStudents, error: errS } = await _supabase.from('students').select('*').order('id', { ascending: true });
    if (!errS && dbStudents && (dbStudents.length > 0 || isRestricted())) {
      S = dbStudents.map(s => ({ id: s.id, name: s.name, sex: s.sex, cls: s.cls }));
    }

    const { data: dbScores, error: errSC } = await _supabase.from('scores_data').select('*');
    if (!errSC && dbScores && (dbScores.length > 0 || isRestricted())) {
      SC = {};
      dbScores.forEach(r => {
        (SC[r.student_id] ??= {})[r.month] = r.scores || {};
      });
    }

    const { data: dbAtt, error: errAT } = await _supabase.from('attendance_data').select('*');
    if (!errAT && dbAtt && (dbAtt.length > 0 || isRestricted())) {
      AT = {};
      dbAtt.forEach(r => {
        AT[r.student_id] = r.attendance || {};
      });
    }

    saveLocal();
    render();
  } catch (e) {
    console.warn('Supabase Offline / Error, falling back to LocalStorage', e);
  } finally {document.body.classList.remove('syncing')}
}

// ===== 4. LOCALSTORAGE BACKUP =====
(function loadLocal(){
  try{const d=JSON.parse(localStorage.getItem('sms4'));if(d&&d.S){({S,SC,AT}=d);SUBJ=d.SUBJ||SUBJ;CT=d.CT||{};SEM=d.SEM||SEM;return}}catch(e){}
  S=[{id:1,name:'សុខ ចាន់ធា',sex:'ប្រុស',cls:'10B'},{id:2,name:'ចាន់ សុភា',sex:'ស្រី',cls:'10B'},{id:3,name:'លី វិចិត្រ',sex:'ប្រុស',cls:'10A'}];
  S.forEach(s=>{SC[s.id]={[curM()]:Object.fromEntries(SUBJ['10'].map(([j,m],k)=>[j,Math.round(m*(.55+((s.id*17+k*13)%40)/100))]))}});
})();

const saveLocal=()=>{try{localStorage.setItem('sms4',JSON.stringify({S,SC,AT,SUBJ,CT,SEM}))}catch(e){}};
const save=async (type, id)=>{
  saveLocal();
  if (type === 'student_add' && id) {
    const s = S.find(x => x.id === id);
    if(s) await _supabase.from('students').insert([{ id: s.id, name: s.name, sex: s.sex, cls: s.cls }]);
  } else if (type === 'student_update' && id) {
    const s = S.find(x => x.id === id);
    if(s) await _supabase.from('students').update({ name: s.name, sex: s.sex, cls: s.cls }).eq('id', id);
  } else if (type === 'student_delete' && id) {
    await _supabase.from('students').delete().eq('id', id);
    await _supabase.from('scores_data').delete().eq('student_id', id);
    await _supabase.from('attendance_data').delete().eq('student_id', id);
  } else if (type === 'scores' && id) {
    const m = mo();
    const {error:e1}=await _supabase.from('scores_data').upsert({ student_id: id, month: m, scores: SC[id]?.[m] || {} }, { onConflict: 'student_id,month' });if(e1)permDenied(e1);
  } else if (type === 'attendance' && id) {
    const {error:e2}=await _supabase.from('attendance_data').upsert({ student_id: id, attendance: AT[id] || {} }, { onConflict: 'student_id' });if(e2)permDenied(e2);
  }
};

// ===== 5. UI CORE & HELPERS =====
const mo=()=>$('#selMonth').value,cls=()=>$('#filterClass').value,sj=()=>$('#selSubj').value;
const gOf=c=>String(c).slice(0,2),kOf=c=>gOf(c)=='10'?'10':gOf(c)+'-'+(CT[c]||'sci'),subsG=k=>SUBJ[k]||OFF[k]||[],subs=s=>subsG(kOf(s.cls)),G=()=>cls()=='ALL'?null:kOf(cls());

const opts=CLASSES.map(c=>`<option>${c}</option>`).join('');
$('#studentClass').innerHTML=opts;$('#studentClass').value='10B';
$('#filterClass').innerHTML='<option value="ALL">ថ្នាក់ទាំងអស់</option>'+opts;
$('#selMonth').innerHTML=MN.map((n,i)=>`<option value="${String(i+1).padStart(2,'0')}">${n}</option>`).join('');
$('#selMonth').value=curM();$('#atDay').value=today();

function fillSubj(){const v=sj(),g=G();let L;
  if(g)L=subsG(g).map(x=>[x[0],` (${x[1]})`]);
  else{const seen=new Set();L=[];Object.values(SUBJ).forEach(a=>a.forEach(x=>{if(!seen.has(x[0])){seen.add(x[0]);L.push([x[0],''])}}))}
  $('#selSubj').innerHTML=`<option value="ALL">${g?'សរុបគ្រប់មុខវិជ្ជា':'ភាគរយសរុប'}</option>`+L.map(x=>`<option value="${esc(x[0])}">${esc(x[0])}${x[1]}</option>`).join('');
  $('#selSubj').value=L.some(x=>x[0]==v)?v:'ALL'}

const sc=id=>(SC[id]||{})[mo()]||{};
function pt(s,j=sj()){const o=sc(s.id),L=subs(s);
  if(j=='ALL'){let t=0,m=0,n=0;L.forEach(([x,mx])=>{if(typeof o[x]=='number'){t+=o[x];m+=mx;n++}});return n?{t,m}:null}
  const e=L.find(x=>x[0]==j);return e&&typeof o[j]=='number'?{t:o[j],m:e[1]}:null}
const val=(s,j)=>{const p=pt(s,j);return p?p.t/p.m*100:null};
function attMonth(id){const c={P:0,L:0,X:0,E:0};Object.entries(AT[id]||{}).forEach(([d,v])=>{if(d.slice(5,7)==mo())c[v]++});return c}
const inCls=()=>S.filter(s=>cls()=='ALL'||s.cls==cls());
function ranks(L){const o=L.filter(s=>val(s)!=null).sort((a,b)=>val(b)-val(a)),r={};
  o.forEach((s,i)=>r[s.id]=i&&val(s)==val(o[i-1])?r[o[i-1].id]:i+1);return r}
const tot=s=>{const p=pt(s,'ALL');return p?`<b>${p.t}</b> <small>/${p.m} · ${f1(p.t/p.m*100)}% · ម.ភាគ ${(p.t*50/p.m).toFixed(2)}</small>`:'-'};

function switchRole(r){const T=r=='teacher';isT=T;
  $('#teacherArea').hidden=!T;$('#tabs').hidden=!T;$('#studentDashboard').hidden=T;$('#lblClass').hidden=!T;$('#lblSubj').hidden=!T;
  $('#btnTeacher').classList.toggle('on',T);$('#btnStudent').classList.toggle('on',!T);
  updateHeader();if(!T&&isAdmin()&&typeof spStuPage=='function')spStuPage()}
let curTab='pDash',monthPicked=false;
function updateHeader(){
  if(!isT){$('#headerTitle').textContent='ពិនិត្យលទ្ធផលសិក្សា';$('#headerDesc').textContent='វាយឈ្មោះសិស្ស ដើម្បីមើលពិន្ទុប្រចាំខែ។';return}
  const b=document.querySelector('#tabs button[data-t="'+curTab+'"]');
  $('#headerTitle').textContent=b?b.dataset.title:'';
  const c=cls();$('#headerDesc').textContent=(c=='ALL'?'ថ្នាក់ទាំងអស់':'ថ្នាក់ '+c)+' · ខែ'+MN[+mo()-1]}
// ជ្រើសខែចុងក្រោយដែលមានពិន្ទុ (តាមលំដាប់ឆ្នាំសិក្សា 11→10)
function autoMonth(){
  if(monthPicked)return;
  const has=m=>Object.values(SC).some(o=>o&&o[m]&&Object.keys(o[m]).length);
  if(has(mo()))return;
  const order=['11','12','01','02','03','04','05','06','07','08','09','10'];
  const last=order.filter(has).pop();
  if(last)$('#selMonth').value=last}
function showTab(id){curTab=id;updateHeader();setTimeout(()=>{if(typeof syncTopScroll=='function')syncTopScroll();renderCert();renderNum();renderPlan()},0);['pCard','pPeriod','pDash','pStu','pSc','pAt','officialSection','pBook','pHon','pAbs','pCert','pNum','pPlan','pUsers','pDocs','pSP'].forEach(x=>$('#'+x).hidden=x!=id);if(id=='pUsers')renderUsers();if(id=='pDocs')renderDocs();if(id=='pSP')renderSP();
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t==id))}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.t)showTab(b.dataset.t)};
function render(){autoMonth();updateHeader();renderLv();fillSubj();renderGrid();renderAt();renderRest()}

function renderRest(){
  const C=inCls(),q=$('#q').value.trim().toLowerCase(),L=C.filter(s=>s.name.toLowerCase().includes(q)),R=ranks(C);
  const V=C.map(s=>val(s)).filter(v=>v!=null),m=V.length?V.reduce((a,b)=>a+b,0)/V.length:null;
  const pass=V.length?Math.round(V.filter(v=>v>=50).length/V.length*100)+'%':'-';
  const d=$('#atDay').value,mk=C.filter(s=>(AT[s.id]||{})[d]),ar=mk.length?Math.round(mk.filter(s=>AT[s.id][d]!='X'&&AT[s.id][d]!='E').length/mk.length*100)+'%':'-';
  const _ic=p=>`<svg viewBox="0 0 24 24">${p}</svg>`,_card=(c,i,l,v,sb)=>`<div class="stat ${c}"><div class="si">${_ic(i)}</div><div><span>${l}</span><b>${v}</b><small>${sb}</small></div></div>`;
  const passN=V.filter(v=>v>=50).length;
  $('#stats').innerHTML=
    _card('c1','<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .8 3.5 2.8 3.5 5.5"/>','សិស្សសរុប',C.length,cls()=='ALL'?'ថ្នាក់ទាំងអស់':'ថ្នាក់ '+esc(cls()))
   +_card('c2','<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>','មធ្យមភាគ (%)',m==null?'-':f1(m),m==null?'មិនទាន់មានពិន្ទុ':'និទ្ទេស '+grade(m))
   +_card('c3','<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>','អត្រាជាប់ (≥50%)',pass,V.length?passN+' / '+V.length+' នាក់':'-')
   +_card('c4','<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>','វត្តមានថ្ងៃ '+esc(d),ar,mk.length+' / '+C.length+' បានកត់ត្រា');
  $('#studentTableBody').innerHTML=L.length?L.map((s,i)=>{const p=pt(s),a=attMonth(s.id);return`<tr><td>${i+1}</td><td><div class="who"><i class="av ${s.sex=='ស្រី'?'f':'m'}">${esc([...s.name.trim()][0]||'?')}</i><b>${esc(s.name)}</b></div></td><td><span class="sx ${s.sex=='ស្រី'?'f':'m'}">${s.sex}</span></td><td><span class="cl">${s.cls}</span></td><td>${p?`<b>${p.t}</b><small>/${p.m}</small>`:'-'}</td><td>${badge(grade(val(s)))}</td><td>${a.X}${a.L?` <small>(យឺត ${a.L})</small>`:''}</td><td class="act"><button onclick="editStudent(${s.id})">កែ</button><button class="del" onclick="deleteStudent(${s.id})">លុប</button></td></tr>`}).join(''):'<tr><td colspan="8" class="empty">មិនទាន់មានសិស្ស</td></tr>';
  renderOfficial(C,R);renderBook();renderDash(C);renderPeriod();renderCard();renderHon();renderAbs();renderCert();renderNum()}

function renderLv(){
  $('#lvTabs').innerHTML=LV.map(([k,n])=>`<button class="${k==lv?'on':''}" onclick="setLv('${k}')">${n}</button>`).join('');
  const cs=clsList().filter(c=>kOf(c)==lv),v=$('#scClass').value;
  $('#scClass').innerHTML='<option value="ALL">គ្រប់ថ្នាក់ក្នុងកម្រិតនេះ</option>'+cs.map(c=>`<option>${c}</option>`).join('');
  $('#scClass').value=cs.includes(v)?v:'ALL';
  $('#trackBox').innerHTML=CLASSES.filter(c=>gOf(c)!='10').map(c=>{const t=kOf(c).endsWith('soc');return`<label>${c}<select onchange="setCT('${c}',this.value)"><option value="sci" ${t?'':'selected'}>វិទ្យាសាស្ត្រ</option><option value="soc" ${t?'selected':''}>សង្គម</option></select></label>`}).join('')}
function setLv(k){lv=k;renderLv();renderGrid()}
function setCT(c,v){if(!isAdmin())return;CT[c]=v;saveLocal();render()}

// ===== មុខងារ DRAG & DROP ចាប់អូសមុខវិជ្ជា និង SYNC គ្រប់ថ្នាក់ ( GLOBAL ORDER SYNC ) =====
function renderGrid(){
  const L=subsG(lv),T=L.reduce((a,x)=>a+x[1],0),cs=$('#scClass').value;
  const C=S.filter(s=>kOf(s.cls)==lv&&(cs=='ALL'||s.cls==cs));
  
  // បង្កើត HTML Drag & Drop ដោយផ្ទាល់លើ CHIPS
  $('#subjChips').innerHTML=L.map(([j,mx],k)=>`
    <span class="chip" 
          draggable="true" 
          ondragstart="handleDragStart(event, ${k})" 
          ondragover="handleDragOver(event)" 
          ondrop="handleDrop(event, ${k})"
          style="cursor:grab; user-select:none; display:inline-flex; align-items:center; gap:6px;">
      <b>⋮⋮</b> ${esc(j)} · ${mx} <small>(មេគុណ ${coef(mx)})</small>
      <button onclick="rmSubject(${k})" aria-label="លុប">✕</button>
    </span>
  `).join('')+`<span class="chip"><b>ពិន្ទុសរុប ${T} · មេគុណសរុប ${coef(T)}</b></span>`;

  $('#scHead').innerHTML=`<tr><th>#</th><th>ឈ្មោះ</th><th>ថ្នាក់</th>${L.map(([j,mx])=>`<th>${esc(j)}<br><small>/${mx} · ×${coef(mx)}</small></th>`).join('')}<th>សរុប</th></tr>`;
  const none=CLASSES.some(c=>kOf(c)==lv)?'មិនមានសិស្សក្នុងកម្រិតនេះ':'មិនមានថ្នាក់ណាក្នុងកម្រិតនេះ — សូមកំណត់ឆាក់នៅខាងលើ';
  $('#scBody').innerHTML=C.length?C.map((s,i)=>{const o=sc(s.id);return`<tr><td>${i+1}</td><td>${esc(s.name)}</td><td>${s.cls}</td>${L.map(([j,mx],k)=>`<td><input class="num" type="number" min="0" max="${mx}" value="${o[j]??''}" onchange="setScore(${s.id},${k},this)" ${canSub(j,s.cls)?'':'disabled title="មិនមែនមុខវិជ្ជា/ថ្នាក់របស់អ្នក"'}></td>`).join('')}<td id="av${s.id}">${tot(s)}</td></tr>`}).join(''):`<tr><td colspan="${L.length+4}" class="empty">${none}</td></tr>`;
  syncTopScroll();
}

// របារ scroll ផ្ដេកនៅខាងលើតារាងពិន្ទុ (ធ្វើសមកាលកម្មជាមួយតារាង)
function syncTopScroll(){
  const tw=document.querySelector('#pSc .tw');if(!tw)return;
  let bar=document.getElementById('scTop');
  if(!bar){
    bar=document.createElement('div');bar.id='scTop';bar.className='tscroll';bar.innerHTML='<div></div>';
    tw.parentNode.insertBefore(bar,tw);
    bar.addEventListener('scroll',()=>{if(tw.scrollLeft!==bar.scrollLeft)tw.scrollLeft=bar.scrollLeft});
    tw.addEventListener('scroll',()=>{if(bar.scrollLeft!==tw.scrollLeft)bar.scrollLeft=tw.scrollLeft});
    window.addEventListener('resize',syncTopScroll);
  }
  bar.firstChild.style.width=tw.scrollWidth+'px';
  bar.hidden=tw.scrollWidth<=tw.clientWidth+1}

// Handler សម្រាប់អូស-ទម្លាក់រៀបទីតាំង Drag & Drop
function handleDragStart(e, index) {
  draggedIndex = index;
  e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e, targetIndex) {
  if(!isAdmin())return;
  e.preventDefault();
  if (draggedIndex === null || draggedIndex === targetIndex) return;

  // 1. ផ្លាស់ប្តូរទីតាំងមុខវិជ្ជាក្នុងថ្នាក់បច្ចុប្បន្ន
  const L = SUBJ[lv] ??= cp(OFF[lv] || []);
  const movedItem = L.splice(draggedIndex, 1)[0];
  L.splice(targetIndex, 0, movedItem);

  // 2. អាប់ដេតលំដាប់នេះទៅគ្រប់ថ្នាក់/កម្រិតផ្សេងទៀត ( Global Order Sync )
  applyGlobalSubjectOrder(L.map(x => x[0]));

  draggedIndex = null;
  saveLocal();
  render();
  pushSubjectOrderToSupabase();
}

// Function រៀបលំដាប់មុខវិជ្ជាឱ្យដូចគ្នាគ្រប់ថ្នាក់ ( 10, 11-sci, 11-soc, 12-sci, 12-soc )
function applyGlobalSubjectOrder(masterOrderList) {
  Object.keys(SUBJ).forEach(g => {
    const currentList = SUBJ[g] ?? cp(OFF[g] || []);
    currentList.sort((a, b) => {
      let idxA = masterOrderList.indexOf(a[0]);
      let idxB = masterOrderList.indexOf(b[0]);
      if (idxA === -1) idxA = 999;
      if (idxB === -1) idxB = 999;
      return idxA - idxB;
    });
    SUBJ[g] = currentList;
  });
}

// ===== FUNCTION បញ្ជូន POSITION ទៅ SUPABASE សម្រាប់គ្រប់ថ្នាក់ =====
async function pushSubjectOrderToSupabase() {
  if(!isAdmin())return;
  try {
    const masterList = subsG(lv);
    const records = [];
    
    // ចុះបញ្ជីទីតាំង Position សម្រាប់គ្រប់ Level (10, 11, 12) ទៅ Supabase
    Object.keys(SUBJ).forEach(gKey => {
      SUBJ[gKey].forEach(([subj, max_score], idx) => {
        records.push({
          level: gKey,
          subject: subj,
          max_score: max_score,
          position: idx + 1
        });
      });
    });

    await _supabase.from('level_subjects').upsert(records, { onConflict: 'level,subject' });
  } catch (e) {
    console.warn('Error syncing subject positions:', e);
  }
}

function setScore(id,k,el){const [j,mx]=subsG(lv)[k];const _s=S.find(x=>x.id==id);if(!canSub(j,_s&&_s.cls)){el.value=(sc(id)[j]??'');return permDenied({message:'subject'})}const o=((SC[id]??={})[mo()]??={});
  if(el.value==='')delete o[j];else{o[j]=Math.min(mx,Math.max(0,Math.round(+el.value*10)/10));el.value=o[j]}
  save('scores', id);$('#av'+id).innerHTML=tot(S.find(s=>s.id==id));renderRest()}
function addSubject(){if(!isAdmin())return;const g=lv;
  const v=$('#newSubj').value.trim(),mx=+$('#newMax').value;if(!v||!(mx>0))return alert('សូមបញ្ចូលឈ្មោះ និងពិន្ទុអតិបរមា');
  const L=SUBJ[g]??=cp(OFF[g]||[]);if(L.some(x=>x[0]==v))return;L.push([v,mx]);$('#newSubj').value='';$('#newMax').value='';saveLocal();render();pushSubjectOrderToSupabase();}
function rmSubject(k){if(!isAdmin())return;const g=lv,L=SUBJ[g]??=cp(OFF[g]||[]);if(!confirm('លុបមុខវិជ្ជា "'+L[k][0]+'" ចេញពី '+LV.find(x=>x[0]==g)[1]+'?'))return;L.splice(k,1);saveLocal();render();pushSubjectOrderToSupabase();}

function renderAt(){const C=inCls(),d=$('#atDay').value,c={P:0,E:0,L:0,X:0,N:0};
  C.forEach(s=>c[(AT[s.id]||{})[d]||'N']++);
  $('#atStats').innerHTML=`<span class="chip">មក ${c.P}</span><span class="chip">មានច្បាប់ ${c.E}</span><span class="chip">យឺត ${c.L}</span><span class="chip">អត់ច្បាប់ ${c.X}</span><span class="chip">មិនទាន់កត់ត្រា ${c.N}</span>`;
  $('#atBody').innerHTML=C.length?C.map((s,i)=>{const a=attMonth(s.id),v=(AT[s.id]||{})[d];return`<tr><td>${i+1}</td><td><div class="who"><i class="av ${s.sex=='ស្រី'?'f':'m'}">${esc([...s.name.trim()][0]||'?')}</i>${esc(s.name)}</div></td><td><span class="seg">${Object.keys(NAME).map(k=>`<button class="${k} ${v==k?'on':''}" onclick="setAt(${s.id},'${k}')" ${canAtt(s.cls)?'':'disabled'}>${NAME[k]}</button>`).join('')}</span></td><td>មក ${a.P} · ច្បាប់ ${a.E} · យឺត ${a.L} · អត់ច្បាប់ ${a.X}</td></tr>`}).join(''):'<tr><td colspan="4" class="empty">មិនមានសិស្សក្នុងថ្នាក់នេះ</td></tr>'}
function setAt(id,v){const d=$('#atDay').value;if(!d)return;const _s=S.find(x=>x.id==id);if(!canAtt(_s&&_s.cls))return permDenied({message:'att'});const o=AT[id]??={};if(o[d]==v)delete o[d];else o[d]=v;save('attendance', id);renderAt();renderRest()}
function allPresent(){const d=$('#atDay').value;if(!d)return;inCls().filter(s=>canAtt(s.cls)).forEach(s=>{ (AT[s.id]??={})[d]='P'; save('attendance', s.id); });renderAt();renderRest()}

function renderOfficial(C,R){
  const g=G(),L=g?subsG(g):null;let mx='';
  if(L)mx=sj()=='ALL'?' (ពិន្ទុសរុប '+KHD(L.reduce((a,x)=>a+x[1],0))+')':' (ពិន្ទុអតិបរមា '+KHD((L.find(x=>x[0]==sj())||[0,''])[1])+')';
  $('#officialDocClass').textContent=`ពិន្ទុប្រឡងប្រចាំខែ ${MN[+mo()-1]} `+(g?'ថ្នាក់ទី '+KHD(cls())+(g.includes('-')?' ('+(g.endsWith('soc')?'វិទ្យាសាស្ត្រសង្គម':'វិទ្យាសាស្ត្រ')+')':''):'គ្រប់ថ្នាក់');
  $('#officialSubj').textContent='មុខវិជ្ជា៖ '+(sj()=='ALL'?'គ្រប់មុខវិជ្ជា':sj())+mx+' ឆ្នាំសិក្សា ២០២៦-២០២៧';
  $('#offMonth').textContent=MN[+mo()-1];
  const H=['ល.រ','គោត្តនាម-នាម','ភេទ','សរុប','និទ្ទេស','ចំ.ថ្នាក់','ផ្សេងៗ'],W=[4,20,6,6,6,6,6];
  $('#officialHead').innerHTML='<tr>'+[...H,...H].map((h,i)=>`<th style="width:${W[i%7]}%">${h}</th>`).join('')+'</tr>';
  const half=Math.max(10,Math.ceil(C.length/2));
  const cell=(s,i)=>{if(!s)return'<td></td>'.repeat(7);const p=pt(s),v=val(s);return`<td>${kh(i+1)}</td><td class="nm">${esc(s.name)}</td><td>${s.sex=='ប្រុស'?'ប':'ស'}</td><td>${p?kh(f1(p.t)):''}</td><td>${v==null?'':badge(grade(v))}</td><td>${v==null?'':kh(R[s.id])}</td><td></td>`};
  let rows='';for(let i=0;i<half;i++)rows+=`<tr>${cell(C[i],i)}${cell(C[i+half],i+half)}</tr>`;
  $('#officialTableBody').innerHTML=rows;
  const cnt={};GRADES.forEach(x=>cnt[x[0]]=0);C.forEach(s=>{const v=val(s);if(v!=null)cnt[grade(v)]++});
  const pair=x=>`<td class="gr">${badge(x)}</td><td>ចំនួន</td><td>${kh(cnt[x])}</td><td>នាក់</td>`;
  $('#sumTable').innerHTML=[['A','D'],['B','E'],['C','F']].map(p=>`<tr>${pair(p[0])}${pair(p[1])}</tr>`).join('')}

// ===== 6. DASHBOARD & REPORTS =====
function renderDash(C){
  const GC={A:'#2FA66F',B:'#3B82D6',C:'#6B63D6',D:'#D9A21B',E:'#E57C3A',F:'#D64545'};
  const none='<p class="empty">មិនទាន់មានពិន្ទុ</p>';
  const bar=(l,p,t,c)=>`<div class="br"><span>${l}</span><div class="bt"><i style="width:${Math.min(100,Math.max(0,p))}%;background:${c}"></i></div><b>${t}</b></div>`;
  const cnt={};GRADES.forEach(x=>cnt[x[0]]=0);C.forEach(s=>{const v=val(s);if(v!=null)cnt[grade(v)]++});
  const mxc=Math.max(1,...Object.values(cnt));
  const scored=C.filter(s=>val(s)!=null).length,pc=C.length?Math.round(scored/C.length*100):0;
  $('#hero').innerHTML=`<div><h2>ទិដ្ឋភាពទូទៅ · ខែ${MN[+mo()-1]}</h2><p>${cls()=='ALL'?'ថ្នាក់ទាំងអស់':'ថ្នាក់ '+esc(cls())} · បានបញ្ចូលពិន្ទុ ${scored} / ${C.length} នាក់</p></div><div class="hp"><div class="hbar"><i style="width:${pc}%"></i></div><b>${pc}%</b></div>`;
  $('#dGrades').innerHTML=scored?`<div class="vcols">${GRADES.map(([g])=>`<div class="vc"><b>${cnt[g]}</b><div class="vbar"><i style="height:${Math.max(cnt[g]?4:0,cnt[g]/mxc*100)}%;background:${GC[g]}"></i></div><span>${g}</span></div>`).join('')}</div>`:none;
  const rows=CLASSES.map(c=>{const V=S.filter(s=>s.cls==c).map(s=>val(s)).filter(v=>v!=null);return V.length?[c,V.reduce((a,b)=>a+b,0)/V.length]:null}).filter(Boolean);
  $('#dClass').innerHTML=rows.length?rows.map(([c,a])=>bar(c,a,f1(a)+'%',a>=50?'#3B82D6':'#D64545')).join(''):none;
  const T=C.filter(s=>val(s)!=null).sort((a,b)=>val(b)-val(a)).slice(0,5);
  $('#dTop').innerHTML=T.length?'<ol class="top5">'+T.map(s=>`<li><span><b>${esc(s.name)}</b><small>ថ្នាក់ ${s.cls}</small></span><em>${f1(val(s))}%</em></li>`).join('')+'</ol>':none;
  const d=$('#atDay').value,c={P:0,E:0,L:0,X:0,N:0};C.forEach(s=>c[(AT[s.id]||{})[d]||'N']++);
  const n=C.length||1,AC={P:'#1F9D6B',E:'#3B82D6',L:'#D9901A',X:'#D64545',N:'#E6E8F0'},LB={P:'មក',E:'មានច្បាប់',L:'យឺត',X:'អត់ច្បាប់',N:'មិនទាន់កត់ត្រា'};
  let acc=0;const stops=Object.keys(AC).map(k=>{const a0=acc;acc+=c[k]/n*100;return `${AC[k]} ${a0}% ${acc}%`}).join(',');
  const marked=c.P+c.L+c.X+c.E,rate=marked?Math.round((c.P+c.L)/marked*100)+'%':'-';
  $('#dAtt').innerHTML=`<p class="hint">ថ្ងៃទី ${esc(d)}</p><div class="donutw"><div class="donut" style="background:conic-gradient(${stops})"><div><b>${rate}</b><small>មកសិក្សា</small></div></div><div class="legend">${Object.keys(AC).map(k=>`<div><i style="background:${AC[k]}"></i>${LB[k]}<b>${c[k]}</b></div>`).join('')}</div></div>`}

const avgOf=a=>a.reduce((x,y)=>x+y,0)/a.length;
const monthRes=(s,m)=>{const o=(SC[s.id]||{})[m]||{};let t=0,mx=0,n=0;
  subs(s).forEach(([j,x])=>{if(typeof o[j]=='number'){t+=o[j];mx+=x;n++}});
  return n?{t,m:mx,pct:t/mx*100,avg:t*50/mx}:null};
const combine=L=>L.length?{t:avgOf(L.map(x=>x.t)),m:avgOf(L.map(x=>x.m)),pct:avgOf(L.map(x=>x.pct)),avg:avgOf(L.map(x=>x.avg))}:null;
const semMonths=k=>Object.keys(SEM).filter(m=>SEM[m]==k).sort();
const semRes=(s,k)=>combine(semMonths(k).map(m=>monthRes(s,m)).filter(Boolean));
function periodRes(s,T){
  if(T=='month')return monthRes(s,mo());
  if(T=='s1'||T=='s2')return semRes(s,T=='s1'?1:2);
  return combine([semRes(s,1),semRes(s,2)].filter(Boolean))}
function renderSem(){
  $('#semBox').innerHTML=Object.keys(SEM).sort().map(m=>`<label>${MN[+m-1]}<select onchange="setSem('${m}',this.value)">${[[1,'ឆមាសទី1'],[2,'ឆមាសទី2'],[0,'មិនរាប់']].map(([v,n])=>`<option value="${v}" ${SEM[m]==v?'selected':''}>${n}</option>`).join('')}</select></label>`).join('')}
function setSem(m,v){SEM[m]=+v;saveLocal();renderPeriod()}
function renderPeriod(){
  const c=cls(),ok=c!='ALL',T=$('#perType').value;
  $('#perEmpty').hidden=ok;$('#perPaper').hidden=!ok;
  if(!ok)return;
  const C=S.filter(s=>s.cls==c).map(s=>({s,r:periodRes(s,T)}));
  const ord=C.filter(x=>x.r).sort((a,b)=>b.r.pct-a.r.pct);
  ord.forEach((x,i)=>x.rank=i&&x.r.pct==ord[i-1].r.pct?ord[i-1].rank:i+1);
  const all=[...ord,...C.filter(x=>!x.r)];
  const nm={month:'ប្រចាំខែ'+MN[+mo()-1],s1:'ប្រចាំឆមាសទី1',s2:'ប្រចាំឆមាសទី2',year:'ប្រចាំឆ្នាំ'}[T];
  $('#perTitle').textContent='ចំណាត់ថ្នាក់'+nm+' ឆ្នាំ ២០២៦-២០២៧';
  $('#perClass').textContent='ថ្នាក់ទី '+KHD(c);
  const cw=[3.5,9,12,5,6,6,5,5];
  $('#perHead').innerHTML='<colgroup>'+[...cw,...cw].map(w=>`<col style="width:${w}%">`).join('')+'</colgroup><tr>'+['ល.រ','គោត្តនាម និង នាម','ភេទ','ពិ.សរុប','ម.ភាគ','ចំ.ថ្នាក់','និទ្ទេស'].map((h,i)=>`<th${i==1?' colspan="2"':''}>${h}</th>`).join('').repeat(2)+'</tr>';
  const half=Math.max(10,Math.ceil(all.length/2));
  const sp=n=>{const t=n.trim().split(/\s+/);return [t[0]||'',t.slice(1).join(' ')]};
  const cell=(x,i)=>{if(!x)return'<td></td>'.repeat(8);const r=x.r,[p1,p2]=sp(x.s.name);
    return`<td>${i+1}</td><td class="nm">${esc(p1)}</td><td class="nm">${esc(p2)}</td><td class="sxc">${x.s.sex}</td><td>${r?f1(r.t):''}</td><td class="pka">${r?r.avg.toFixed(2):''}</td><td>${r?x.rank:''}</td><td>${r?badge(grade(r.pct)):''}</td>`};
  let rows='';for(let i=0;i<half;i++)rows+=`<tr>${cell(all[i],i)}${cell(all[i+half],i+half)}</tr>`;
  $('#perBody').innerHTML=rows;
  const sc2=ord,fem=x=>x.s.sex=='ស្រី';
  const gt={},gf={},gm={};GRADES.forEach(([k])=>{gt[k]=0;gf[k]=0;gm[k]=0});
  sc2.forEach(x=>{const g=grade(x.r.pct);gt[g]++;if(fem(x))gf[g]++;else gm[g]++});
  const row=(l,o)=>`<tr><td class="pl">${l}</td>${GRADES.map(([k])=>`<td class="m${k}">${o[k]}</td>`).join('')}</tr>`;
  $('#perStat').innerHTML=
    `<div class="bk-stat">សិស្សសរុប <b class="pk">${C.length}</b> នាក់ ស្រី <b class="pk">${C.filter(fem).length}</b> នាក់</div>`
   +`<table class="summary-table bk-matrix pm"><tr><th colspan="7" class="mxt2">ចំនួននិទ្ទេសសរុប</th></tr>`
   +`<tr><td class="pl">និទ្ទេស</td>${GRADES.map(([k])=>`<td class="m${k}"><b>${k}</b></td>`).join('')}</tr>`
   +row('ចំនួនសិស្សសរុប',gt)+row('ចំនួនសិស្សប្រុស',gm)+row('ចំនួនសិស្សស្រី',gf)+`</table>`}

const monthSc=(s,m,j)=>{const v=((SC[s.id]||{})[m]||{})[j];return typeof v=='number'?v:null};
const meanOf=a=>{a=a.filter(v=>v!=null);return a.length?avgOf(a):null};
const semSc=(s,k,j)=>meanOf(semMonths(k).map(m=>monthSc(s,m,j)));
const perSc=(s,T,j)=>T=='month'?monthSc(s,mo(),j):T=='s1'?semSc(s,1,j):T=='s2'?semSc(s,2,j):meanOf([semSc(s,1,j),semSc(s,2,j)]);
function cardRes(s,T){let t=0,m=0,n=0;
  const rows=subs(s).map(([j,mx])=>{const v=perSc(s,T,j);if(v!=null){t+=v;m+=mx;n++}return{j,mx,v}});
  return n?{rows,t,m,n,pct:t/m*100,avg:t*50/m,mavg:50}:{rows,n:0}}
function cardRank(s,T){const me=cardRes(s,T);if(!me.n)return null;
  return 1+S.filter(x=>x.cls==s.cls).filter(x=>{const r=cardRes(x,T);return r.n&&r.pct>me.pct}).length}
function attPer(id,T){
  const M=T=='month'?[mo()]:T=='s1'?semMonths(1):T=='s2'?semMonths(2):[...semMonths(1),...semMonths(2)];
  const c={X:0,L:0,E:0};Object.entries(AT[id]||{}).forEach(([d,v])=>{if(M.includes(d.slice(5,7))&&c[v]!=null)c[v]++});return c}
function cardHtml(s,T){
  const r=cardRes(s,T),n=S.filter(x=>x.cls==s.cls).length,rk=cardRank(s,T),a=attPer(s.id,T);
  const nm={month:'ប្រចាំខែ'+MN[+mo()-1],s1:'ប្រចាំឆមាសទី1',s2:'ប្រចាំឆមាសទី2',year:'ប្រចាំឆ្នាំ'}[T];
  const body=r.rows.map(({j,mx,v},i)=>{const g=v==null?null:grade(v/mx*100);
    return`<tr><td>${kh(i+1)}</td><td class="nm">${esc(j)}</td><td class="mxs">${mx}</td><td class="got">${v==null?'':f1(v)}</td>${GRADES.map(([k])=>`<td class="ck c${k}">${g==k?'✓':''}</td>`).join('')}</tr>`}).join('');
  const sign='ថ្ងៃទី.......ខែ.......ឆ្នាំ........';
  return`<div class="paper-page rc-page">
<div class="bk-top"><div class="bk-l">មន្ទីរអប់រំ យុវជន និង កីឡាខេត្តកណ្ដាល<br>ការិយាល័យអប់រំ យុវជន និង កីឡាស្រុកកៀនស្វាយ<br>វិទ្យាល័យសាន់នីវូសំរោងធំ</div><div class="bk-r">ព្រះរាជាណាចក្រកម្ពុជា<br>ជាតិ សាសនា ព្រះមហាក្សត្រ</div></div>
<div class="doc-title"><h2>លទ្ធផលនៃការសិក្សា${nm}</h2><h3>ឆ្នាំសិក្សា ២០២៦-២០២៧</h3></div>
<div class="rc-info"><span>សិស្សឈ្មោះ៖ <b>${esc(s.name)}</b></span><span>ភេទ <b>${s.sex}</b></span><span>ថ្នាក់ទី <b>${KHD(s.cls)}</b></span><span>សិស្សសរុប <b>${KHD(n)}</b> នាក់</span></div>
<table class="score-table rc-table"><colgroup><col style="width:7%"><col style="width:27%"><col style="width:13%"><col style="width:13%">${GRADES.map(()=>'<col style="width:6.7%">').join('')}</colgroup><thead><tr><th rowspan="2">ល.រ</th><th rowspan="2">មុខវិជ្ជា</th><th colspan="2">ពិន្ទុតាមមុខវិជ្ជា</th><th colspan="6">និទ្ទេសតាមមុខវិជ្ជា</th></tr>
<tr><th>ពិន្ទុអតិបរមា</th><th>ពិន្ទុទទួលបាន</th>${GRADES.map(([k])=>`<th class="h${k}">${k}</th>`).join('')}</tr></thead><tbody>${body}
<tr><td colspan="2" class="lb">ពិន្ទុសរុប</td><td class="mxs">${r.n?f1(r.m):''}</td><td class="got">${r.n?f1(r.t):''}</td><td colspan="2" rowspan="2">អវត្តមាន</td><td colspan="2">មានច្បាប់</td><td>${a.E}</td><td>ដង</td></tr>
<tr><td colspan="2" class="lb">មធ្យមភាគ</td><td class="mxs">${r.n?r.mavg.toFixed(2):''}</td><td class="got">${r.n?r.avg.toFixed(2):''}</td><td colspan="2">អត់ច្បាប់</td><td>${a.X}</td><td>ដង</td></tr>
<tr><td colspan="2" class="lb">ចំណាត់ថ្នាក់</td><td colspan="2" class="got"><b>${rk??''}</b></td><td colspan="2" class="lb">និទ្ទេសរួម</td><td colspan="4" class="got">${r.n?`<b>${grade(r.pct)}</b> (${f1(r.pct)}%)`:''}</td></tr></tbody></table>
<div class="rc-foot"><div class="signature-block" contenteditable="true">បានឃើញ និងឯកភាព<br>${sign}<br><b>នាយកវិទ្យាល័យ</b></div><div class="signature-block" contenteditable="true">${sign}<br><b>គ្រូទទួលបន្ទុកថ្នាក់</b><div class="name-line">ឈ្មោះគ្រូ</div></div></div>
<div class="rc-note">មតិមាតាបិតា ឬ អាណាព្យាបាល៖<i></i><i></i><i></i></div></div>`}
function renderCard(){
  const T=$('#rcType').value,C=inCls(),sel=$('#rcStu'),v=sel.value;
  sel.innerHTML=(cls()!='ALL'?`<option value="ALL">ទាំងថ្នាក់ (${C.length} នាក់)</option>`:'')+C.map(s=>`<option value="${s.id}">${esc(s.name)} · ${s.cls}</option>`).join('');
  sel.value=[...sel.options].some(o=>o.value==v)?v:(sel.options[0]?sel.options[0].value:'');
  const L=sel.value=='ALL'?C:C.filter(s=>s.id==sel.value);
  $('#rcBox').innerHTML=L.length?L.map(s=>cardHtml(s,T)).join(''):'<p class="empty">មិនមានសិស្ស</p>'}

function renderBook(){
  const c=cls(),ok=c!='ALL';
  $('#bkEmpty').hidden=ok;$('#bkPaper').hidden=!ok;
  if(!ok)return;
  const L=subsG(kOf(c)),C=S.filter(s=>s.cls==c);

  const rows=C.map(s=>{
    const o=sc(s.id),p=pt(s,'ALL'),a=attMonth(s.id);
    const n=L.filter(([j])=>typeof o[j]=='number').length;
    return{s,o,p,a,pct:p?p.t/p.m*100:null,avg:p?p.t*50/p.m:null}});
  const ord=rows.filter(r=>r.pct!=null).sort((a,b)=>b.pct-a.pct);
  ord.forEach((r,i)=>r.rank=i&&r.pct==ord[i-1].pct?ord[i-1].rank:i+1);

  $('#bkTitle').textContent=`បញ្ជីពិន្ទុប្រឡងប្រចាំខែ ${MN[+mo()-1]}`;
  $('#bkSub').textContent=`ថ្នាក់ទី ${KHD(c)} ឆ្នាំសិក្សា ២០២៦-២០២៧`;

  const head=`<thead><tr><th rowspan="2">ល.រ</th><th rowspan="2">គោត្តនាម-នាម</th><th rowspan="2">ភេទ</th>`
    +L.map(([j])=>`<th rowspan="2" class="v"><span>${esc(j)}</span></th><th rowspan="2" class="v"><span>និទ្ទេស</span></th>`).join('')
    +`<th rowspan="2" class="v"><span>ពិន្ទុសរុប</span></th><th rowspan="2" class="v"><span>មធ្យមភាគ</span></th><th rowspan="2" class="v"><span>ចំណាត់ថ្នាក់</span></th><th rowspan="2" class="v"><span>និទ្ទេស</span></th><th colspan="2">អវត្តមាន</th></tr>`
    +`<tr><th>P</th><th>A</th></tr></thead>`;
  const body='<tbody>'+rows.map((r,i)=>`<tr><td>${i+1}</td><td class="nm">${esc(r.s.name)}</td><td>${r.s.sex}</td>`
    +L.map(([j,mx])=>{const v=r.o[j];return typeof v=='number'?`<td>${v}</td><td>${badge(grade(v/mx*100))}</td>`:'<td></td><td></td>'}).join('')
    +`<td><b>${r.p?f1(r.p.t):''}</b></td><td>${r.avg==null?'':r.avg.toFixed(2)}</td><td>${r.rank??''}</td><td>${r.pct==null?'':badge(grade(r.pct))}</td><td>${r.a.E}</td><td>${r.a.X}</td></tr>`).join('')+'</tbody>';
  $('#bkTable').innerHTML=head+body;

  const fem=r=>r.s.sex=='ស្រី';
  const scored=rows.filter(r=>r.pct!=null),pass=scored.filter(r=>r.pct>=50),fail=scored.filter(r=>r.pct<50);
  $('#bkStat').innerHTML=
    `<div>សិស្សសរុបចំនួន <b class="pk">${rows.length}</b> នាក់ ស្រី <b class="pk">${rows.filter(fem).length}</b> នាក់</div>`
   +`<div>ជាប់មធ្យមភាគ <b class="pk">${pass.length}</b> នាក់ ស្រី <b class="pk">${pass.filter(fem).length}</b> នាក់</div>`
   +`<div>ធ្លាក់មធ្យមភាគ <b class="pk">${fail.length}</b> នាក់ ស្រី <b class="pk">${fail.filter(fem).length}</b> នាក់</div>`;

  const cnt=L.map(([j,mx])=>{const k={},f={};GRADES.forEach(x=>{k[x[0]]=0;f[x[0]]=0});
    rows.forEach(r=>{const v=r.o[j];if(typeof v=='number'){const g=grade(v/mx*100);k[g]++;if(fem(r))f[g]++}});return{k,f}});
  $('#bkMatrixTitle').hidden=false;
  $('#bkMatrix').innerHTML=`<tr><th rowspan="2" class="mg">និទ្ទេស</th>${L.map(([j])=>`<th colspan="2" class="ms">${esc(j)}</th>`).join('')}</tr>`
    +`<tr>${L.map(()=>'<th class="mt">សរុប</th><th class="mt">ស្រី</th>').join('')}</tr>`
    +GRADES.map(([gl])=>`<tr><th class="mg g${gl}c">${gl}</th>${cnt.map(c=>`<td class="m${gl}">${c.k[gl]}</td><td class="m${gl}">${c.f[gl]}</td>`).join('')}</tr>`).join('');
}

// ===== 7. FORM HANDLERS & CRUD =====
$('#studentForm').addEventListener('submit', async e => {
  e.preventDefault();
  const o = { name: $('#studentName').value.trim(), sex: $('#studentGender').value, cls: $('#studentClass').value };
  if (!o.name) return;
  if (editId) {
    Object.assign(S.find(s => s.id == editId), o);
    await save('student_update', editId);
  } else {
    const newId = S.length ? Math.max(...S.map(s => s.id)) + 1 : 1;
    S.push({ id: newId, ...o });
    await save('student_add', newId);
  }
  resetForm();
  render();
});

function resetForm(){editId=null;$('#studentForm').reset();$('#studentClass').value='10B';$('#formTitle').textContent='បន្ថែមសិស្សថ្មី';$('#saveBtn').textContent='បន្ថែមសិស្ស';$('#cancelBtn').hidden=true}
function editStudent(id){const s=S.find(x=>x.id==id);if(!s)return;editId=id;
  $('#studentName').value=s.name;$('#studentGender').value=s.sex;$('#studentClass').value=s.cls;
  $('#formTitle').textContent='កែព័ត៌មានសិស្ស';$('#saveBtn').textContent='រក្សាទុកការកែប្រែ';$('#cancelBtn').hidden=false;
  $('#studentForm').scrollIntoView({behavior:'smooth',block:'center'});$('#studentName').focus()}

async function deleteStudent(id) {
  if (!confirm('លុបសិស្សនេះ រួមទាំងពិន្ទុ និងវត្តមាន?')) return;
  S = S.filter(s => s.id != id);
  delete SC[id];
  delete AT[id];
  if (editId == id) resetForm();
  await save('student_delete', id);
  render();
}

function searchStudentResult(){
  const q=$('#searchStudentName').value.trim().toLowerCase(),box=$('#studentResultDisplay');
  if(!q){box.innerHTML='<p class="empty">សូមវាយឈ្មោះសិស្ស</p>';return}
  const M=S.filter(s=>s.name.toLowerCase().includes(q)).slice(0,5);
  box.innerHTML=M.length?M.map(s=>{const o=sc(s.id),a=attMonth(s.id),p=pt(s,'ALL'),v=val(s,'ALL');
    return`<div class="res"><h3>${esc(s.name)} · ថ្នាក់ ${s.cls} · ខែ ${MN[+mo()-1]}</h3><div class="rg">${subs(s).map(([j,mx])=>`<div><span>${esc(j)}</span><b>${o[j]??'-'}</b><small>/${mx}</small></div>`).join('')}<div><span>សរុប</span><b>${p?p.t:'-'}</b>${p?`<small>/${p.m}</small>`:''}</div><div><span>ភាគរយ</span><b>${v==null?'-':f1(v)+'%'}</b></div><div><span>និទ្ទេស</span>${badge(grade(v))}</div></div><p class="hint" style="margin-top:8px">វត្តមានក្នុងខែ៖ មក ${a.P} · យឺត ${a.L} · អវត្តមាន ${a.X}</p></div>`}).join(''):'<p class="empty">រកមិនឃើញសិស្សឈ្មោះនេះទេ</p>'}

function exportToExcel(){const C=inCls(),R=ranks(C),g=G();
  const names=g?subsG(g).map(x=>x[0]):[...new Set(C.flatMap(s=>subs(s).map(x=>x[0])))];
  const rows=[['ល.រ','ឈ្មោះ','ភេទ','ថ្នាក់',...names.map(n=>g?`${n} (${subsG(g).find(x=>x[0]==n)[1]})`:n),'សរុប','អតិបរមា','ភាគរយ','និទ្ទេស','ចំ.ថ្នាក់','អវត្តមាន']];
  C.forEach((s,i)=>{const o=sc(s.id),p=pt(s,'ALL'),v=val(s,'ALL');rows.push([i+1,s.name,s.sex,s.cls,...names.map(n=>o[n]??''),p?p.t:'',p?p.m:'',v==null?'':f1(v),v==null?'':grade(v),R[s.id]??'',attMonth(s.id).X])});
  const t=rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+t],{type:'text/csv'}));a.download=`ពិន្ទុសិស្ស-${MN[+mo()-1]}.csv`;a.click()}

function resetSubj(){const g=lv;if(!confirm('ស្ដារមុខវិជ្ជា និងពិន្ទុអតិបរមាតាមរបបផ្លូវការ?'))return;SUBJ[g]=cp(OFF[g]);saveLocal();render();pushSubjectOrderToSupabase();}

// ===== 8. INITIALIZATION =====
// មិនសរសេរ HTML ដដែលម្ដងទៀត (ដើម្បីកុំឱ្យចលនាលោតឡើងវិញដោយឥតប្រយោជន៍)
['dGrades','dClass','dTop','dAtt','hero','stats'].forEach(id=>{
  const el=document.getElementById(id),d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
  Object.defineProperty(el,'innerHTML',{get(){return d.get.call(el)},set(v){if(el._h===v)return;el._h=v;d.set.call(el,v);if(id==='stats')countUp()},configurable:true})});
const _sv=[];
function countUp(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.querySelectorAll('#stats .stat b').forEach((el,i)=>{
    const t=el.textContent.trim(),m=t.match(/^(\d+(?:\.\d+)?)(%?)$/);
    if(_sv[i]===t||!m){_sv[i]=t;return}
    _sv[i]=t;const end=+m[1],dec=(m[1].split('.')[1]||'').length,suf=m[2],t0=performance.now();
    const step=n=>{const p=Math.min(1,(n-t0)/800),e=1-Math.pow(1-p,3);
      if(p<1){el.textContent=(end*e).toFixed(dec)+suf;requestAnimationFrame(step)}else el.textContent=t};
    requestAnimationFrame(step)})}
renderSem();
switchRole('teacher');
showTab('pDash');
render();
startApp();

// ===== មុខងារ Auto Sync ទិន្នន័យទៅ Supabase ដោយស្វ័យប្រវត្តិ =====
async function pushAllToSupabase(isManual = false) {
  if (isManual) {
    alert("កំពុងបញ្ជូនទិន្នន័យទៅ Supabase... សូមរង់ចាំមួយភ្លែត!");
  }

  try {
    let rawStudents = [];
    if (typeof S !== 'undefined' && Array.isArray(S) && S.length > 0) {
      rawStudents = S;
    } else if (typeof students !== 'undefined' && Array.isArray(students) && students.length > 0) {
      rawStudents = students;
    } else {
      const localData = localStorage.getItem('std_data') || localStorage.getItem('students');
      if (localData) {
        try { rawStudents = JSON.parse(localData); } catch(e) {}
      }
    }

    if (!rawStudents || rawStudents.length === 0) {
      if (isManual) alert("មិនទាន់មានទិន្នន័យសិស្សក្នុងប្រព័ន្ធទេ!");
      return;
    }

    const formattedStudents = rawStudents.map((s, idx) => {
      let numericId = parseInt(s.id, 10);
      if (isNaN(numericId)) numericId = idx + 1;
      return {
        id: numericId,
        name: String(s.name || s.studentName || ''),
        sex: String(s.sex || s.gender || 'ប្រុស'),
        cls: String(s.cls || s.class || s.studentClass || '')
      };
    });

    const { error: e1 } = await _supabase.from('students').upsert(formattedStudents);
    if (e1) {
      if (isManual) alert("មានបញ្ហា Insert សិស្ស៖ " + e1.message);
      return;
    }

    if (typeof SC !== 'undefined' && SC) {
      for (const id in SC) {
        let numId = parseInt(id, 10);
        if (!isNaN(numId)) {
          for (const m in SC[id]) {
            await _supabase.from('scores_data').upsert({ student_id: numId, month: m, scores: SC[id][m] });
          }
        }
      }
    }

    if (typeof AT !== 'undefined' && AT) {
      for (const id in AT) {
        let numId = parseInt(id, 10);
        if (!isNaN(numId)) {
          await _supabase.from('attendance_data').upsert({ student_id: numId, attendance: AT[id] });
        }
      }
    }

    await pushSubjectOrderToSupabase();

    if (isManual) {
      alert("បញ្ជូនទិន្នន័យទៅ Supabase ជោគជ័យ 100%!");
    } else {
      console.log("Auto Synced to Supabase successfully!");
    }
  } catch (err) {
    console.error("Auto Sync Error:", err.message);
  }
}


// ===== 9. LOGIN (Supabase Auth) =====
async function startApp(){
  const {data}=await _supabase.auth.getSession();
  if(data&&data.session&&NEEDPW){$('#login').hidden=true;document.querySelector('.app').hidden=true;showPw('set');return}
  if(data&&data.session){$('#login').hidden=true;$('#pwScreen').hidden=true;const ok=await loadPerms();if(!ok)return;document.querySelector('.app').hidden=false;applyPerms();syncFromSupabase().then(loadSettings);if(typeof loadTeacherAnn=='function')loadTeacherAnn();idleStart()}
  else{document.querySelector('.app').hidden=true;$('#login').hidden=false}
}
$('#loginForm').addEventListener('submit',async e=>{
  e.preventDefault();const b=$('#lgBtn'),er=$('#lgErr');er.textContent='';b.disabled=true;
  const {error}=await _supabase.auth.signInWithPassword({email:$('#lgEmail').value.trim(),password:$('#lgPass').value});
  b.disabled=false;
  if(error){er.textContent='អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ';const lc=$('#loginForm');lc.classList.remove('shake');void lc.offsetWidth;lc.classList.add('shake');return}
  $('#lgPass').value='';startApp()});
async function logout(){
  await _supabase.auth.signOut();
  try{['sms4','hrMap','planData','planMeta'].forEach(k=>localStorage.removeItem(k))}catch(e){}
  location.reload()}
_supabase.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'){document.querySelector('.app').hidden=true;$('#login').hidden=false}});

$('#lgEye').addEventListener('click',()=>{
  const i=$('#lgPass'),show=i.type==='password';
  i.type=show?'text':'password';
  $('#lgEye').setAttribute('aria-pressed',show);
  $('#lgEye').setAttribute('aria-label',show?'លាក់ពាក្យសម្ងាត់':'បង្ហាញពាក្យសម្ងាត់');
  $('#lgEye').classList.toggle('on',show);i.focus()});


// ===== តារាងកិត្តិយស (សិស្សពូកែទី 1-5) =====
const HON_ORN=(()=>{let o='';const P=(t,y1)=>{const u=1-t,x=u*u*15+2*u*t*200+t*t*385,y=u*u*50+2*u*t*y1+t*t*50,dx=2*u*(200-15)+2*t*(385-200),dy=2*u*(y1-50)+2*t*(50-y1);return[x,y,Math.atan2(dy,dx)*180/Math.PI]};
  const C=['#7FB36A','#A5CB91','#B9DBA8','#6FA55E'];
  [-10,110].forEach(y1=>{const dir=y1<50?-1:1;
    o+=`<path d="M15 50 Q200 ${y1} 385 50" fill="none" stroke="#8DBF7A" stroke-width="1.1"/><path d="M28 50 Q200 ${y1+(y1<50?9:-9)} 372 50" fill="none" stroke="#B9DBA8" stroke-width=".8"/>`;
    for(let k=0;k<17;k++){const t=.18+k*.0383,[x,y,a]=P(t,y1),c=1-Math.abs(t-.5)*2,L=7+c*13,W=1+c*1.3;
      [-1,1].forEach((sd,j)=>{const ang=a+sd*(42+c*16);o+=`<ellipse cx="${(x+Math.cos((ang)*Math.PI/180)*L*.5).toFixed(1)}" cy="${(y+Math.sin(ang*Math.PI/180)*L*.5).toFixed(1)}" rx="${L.toFixed(1)}" ry="${W.toFixed(1)}" transform="rotate(${ang.toFixed(1)} ${(x+Math.cos(ang*Math.PI/180)*L*.5).toFixed(1)} ${(y+Math.sin(ang*Math.PI/180)*L*.5).toFixed(1)})" fill="${C[(k+j)%4]}" opacity="${(.5+c*.4).toFixed(2)}"/>`})}
    o+=`<path d="M170 ${50+dir*30.5} Q200 ${50+dir*38} 230 ${50+dir*30.5}" fill="none" stroke="#6FA55E" stroke-width="1.4"/><circle cx="200" cy="${50+dir*37}" r="2.4" fill="#6FA55E"/>`});
  [[10,50,0],[390,50,180]].forEach(([x,y,r])=>{o+=`<ellipse cx="${x+(r?-9:9)}" cy="${y}" rx="11" ry="2.6" fill="#6FA55E" opacity=".85" transform="rotate(${r?5:-5} ${x} ${y})"/>`});
  return o})();
function renderHon(){
  const c=cls(),ok=c!='ALL',T=$('#honType').value;
  $('#honEmpty').hidden=ok;$('#honPaper').hidden=!ok;
  if(!ok)return;
  const nm={month:'ប្រចាំខែ '+MN[+mo()-1],s1:'ប្រចាំឆមាសទី1',s2:'ប្រចាំឆមាសទី2',year:'ប្រចាំឆ្នាំ'}[T];
  $('#honSub1').textContent=nm+' ថ្នាក់ទី '+KHD(c);
  $('#honSub2').textContent='ឆ្នាំសិក្សា ២០២៦-២០២៧';
  const ord=S.filter(s=>s.cls==c).map(s=>({s,r:periodRes(s,T)})).filter(x=>x.r).sort((a,b)=>b.r.pct-a.r.pct).slice(0,5);
  const stp=(x,y,r,f)=>{let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,R=i%2?r*.45:r;p+=(i?'L':'M')+(x+Math.cos(a)*R).toFixed(1)+' '+(y+Math.sin(a)*R).toFixed(1)}return `<path d="${p}Z" fill="${f}"/>`};
  const HS=`<svg viewBox="0 0 170 130" aria-hidden="true"><path d="M62 76L48 118L62 108L70 120L82 86Z" fill="#E0309A"/><path d="M108 76L122 118L108 108L100 120L88 86Z" fill="#A31E70"/>${stp(85,10,9,'#D49A00')}${stp(30,38,6,'#F5D98B')}${stp(140,38,6,'#F5D98B')}</svg>`;
  const cell=(x,i)=>x?`<div class="hcd${i?'':' t1'}"><div class="hst">${HS}<div class="hmd2">${KHD(i+1)}</div></div><div class="hln"></div><div class="hnm">${esc(x.s.name)}</div></div>`:'';
  $('#honBody').innerHTML=ord.length?`<div class="hboard"><div class="hrow h-r1">${cell(ord[0],0)}</div><div class="hrow">${cell(ord[1],1)}${cell(ord[2],2)}</div><div class="hrow">${cell(ord[3],3)}${cell(ord[4],4)}</div></div>`:'<p class="empty">មិនទាន់មានពិន្ទុសម្រាប់ជ្រើសសិស្សពូកែ</p>';}


// ===== បញ្ជីអវត្តមានប្រចាំខែ (ទម្រង់តាមឯកសារ Excel) =====
const HOL=new Set(["2026-09-06", "2026-09-13", "2026-09-20", "2026-09-24", "2026-09-27", "2026-10-04", "2026-10-10", "2026-10-11", "2026-10-12", "2026-10-15", "2026-10-18", "2026-10-25", "2026-10-29", "2026-11-01", "2026-11-08", "2026-11-09", "2026-11-15", "2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27", "2026-12-29", "2027-01-01", "2027-01-03", "2027-01-07", "2027-01-10", "2027-01-17", "2027-01-24", "2027-01-31", "2027-02-07", "2027-02-14", "2027-02-21", "2027-02-28", "2027-03-07", "2027-03-08", "2027-03-14", "2027-03-21", "2027-03-28", "2027-04-04", "2027-04-11", "2027-04-14", "2027-04-15", "2027-04-16", "2027-04-18", "2027-04-25", "2027-05-01", "2027-05-02", "2027-05-09", "2027-05-14", "2027-05-16", "2027-05-20", "2027-05-23", "2027-05-24", "2027-05-30", "2027-06-06", "2027-06-13", "2027-06-18", "2027-06-20", "2027-06-27", "2027-07-04", "2027-07-11", "2027-07-18", "2027-07-25", "2027-08-01", "2027-08-08", "2027-08-15", "2027-08-22", "2027-08-29"]);
const WK=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function renderAbs(){
  const c=cls(),ok=c!='ALL';
  $('#absEmpty').hidden=ok;$('#absPaper').hidden=!ok;
  if(!ok)return;
  const m=+mo(),y=m>=9?2026:2027,dim=new Date(y,m,0).getDate(),mm=String(m).padStart(2,'0');
  const ds=n=>`${y}-${mm}-${String(n).padStart(2,'0')}`;
  const isHol=n=>n<=dim&&(new Date(y,m-1,n).getDay()==0||HOL.has(ds(n)));
  const D=[...Array(31)].map((_,i)=>i+1);
  let hol=0;D.forEach(n=>{if(isHol(n))hol++});
  const C=S.filter(s=>s.cls==c),fem=C.filter(s=>s.sex=='ស្រី').length;
  $('#absTitle').innerHTML=`បញ្ជីអវត្តមានប្រចាំខែ <span class="ab-m">${MN[m-1]}</span> ថ្នាក់ទី ${KHD(c)}`;
  $('#absInfo').innerHTML=`<span>ខែ <b>${m}</b></span><span>ឆ្នាំ <b>${y}</b></span><span>ថ្ងៃឈប់ <b>${hol}</b></span><span>ថ្ងៃរៀន <b>${dim-hol}</b></span>`;
  const h1=`<tr><th rowspan="3" class="a1">ល.រ</th><th rowspan="3" class="a2">ឈ្មោះ</th><th rowspan="3" class="a3">ភេទ</th>${D.map(n=>`<th class="sm">${isHol(n)?'S':''}</th>`).join('')}</tr>`;
  const h2=`<tr>${D.map(n=>n>dim?'<th></th>':`<th class="dn${isHol(n)?' hol':''}">${String(n).padStart(2,'0')}</th>`).join('')}</tr>`;
  const h3=`<tr>${D.map(n=>n>dim?'<th></th>':`<th class="dw${isHol(n)?' hol':''}">${WK[new Date(y,m-1,n).getDay()]}</th>`).join('')}</tr>`;
  $('#absHead').innerHTML=h1+h2+h3;
  const MK={E:['P','e'],X:['A','x'],L:['L','l']};
  $('#absBody').innerHTML=C.map((s,i)=>`<tr><td class="a1">${i+1}</td><td class="a2">${esc(s.name)}</td><td class="a3">${s.sex}</td>${D.map(n=>{
    if(n>dim)return'<td class="nn">N</td>';
    const v=(AT[s.id]||{})[ds(n)],k=MK[v];
    return`<td class="${isHol(n)?'hol':''}${k?' mk-'+k[1]:''}">${k?k[0]:''}</td>`}).join('')}</tr>`).join('')||`<tr><td colspan="34" class="empty">មិនមានសិស្សក្នុងថ្នាក់នេះ</td></tr>`;
  $('#absFoot').innerHTML=`<div class="ab-note">សម្គាល់៖ មានច្បាប់ <b>P</b> · គ្មានច្បាប់ <b>A</b> · យឺត <b>L</b> · <b>S</b> ថ្ងៃឈប់សម្រាក · <b>N</b> ថ្ងៃលើសក្នុងខែ</div><div class="ab-cnt">សិស្សសរុបចំនួន <b class="pk">${C.length}</b> នាក់ ស្រី <b class="pk">${fem}</b> នាក់</div>`}


// ===== ប័ណ្ណសរសើរ (តាមថ្នាក់នីមួយៗ) =====
function renderCert(){
  if(typeof curTab=='undefined'||curTab!=='pCert')return;
  const sel=$('#ctClass'),v=sel.value||'ALL';
  const have=CLASSES.filter(c=>S.some(s=>s.cls==c));
  sel.innerHTML='<option value="ALL">គ្រប់ថ្នាក់</option>'+have.map(c=>`<option>${c}</option>`).join('');
  sel.value=have.includes(v)||v=='ALL'?v:'ALL';
  const T=$('#ctType').value,N=+$('#ctN').value,L=sel.value=='ALL'?have:[sel.value];
  const per={month:'ខែ'+MN[+mo()-1],s1:'ឆមាសទី១',s2:'ឆមាសទី២',year:'ឆ្នាំ'}[T];
  let html='',total=0;
  L.forEach(c=>{
    const ord=S.filter(s=>s.cls==c).map(s=>({s,r:periodRes(s,T)})).filter(x=>x.r).sort((a,b)=>b.r.pct-a.r.pct);
    ord.forEach((x,i)=>x.rank=i&&x.r.pct==ord[i-1].r.pct?ord[i-1].rank:i+1);
    ord.filter(x=>x.rank<=N).forEach(x=>{total++;html+=certHtml(x.s,x.rank,per)})});
  $('#ctInfo').textContent=total?`បានបង្កើតប័ណ្ណសរសើរ ${total} សន្លឹក · ${per} · អាចចុចលើអត្ថបទក្នុងប័ណ្ណដើម្បីកែ (ថ្ងៃខែ លេខ ហត្ថលេខា)`:'';
  $('#ctBox').innerHTML=html||'<p class="empty">មិនទាន់មានពិន្ទុសម្រាប់បង្កើតប័ណ្ណសរសើរ</p>'}
const HR_TEACHER='អាន ម៉េងហុង'; // ឈ្មោះលំនាំដើម បើថ្នាក់ណាមិនទាន់កំណត់
let HRMAP={};try{HRMAP=JSON.parse(localStorage.getItem('hrMap')||'{}')||{}}catch(e){}
const hrOf=c=>(HRMAP[c]||'').trim()||HR_TEACHER;
function editHR(){
  if(!isAdmin())return plToast('មានតែអ្នកគ្រប់គ្រងទេដែលកំណត់គ្រូបន្ទុកថ្នាក់បាន');
  document.getElementById('hrModal')?.remove();
  const have=CLASSES.filter(c=>S.some(s=>s.cls==c)),L=have.length?have:CLASSES;
  const m=document.createElement('div');m.id='hrModal';m.className='hr-modal';
  m.innerHTML=`<div class="hr-box"><h3>គ្រូទទួលបន្ទុកថ្នាក់</h3><p>វាយឈ្មោះគ្រូនៃថ្នាក់នីមួយៗ។ ទុកទទេ = ប្រើ «${esc(HR_TEACHER)}»។</p><div class="hr-list">${L.map(c=>`<label><span>${esc(c)}</span><input data-c="${esc(c)}" value="${esc(HRMAP[c]||'')}" placeholder="${esc(HR_TEACHER)}"></label>`).join('')}</div><div class="hr-act"><button class="btn" id="hrSave">រក្សាទុក</button><button class="btn ghost" id="hrCancel">បោះបង់</button></div></div>`;
  document.body.appendChild(m);
  m.querySelector('#hrCancel').onclick=()=>m.remove();
  m.onclick=e=>{if(e.target===m)m.remove()};
  m.querySelector('#hrSave').onclick=()=>{
    m.querySelectorAll('input').forEach(i=>{const v=i.value.trim();if(v)HRMAP[i.dataset.c]=v;else delete HRMAP[i.dataset.c]});
    try{localStorage.setItem('hrMap',JSON.stringify(HRMAP))}catch(e){}pushSetting('hrMap',HRMAP);
    m.remove();renderCert();renderNum()}}
function certHtml(s,rank,per){
  const g=s.cls.slice(0,2),k=s.cls.slice(2);
  return`<div class="cert-wrap"><div class="cert" contenteditable="true">
<img class="c-wm" src="cert-emblem.png" alt="">
<img class="c-em" src="cert-emblem.png" alt="">
<div class="c-kh">ព្រះរាជាណាចក្រកម្ពុជា<br>ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
<div class="c-left">ការិយាល័យអប់រំ យុវជន និងកីឡា<br>ស្រុក កៀនស្វាយ<br>វិទ្យាល័យសាន់នីវូសំរោងធំ<br><span class="c-no">លេខ៖ ……………………</span></div>
<div class="c-title">ប័ណ្ណសរសើរ</div>
<img class="c-div" src="cert-divider.png" alt="">
<div class="c-sub">នាយកសាលាវិទ្យាល័យ សាន់នីវូសំរោងធំ</div>
<div class="c-body">សូមសរសើរសិស្សឈ្មោះ <b class="c-name">${esc(s.name)}</b> ភេទ <b>${s.sex}</b> រៀនថ្នាក់ទី <b>${KHD(g)} (${esc(k)})</b> នៃវិទ្យាល័យ សាន់នីវូសំរោងធំ ដែលទទួលបានលទ្ធផលល្អក្នុងការសិក្សា និងទទួលបានចំណាត់ថ្នាក់លេខ <b class="c-rank">${KHD(rank)}</b> ក្នុង${per} ឆ្នាំសិក្សា ២០២៦ - ២០២៧ ។</div>
<div class="c-sign c-sl"><br><br>បានឃើញ និងឯកភាព<br><b>នាយកសាលា</b><span class="c-nm">&nbsp;</span></div>
<div class="c-sign c-sr">ថ្ងៃចន្ទ៥កើត ខែមិគសិរ ឆ្នាំមមី អដ្ឋស័ក ពុទ្ធសករាជ ២៥៧០<br>ធ្វើនៅសំរោងធំ ថ្ងៃទី១៤ ខែធ្នូ ឆ្នាំ២០២៦<br><b>គ្រូទទួលបន្ទុកថ្នាក់</b><span class="c-nm">${esc(hrOf(s.cls))}</span></div>
</div></div>`}


// ===== ចំនួនសិស្សតាមពិន្ទុ (ទម្រង់តារាង QEMIS) =====
const NBINS=['0','1-10','11-20','21-30','31-40','41-50','51-60','61-70','71-80','81-90','91-100','101-110','111-120','121-130','131-140','141-150'];
const binOf=v=>v<=0?0:Math.min(15,Math.ceil(v/10));
function numPage(c,T){
  const L=subsG(kOf(c)),C=S.filter(s=>s.cls==c),fem=C.filter(s=>s.sex=='ស្រី').length;
  const per={year:'មធ្យមភាគពិន្ទុ (ពិន្ទុប្រឡងឆមាសទី១ + ពិន្ទុប្រឡងឆមាសទី២) ចែកនឹង ២',s1:'ពិន្ទុប្រឡងឆមាសទី១',s2:'ពិន្ទុប្រឡងឆមាសទី២',month:'ពិន្ទុប្រឡងប្រចាំខែ '+MN[+mo()-1]}[T];
  const nRows=L.length*2;
  let body='';
  L.forEach(([j,mx])=>{
    ['ស្រី','ប្រុស'].forEach((sx,k)=>{
      const cnt=Array(16).fill(0);let tot=0,pass=0;
      C.filter(s=>s.sex==sx).forEach(s=>{const v=+perSc(s,T,j)||0;cnt[binOf(v)]++;tot++;if(v>=mx/2)pass++});
      body+=`<tr>${k?'':`<td rowspan="2" class="nsub">${esc(j)}<small>(${mx})</small></td>`}<td class="nsx">${sx}</td>${cnt.map(n=>`<td class="${n?'nz':'n0'}">${n}</td>`).join('')}<td class="ntot">${tot}</td><td class="npass">${pass}</td>${''}</tr>`})});
  const head=`<thead><tr><th rowspan="2" class="nh1">មុខវិជ្ជា</th><th colspan="17">${per}</th><th rowspan="2" class="nt">សរុប</th><th rowspan="2" class="nt">សរុប<br>សិស្សជាប់</th><th rowspan="${nRows+2}" class="nv"><span>ចំនួនថ្នាក់រៀន ១</span></th></tr><tr><th>ភេទ</th>${NBINS.map(b=>`<th>${b}</th>`).join('')}</tr></thead>`;
  return`<div class="paper-page book-page num-page">
<div class="bk-top"><div class="bk-l" contenteditable="true">មន្ទីរអប់រំ យុវជន និង កីឡាខេត្តកណ្ដាល<br>ការិយាល័យអប់រំ យុវជន និង កីឡាស្រុកកៀនស្វាយ<br>វិទ្យាល័យសាន់នីវូសំរោងធំ</div><div class="bk-r">ព្រះរាជាណាចក្រកម្ពុជា<br>ជាតិ សាសនា ព្រះមហាក្សត្រ</div></div>
<div class="doc-title"><h2>ចំនួនសិស្សតាមពិន្ទុ</h2><h3>ថ្នាក់ទី ${KHD(c)} ឆ្នាំសិក្សា ២០២៦-២០២៧</h3></div>
<table class="score-table num-table">${head}<tbody>${body||'<tr><td colspan="20" class="empty">មិនមានមុខវិជ្ជា</td></tr>'}</tbody></table>
<div class="num-foot"><div class="bk-stat">សិស្សសរុបចំនួន <b class="pk">${C.length}</b> នាក់ ស្រី <b class="pk">${fem}</b> នាក់</div>
<div class="num-signs"><div class="signature-block" contenteditable="true">បានឃើញ និងឯកភាព<br>ថ្ងៃទី.......ខែ.......ឆ្នាំ........<br><b>នាយកវិទ្យាល័យ</b></div><div class="signature-block" contenteditable="true">ថ្ងៃទី.......ខែ.......ឆ្នាំ........<br><b>គ្រូទទួលបន្ទុកថ្នាក់</b><div class="name-line">${esc(hrOf(c))}</div></div></div></div>`}
function renderNum(){
  if(typeof curTab=='undefined'||curTab!=='pNum')return;
  const sel=$('#nmClass'),v=sel.value||'ALL',have=CLASSES.filter(c=>S.some(s=>s.cls==c));
  sel.innerHTML='<option value="ALL">គ្រប់ថ្នាក់</option>'+have.map(c=>`<option>${c}</option>`).join('');
  sel.value=have.includes(v)||v=='ALL'?v:'ALL';
  const T=$('#nmType').value,L=sel.value=='ALL'?have:[sel.value];
  $('#nmBox').innerHTML=L.length?L.map(c=>numPage(c,T)).join(''):'<p class="empty">មិនទាន់មានសិស្ស</p>'}


// ===== ផែនការបង្រៀន (តាមគំរូ Excel) =====
const PL_Q={1:[12,1,2],2:[3,5,6],3:[7,8,9]};
const PL_GR=GRADES.map(g=>g[0]);
let PLD={},PLM={};
try{PLD=JSON.parse(localStorage.getItem('planData')||'{}')||{}}catch(e){}
try{PLM=JSON.parse(localStorage.getItem('planMeta')||'{}')||{}}catch(e){}
let _plT=null;
const plSave=()=>{try{localStorage.setItem('planData',JSON.stringify(PLD));localStorage.setItem('planMeta',JSON.stringify(PLM))}catch(e){}clearTimeout(_plT);_plT=setTimeout(()=>{pushPlan();pushSetting('planMeta',PLM)},600)};
const plKey=(c,j)=>c+'|'+j;
function plPts(mx){
  const f=v=>kh(Math.round(v*10)/10),out=[];
  GRADES.forEach((g,i)=>{const L=g[0],min=g[1]*mx/100;
    out.push(`<span class="lvc"><b class="g${L}c">${L}</b>${i==GRADES.length-1?`ក្រោម ${f(GRADES[i-1][1]*mx/100)}`:`ពី ${f(min)}${i==0?`-${kh(mx)}`:' ឡើង'}`}</span>`)});
  return out.join('')}
function plDist(C,j,mx,getter){
  const vals=C.map(s=>getter(s,j));
  if(!vals.some(v=>v!=null))return null;
  const cnt=Array(6).fill(0);
  vals.forEach(v=>{cnt[PL_GR.indexOf(grade((v||0)/mx*100))]++});
  return cnt}
function plSrc(src){
  if(src=='S1')return (s,j)=>semSc(s,1,j);
  if(src=='S2')return (s,j)=>semSc(s,2,j);
  if(src=='Y')return (s,j)=>perSc(s,'year',j);
  return (s,j)=>monthSc(s,+src.slice(1),j)}
function plDefaultBase(C,j){
  for(const k of ['S1','Y','S2'])if(C.some(s=>plSrc(k)(s,j)!=null))return k;
  for(const m of [11,10,9,12,8,7,6,5,4,3,2,1])if(C.some(s=>monthSc(s,m,j)!=null))return 'M'+m;
  return 'S1'}
function plPrepare(){
  const cs=CLASSES.filter(c=>S.some(s=>s.cls==c)),cl=$('#plClass'),pv=cl.value;
  cl.innerHTML=cs.map(c=>`<option>${c}</option>`).join('');
  cl.value=cs.includes(pv)?pv:(cs[0]||'');
  const c=cl.value,sb=$('#plSubj'),ps=sb.value,L=c?subsG(kOf(c)):[];
  sb.innerHTML=L.map(([j,mx])=>`<option value="${esc(j)}">${esc(j)} (${mx})</option>`).join('');
  sb.value=L.some(x=>x[0]==ps)?ps:(L.find(x=>x[0]=='គណិតវិទ្យា')||L[0]||[''])[0];
  const j=sb.value,C=S.filter(s=>s.cls==c),bs=$('#plBase'),pb=bs.value;
  const opts=[['S1','មូលដ្ឋាន៖ ឆមាសទី1'],['S2','មូលដ្ឋាន៖ ឆមាសទី2'],['Y','មូលដ្ឋាន៖ មធ្យមភាគឆ្នាំ'],...MN.map((n,i)=>['M'+(i+1),'មូលដ្ឋាន៖ ខែ'+n])];
  bs.innerHTML=opts.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('');
  const def=c&&j?plDefaultBase(C,j):'S1';
  bs.value=bs.dataset.u&&opts.some(o=>o[0]==pb)?pb:def;
  bs.onchange=()=>{bs.dataset.u=1;renderPlan()}}
function plBlock(c,j,mx,C,months,base,title){
  const tot=C.length,key=plKey(c,j),D=PLD[key]=PLD[key]||{plan:{},target:null};
  const pct=(n)=>tot?(n/tot*100).toFixed(1).replace(/\.0$/,'')+'%':'';
  const plan=m=>D.plan[m]||base||Array(6).fill(0);
  const act=months.map(m=>plDist(C,j,mx,(s,jj)=>monthSc(s,m,jj)));
  const tgtDef=()=>{const ms=[].concat(...Object.values(PL_Q)).reverse();for(const m of ms)if(D.plan[m])return D.plan[m].map(n=>tot?Math.round(n/tot*10000)/100:0);return base?base.map(n=>tot?Math.round(n/tot*10000)/100:0):Array(6).fill(0)};
  const tg=D.target||tgtDef();
  let head=`<tr><th rowspan="3">និទ្ទេស</th><th colspan="2" rowspan="2">ទិន្នន័យ<br>មូលដ្ឋាន</th>${months.map(m=>`<th colspan="4">ខែ${MN[m-1]}</th>`).join('')}<th rowspan="3" class="plt">ចំនួន % ចុងឆ្នាំសិក្សា</th></tr>
<tr>${months.map(m=>`<th colspan="2">ផែនការ</th><th colspan="2">ចុងខែ${MN[m-1]}</th>`).join('')}</tr>
<tr><th>ចំនួន</th><th>%</th>${months.map(()=>'<th>ចំនួន</th><th>%</th><th>ចំនួន</th><th>%</th>').join('')}</tr>`;
  let body='';
  PL_GR.forEach((g,i)=>{
    body+=`<tr><td class="pg g${g}c">${g}</td><td class="pn">${base?base[i]:''}</td><td>${base?pct(base[i]):''}</td>`;
    months.forEach((m,k)=>{const p=plan(m)[i],a=act[k];
      body+=`<td class="pin"><input type="number" min="0" value="${p}" data-k="${esc(key)}" data-m="${m}" data-i="${i}" onchange="plSet(this)"></td><td>${pct(p)}</td><td class="pn">${a?a[i]:''}</td><td>${a?pct(a[i]):''}</td>`});
    body+=`<td class="pin"><input type="number" min="0" max="100" step="0.1" value="${tg[i]}" data-k="${esc(key)}" data-t="1" data-i="${i}" onchange="plSet(this)"><span>%</span></td></tr>`});
  const sum=a=>a?a.reduce((x,y)=>x+y,0):null;
  body+=`<tr class="ptot"><td>សរុប</td><td>${base?sum(base):''}</td><td>${base?pct(sum(base)):''}</td>`;
  months.forEach((m,k)=>{const sp=sum(plan(m)),a=act[k],bad=tot&&sp!=tot;
    body+=`<td class="${bad?'bad':''}">${sp}</td><td class="${bad?'bad':''}">${pct(sp)}</td><td>${a?sum(a):''}</td><td>${a?pct(sum(a)):''}</td>`});
  body+=`<td>${(tg.reduce((x,y)=>x+(+y||0),0)).toFixed(1).replace(/\.0$/,'')}%</td></tr>`;
  return`<div class="pl-ttl">ចំនួន និងភាគរយ ${esc(j)}${title?` <small>${title}</small>`:''}</div><table class="score-table plan-table"><thead>${head}</thead><tbody>${body}</tbody></table>`}
function plToast(t){
  document.getElementById('plToast')?.remove();
  const d=document.createElement('div');d.id='plToast';d.className='pl-toast';d.textContent=t;document.body.appendChild(d);
  setTimeout(()=>d.remove(),3200)}
function plSet(el){
  const D=PLD[el.dataset.k]=PLD[el.dataset.k]||{plan:{},target:null},i=+el.dataset.i;
  const tot=S.filter(s=>s.cls==el.dataset.k.split('|')[0]).length;
  let v=Math.max(0,+el.value||0),arr,cap;
  if(el.dataset.t){D.target=D.target||Array(6).fill(0);arr=D.target;cap=100;v=Math.round(v*100)/100}
  else{const m=el.dataset.m;if(!D.plan[m]){const b=window.__plBase||Array(6).fill(0);D.plan[m]=b.slice()}arr=D.plan[m];cap=tot;v=Math.round(v)}
  const others=arr.reduce((x,y,k)=>k==i?x:x+(+y||0),0),room=Math.round((cap-others)*100)/100;
  if(v>room){v=Math.max(0,room);plToast(el.dataset.t?'ផលបូក % មិនអាចលើស 100% ទេ (អតិបរមា '+v+'%)':'ផលបូកមិនអាចលើសចំនួនសិស្ស '+kh(tot)+' នាក់ទេ (អតិបរមា '+kh(v)+' ក្នុងជួរនេះ)')}
  arr[i]=v;plSave();setTimeout(renderPlan,0)}
function plMeta(){return{t:PLM.t||HR_TEACHER,d:PLM.d||'ឌី ឧស្សាហ៍',h:PLM.h||'',p:PLM.p||'',dp:PLM.dp||''}}
function editPlanMeta(){
  document.getElementById('hrModal')?.remove();
  const m=plMeta(),F=[['t','ឈ្មោះគ្រូមុខវិជ្ជា'],['d','ឈ្មោះនាយករងបច្ចេកទេស'],['h','ឈ្មោះប្រធានក្រុមបច្ចេកទេស'],['p','លេខទូរស័ព្ទគ្រូ'],['dp','លេខទូរស័ព្ទនាយករងបច្ចេកទេស']];
  const el=document.createElement('div');el.id='hrModal';el.className='hr-modal';
  el.innerHTML=`<div class="hr-box"><h3>ព័ត៌មានគ្រូ (ផែនការបង្រៀន)</h3><p>ព័ត៌មានទាំងនេះបង្ហាញក្នុងក្បាល និងហត្ថលេខានៃតារាងផែនការ។ ទុកទទេបានចំពោះប្រធានក្រុម និងលេខទូរស័ព្ទ។</p><div class="hr-list pm">${F.map(([k,l])=>`<label><span>${l}</span><input data-k="${k}" value="${esc(m[k]||'')}"></label>`).join('')}</div><div class="hr-act"><button class="btn" id="pmSave">រក្សាទុក</button><button class="btn ghost" id="pmCancel">បោះបង់</button></div></div>`;
  document.body.appendChild(el);
  el.querySelector('#pmCancel').onclick=()=>el.remove();
  el.onclick=e=>{if(e.target===el)el.remove()};
  el.querySelector('#pmSave').onclick=()=>{
    const o={};el.querySelectorAll('input').forEach(i=>o[i.dataset.k]=i.value.trim());
    PLM=o;plSave();el.remove();renderPlan()}}
function resetPlan(){
  const c=$('#plClass').value,j=$('#plSubj').value;
  if(!c||!j||!confirm('កំណត់ផែនការ '+j+' ថ្នាក់ '+c+' ឡើងវិញ (ដូចទិន្នន័យមូលដ្ឋាន)?'))return;
  delete PLD[plKey(c,j)];plSave();renderPlan();plToast('បានកំណត់ផែនការឡើងវិញ')}
function renderPlan(){
  if(typeof curTab=='undefined'||curTab!=='pPlan')return;
  plPrepare();
  const c=$('#plClass').value,j=$('#plSubj').value,box=$('#plBox');
  if(!c||!j){box.innerHTML='<p class="empty">មិនទាន់មានសិស្ស ឬមុខវិជ្ជា</p>';return}
  const mx=(subsG(kOf(c)).find(x=>x[0]==j)||[0,50])[1],C=S.filter(s=>s.cls==c);
  const base=plDist(C,j,mx,plSrc($('#plBase').value));window.__plBase=base;
  const v=$('#plView').value,fem=C.filter(s=>s.sex=='ស្រី').length,m=plMeta();
  const qn={1:'ត្រីមាសទី១',2:'ត្រីមាសទី២',3:'ត្រីមាសទី៣',Y:'១ឆ្នាំ'}[v];
  const blocks=v=='Y'?[1,2,3].map(q=>plBlock(c,j,mx,C,PL_Q[q],base,'ត្រីមាសទី'+kh(q))).join(''):plBlock(c,j,mx,C,PL_Q[v],base,'');
  box.innerHTML=`<div class="paper-page book-page plan-page">
<div class="pl-top"><div class="pl-prov bk-l">មន្ទីរអប់រំ យុវជន និង កីឡាខេត្តកណ្ដាល<br>ការិយាល័យអប់រំ យុវជន និង កីឡាស្រុកកៀនស្វាយ<br>វិទ្យាល័យសាន់នីវូសំរោងធំ</div><div class="pl-king">ព្រះរាជាណាចក្រកម្ពុជា<br><span>ជាតិ សាសនា ព្រះមហាក្សត្រ</span><i></i></div><div class="pl-ph"></div></div>
<div class="doc-title"><h2>ផែនការបង្រៀនឆ្នាំសិក្សា ២០២៦-២០២៧</h2><h3>${qn} របស់គ្រូមុខវិជ្ជា ${esc(j)}</h3></div>
<table class="pl-info"><tr><th>ឈ្មោះសាលា</th><td>វិទ្យាល័យ សាន់នីវូសំរោងធំ</td><th>ថ្នាក់ទី</th><td>${kh(c)}</td></tr>
<tr><th>ឈ្មោះគ្រូ</th><td>${esc(m.t)}</td><th>លេខទូរស័ព្ទ</th><td>${esc(m.p)}</td></tr>
<tr><th>ឈ្មោះនាយករងបច្ចេកទេស</th><td>${esc(m.d)}</td><th>លេខទូរស័ព្ទ</th><td>${esc(m.dp)}</td></tr>
<tr><th>ចំនួនសិស្ស សរុប</th><td><b class="pk">${kh(C.length)}</b> នាក់ ស្រី <b class="pk">${kh(fem)}</b> នាក់</td><th>ពិន្ទុអតិបរមា</th><td>${kh(mx)} ពិន្ទុ</td></tr></table>
<div class="pl-lv"><b>កម្រិតពិន្ទុ៖</b>${plPts(mx)}</div>
${blocks}
<div class="pl-date">ធ្វើនៅសំរោងធំ ថ្ងៃទី.......ខែ.......ឆ្នាំ........ ។</div>
<div class="pl-sign"><div><b>បានឃើញ និងឯកភាព</b><br>នាយក/នាយករង</div><div><b>បានពិនិត្យត្រឹមត្រូវ</b><br>ប្រធានក្រុមបច្ចេកទេស${m.h?`<div class="nm">${esc(m.h)}</div>`:''}</div><div><b>រៀបចំដោយគ្រូមុខវិជ្ជា</b><div class="nm">${esc(m.t)}</div></div></div></div>`}

// ===== ឈ្មោះឯកសារ PDF ពេលបោះពុម្ព (ប្រើ document.title) =====
const BASE_TITLE=document.title;
const PRINT_NAME={pCard:'ប័ណ្ណពិន្ទុសិស្ស',pPeriod:'លទ្ធផលមាស-ឆ្នាំ',officialSection:'តារាង A4',pBook:'សៀវភៅពិន្ទុ',pHon:'តារាងកិត្តិយស',pAbs:'បញ្ជីអវត្តមាន',pCert:'ប័ណ្ណសរសើរ',pNum:'ចំនួនសិស្សតាមពិន្ទុ',pPlan:'ផែនការបង្រៀន'};
function printTitle(){
  const t=typeof curTab=='undefined'?'':curTab,p=[PRINT_NAME[t]||'ប្រព័ន្ធគ្រប់គ្រងសិស្ស'];
  const v=id=>{const e=document.getElementById(id);return e&&e.value&&e.value!='ALL'?e.value:''};
  const add=x=>{if(x)p.push(x)};
  if(t=='pNum'){add(v('nmClass')||'គ្រប់ថ្នាក់');add({year:'ឆ្នាំ',s1:'ឆមាស1',s2:'ឆមាស2',month:'ខែ'+(MN[(+mo()||1)-1]||'')}[v('nmType')])}
  else if(t=='pPlan'){add(v('plClass'));add(v('plSubj'));const o=document.getElementById('plView');add(o&&o.selectedOptions[0]?o.selectedOptions[0].textContent.replace(/\s*\(.*\)/,''):'')}
  else{add(v('filterClass'));if(['pBook','pAbs','pCard','pPeriod','officialSection'].includes(t)&&mo())add('ខែ'+MN[(+mo())-1])}
  return p.join(' - ').replace(/[\\\/:*?"<>|]/g,'-')}
window.addEventListener('beforeprint',()=>{document.title=printTitle()});
window.addEventListener('afterprint',()=>{document.title=BASE_TITLE});


// ===== ការកំណត់ដែលរក្សាក្នុង Supabase (តារាង app_settings) =====
async function pushSetting(key,value){
  try{
    const {error}=await _supabase.from('app_settings').upsert({key,value,updated_at:new Date().toISOString()},{onConflict:'key'});
    if(error)throw error;
  }catch(e){console.warn('app_settings save failed (សូមដំណើរការ settings-table.sql)',e);if(typeof plToast=='function')plToast('រក្សាទុកក្នុង Supabase មិនបាន៖ រក្សាក្នុងឧបករណ៍នេះសិន')}}
async function loadSettings(){
  try{
    const {data,error}=await _supabase.from('app_settings').select('key,value');
    if(error)throw error;
    const have={};(data||[]).forEach(r=>{have[r.key]=1;
      if(r.key=='hrMap')HRMAP=r.value||{};
      else if(r.key=='planData'){PLD=r.value||{};Object.keys(PLD).forEach(k=>{if(PLD[k]==null)delete PLD[k]});plSnap()}
      else if(r.key=='planMeta')PLM=r.value||{}});
    try{localStorage.setItem('hrMap',JSON.stringify(HRMAP));localStorage.setItem('planData',JSON.stringify(PLD));localStorage.setItem('planMeta',JSON.stringify(PLM))}catch(e){}
    const mine={hrMap:HRMAP,planData:PLD,planMeta:PLM};
    if(isAdmin())for(const k in mine){if(!have[k]&&Object.keys(mine[k]).length)await pushSetting(k,mine[k])}
    renderCert();renderNum();renderPlan();
  }catch(e){console.warn('app_settings load failed',e)}}


// ===== សិទ្ធគ្រូតាមតួនាទី (admin / homeroom / subject) =====
// ចំណាំ: ការលាក់ប៊ូតុងគ្រាន់តែជួយអ្នកប្រើ។ ការការពារពិតប្រាកដគឺ RLS + trigger ក្នុង Supabase (teacher-roles.sql)
var PERM=null,PLS={},_pdT=0,_pdS=0,US=[],usEditing=null,_idleT=null,_idleOn=false,_idleLast=0,IDLE_MIN=30;
const ROLE_KH={admin:'អ្នកគ្រប់គ្រង',teacher:'គ្រូ'};
function normPerm(d){      // ទទួលទាំងទម្រង់ចាស់ (homeroom/subject) និងថ្មី
  d=Object.assign({},d);d.homeroom=d.homeroom||[];d.teach=d.teach||[];
  if(d.role=='homeroom'){d.homeroom=d.classes||[];d.role='teacher'}
  else if(d.role=='subject'){d.teach=[{classes:d.classes||[],subjects:d.subjects||[]}];d.role='teacher'}
  return d}
function isAdmin(){return !PERM||PERM.role=='admin'}
function isRestricted(){return !!PERM&&PERM.role!='admin'}
function myClasses(){const s=new Set(PERM.homeroom||[]);(PERM.teach||[]).forEach(e=>(e.classes||[]).forEach(c=>s.add(c)));return s}
function clsList(){return isRestricted()?CLASSES.filter(c=>myClasses().has(c)):CLASSES}
function canSub(j,c){return !PERM||PERM.role=='admin'||(PERM.homeroom||[]).includes(c)||(PERM.teach||[]).some(e=>(e.classes||[]).includes(c)&&(e.subjects||[]).includes(j))}
function canAtt(c){return !PERM||PERM.role=='admin'||(c===undefined?(PERM.homeroom||[]).length>0:(PERM.homeroom||[]).includes(c))}
function roleText(p){
  if(p.role=='admin')return 'អ្នកគ្រប់គ្រង';
  const a=[];if((p.homeroom||[]).length)a.push('បន្ទុកថ្នាក់');if((p.teach||[]).length)a.push('គ្រូមុខវិជ្ជា');return a.join(' + ')||'គ្រូ'}
function permDenied(e){
  const n=Date.now();
  if(n-_pdT>3000){_pdT=n;plToast('គ្មានសិទ្ធកែទិន្នន័យនេះ — ការកែមិនត្រូវបានរក្សាទុកទេ')}
  if(e&&e.code&&n-_pdS>5000){_pdS=n;syncFromSupabase()}}

async function loadPerms(){
  let user=null;
  try{
    user=(await _supabase.auth.getUser()).data.user;
    const {data,error}=await _supabase.from('user_perms').select('*').eq('user_id',user.id).maybeSingle();
    if(error){
      if(['42P01','PGRST205','PGRST200'].includes(error.code)||/user_perms/.test(error.message||'')){
        console.warn('user_perms មិនទាន់មាន — ដំណើរការ teacher-roles.sql',error);
        PERM={role:'admin',legacy:true,homeroom:[],teach:[],email:user.email};return true}
      throw error}
    if(!data||!data.active){if(typeof stuEnter=='function'&&await stuEnter(user))return false;throw new Error('no-perm')}
    PERM=normPerm(data);return true;
  }catch(e){
    PERM=null;$('#npMail').textContent=(user&&user.email)||'';
    document.querySelector('.app').hidden=true;$('#noPerm').hidden=false;return false}}

function applyPerms(){
  const r=PERM.role;document.body.dataset.role=r;
  const hide=[];if(r!='admin')hide.push('pStu');if(!canAtt())hide.push('pAt','pAbs');
  $('#navUsers').hidden=!(r=='admin'&&!PERM.legacy);
  $('#navDocs').hidden=!!PERM.legacy;$('#navSP').hidden=!(r=='admin'&&!PERM.legacy);
  document.querySelectorAll('#tabs button').forEach(b=>{if(hide.includes(b.dataset.t))b.hidden=true});
  $('#whoAmI').textContent=PERM.legacy?'':((PERM.full_name||PERM.email||'')+' · '+roleText(PERM));
  if(isRestricted()){
    S=[];SC={};AT={};saveLocal();            // លុបទិន្នន័យចាស់ក្នុង browser (ក្រែងមាន admin ធ្លាប់ប្រើ)
    const o=clsList().map(c=>`<option>${c}</option>`).join('');
    $('#filterClass').innerHTML='<option value="ALL">ថ្នាក់ទាំងអស់របស់ខ្ញុំ</option>'+o;$('#filterClass').value='ALL';if(clsList()[0])lv=kOf(clsList()[0])}
  if(hide.includes(curTab))showTab('pDash');else render()}

// ----- ចាកចេញស្វ័យប្រវត្តិពេលមិនប្រើ -----
function idleReset(){
  const n=Date.now();if(n-_idleLast<2000)return;_idleLast=n;
  clearTimeout(_idleT);_idleT=setTimeout(()=>{try{sessionStorage.setItem('idleOut','1')}catch(e){}logout()},IDLE_MIN*60000)}
function idleStart(){
  if(_idleOn)return;_idleOn=true;
  ['click','keydown','mousemove','touchstart','scroll'].forEach(ev=>window.addEventListener(ev,idleReset,{passive:true}));
  _idleLast=0;idleReset()}
try{if(sessionStorage.getItem('idleOut')){sessionStorage.removeItem('idleOut');setTimeout(()=>{const e=document.getElementById('lgErr');if(e)e.textContent='បានចាកចេញស្វ័យប្រវត្តិ ព្រោះមិនបានប្រើអស់ '+IDLE_MIN+' នាទី'},0)}}catch(e){}

// ----- ផែនការបង្រៀន: បញ្ចូល (merge) តែជួរដែលបានកែ ដើម្បីកុំលុបផែនការគ្រូផ្សេង -----
function plSnap(){PLS={};for(const k in PLD)PLS[k]=JSON.stringify(PLD[k])}
async function pushPlan(){
  const patch={};
  for(const k in PLD)if(JSON.stringify(PLD[k])!==PLS[k])patch[k]=PLD[k];
  for(const k in PLS)if(!(k in PLD))patch[k]=null;
  if(!Object.keys(patch).length)return;
  try{
    let {error}=await _supabase.rpc('merge_setting',{p_key:'planData',p_patch:patch});
    if(error&&PERM&&PERM.legacy)error=(await _supabase.from('app_settings').upsert({key:'planData',value:PLD,updated_at:new Date().toISOString()},{onConflict:'key'})).error;
    if(error)throw error;plSnap();
  }catch(e){console.warn('plan save failed',e);plToast('រក្សាទុកផែនការក្នុង Supabase មិនបាន៖ រក្សាក្នុងឧបករណ៍នេះសិន')}}

// ----- tab គ្រប់គ្រងគ្រូ (admin) -----
function allSubjNames(){const seen=new Set(),L=[];[OFF,SUBJ].forEach(M=>Object.values(M).forEach(a=>(a||[]).forEach(x=>{if(!seen.has(x[0])){seen.add(x[0]);L.push(x[0])}})));return L}
var USF=null,USUBJ=[];
function usForm(u){
  usEditing=u?u.user_id:null;
  const d=u?normPerm(u):{role:'teacher',homeroom:[],teach:[],active:true,email:'',full_name:''};
  USF={email:d.email||'',name:d.full_name||'',admin:d.role=='admin',active:d.active!==false,homeroom:[...(d.homeroom||[])],
       teach:(d.teach||[]).map(e=>({classes:[...(e.classes||[])],subjects:[...(e.subjects||[])]})),edit:!!u};
  usDraw()}
function usSync(){const e=$('#usEmail');if(!e)return;USF.email=e.value.trim();USF.name=$('#usName').value;USF.active=$('#usActive').checked;USF.admin=$('#usAdm').checked}
function usTog(w,i,v){usSync();
  const t=(arr,x)=>{const k=arr.indexOf(x);k<0?arr.push(x):arr.splice(k,1)};
  if(w=='hr')t(USF.homeroom,CLASSES[v]);else if(w=='tc')t(USF.teach[i].classes,CLASSES[v]);else if(w=='ts')t(USF.teach[i].subjects,USUBJ[v]);
  usDraw()}
function usAddT(){usSync();USF.teach.push({classes:[],subjects:[]});usDraw()}
function usRmT(i){usSync();USF.teach.splice(i,1);usDraw()}
function usDraw(){
  USUBJ=allSubjNames();
  const F=USF,chip=(on,h,t)=>`<button type="button" class="us-b ${on?'on':''}" onclick="${h}">${esc(t)}</button>`;
  const teach=F.teach.map((e,i)=>`<div class="us-teach"><div class="us-th"><b>មុខវិជ្ជាបង្រៀន #${i+1}</b><button type="button" class="btn ghost" onclick="usRmT(${i})">លុបជួរនេះ</button></div>
    <div class="us-lab">ថ្នាក់</div><div class="us-chips">${CLASSES.map((c,k)=>chip(e.classes.includes(c),`usTog('tc',${i},${k})`,c)).join('')}</div>
    <div class="us-lab">មុខវិជ្ជា</div><div class="us-chips">${USUBJ.map((c,k)=>chip(e.subjects.includes(c),`usTog('ts',${i},${k})`,c)).join('')}</div></div>`).join('');
  $('#usForm').innerHTML=`<div class="lhead"><h2>${F.edit?'កែសិទ្ធគ្រូ':'បន្ថែមគ្រូ'}</h2></div>
  <div class="us-grid">
    <label>អ៊ីមែល (ដូចក្នុង Authentication)<input id="usEmail" type="email" value="${esc(F.email)}" ${F.edit?'readonly':''} placeholder="teacher@example.com"></label>
    <label>ឈ្មោះគ្រូ<input id="usName" value="${esc(F.name)}" placeholder="ឈ្មោះពេញ"></label>
    <label class="us-act"><input type="checkbox" id="usActive" ${F.active?'checked':''}> អាចចូលប្រើបាន</label>
    <label class="us-act"><input type="checkbox" id="usAdm" ${F.admin?'checked':''} onchange="usSync();usDraw()"> អ្នកគ្រប់គ្រង (admin)</label>
  </div>`+(F.admin?`<p class="us-hint">អ្នកគ្រប់គ្រង៖ ធ្វើបានគ្រប់យ៉ាង រួមទាំងគ្រប់គ្រងគ្រូ។ មិនបាច់ជ្រើសថ្នាក់ ឬមុខវិជ្ជាទេ។</p>`:`
  <div class="us-sec"><b>1. គ្រូបន្ទុកថ្នាក់ <small>(វាយពិន្ទុគ្រប់មុខវិជ្ជា + កត់វត្តមាន)</small></b>
    <div class="us-chips">${CLASSES.map((c,k)=>chip(F.homeroom.includes(c),`usTog('hr',0,${k})`,c)).join('')}</div></div>
  <div class="us-sec"><b>2. គ្រូមុខវិជ្ជា <small>(វាយបានតែមុខវិជ្ជាក្នុងថ្នាក់ដែលជ្រើស · អាចបន្ថែមច្រើនជួរ)</small></b>${teach}
    <button type="button" class="btn ghost" onclick="usAddT()">+ បន្ថែមមុខវិជ្ជាបង្រៀន</button></div>
  <p class="us-hint">គ្រូម្នាក់អាចមានទាំង «1» និង «2» ក្នុងពេលតែមួយ។ ឧ. បន្ទុកថ្នាក់ 12A ហើយបង្រៀនគណិតវិទ្យា 11A, 11B។</p>`)+`
  <div class="tools"><button class="btn" onclick="usSave()">រក្សាទុក</button><button class="btn ghost" onclick="usForm()">សម្អាត / បន្ថែមថ្មី</button></div>`}
async function renderUsers(){
  if(!isAdmin())return;
  if(PERM&&PERM.legacy){$('#usForm').innerHTML='<p class="empty">សូមដំណើរការ <b>teacher-roles.sql</b> និង <b>teacher-roles-v2.sql</b> ក្នុង Supabase ជាមុន រួច refresh ទំព័រ។</p>';$('#usBody').innerHTML='';return}
  if(!USF)usForm();
  const {data,error}=await _supabase.from('user_perms').select('*').order('role').order('email');
  if(error){$('#usBody').innerHTML='<tr><td colspan="6" class="empty">អានបញ្ជីមិនបាន</td></tr>';return}
  US=(data||[]).map(normPerm).map((u,i)=>Object.assign(u,{user_id:data[i].user_id}));
  const det=u=>{if(u.role=='admin')return 'គ្រប់យ៉ាង';const a=[];
    if(u.homeroom.length)a.push('<div><b>បន្ទុកថ្នាក់៖</b> '+esc(u.homeroom.join(', '))+'</div>');
    u.teach.forEach(e=>a.push('<div><b>បង្រៀន '+esc((e.classes||[]).join(', '))+'៖</b> '+esc((e.subjects||[]).join(', '))+'</div>'));
    return a.join('')||'—'};
  const pill=u=>u.role=='admin'?'<span class="role-pill r-admin">អ្នកគ្រប់គ្រង</span>':(u.homeroom.length?'<span class="role-pill r-homeroom">បន្ទុកថ្នាក់</span> ':'')+(u.teach.length?'<span class="role-pill r-subject">គ្រូមុខវិជ្ជា</span>':'');
  $('#usBody').innerHTML=US.length?US.map((u,i)=>`<tr><td>${i+1}</td><td><b>${esc(u.full_name||'—')}</b><br><small>${esc(u.email)}</small></td><td>${pill(u)}</td><td class="us-det">${det(u)}</td><td>${u.active?'<span class="st-on">ប្រើបាន</span>':'<span class="st-off">បានបិទ</span>'}</td><td class="us-act-c"><button class="btn ghost" onclick="usEdit(${i})">កែ</button> <button class="btn ghost" onclick="usDel(${i})" title="ដកសិទ្ធ តែទុកគណនី">ដកសិទ្ធ</button> <button class="btn ghost" onclick="usDelAcc(${i})" title="លុបគណនីទាំងស្រុង">លុបគណនី</button></td></tr>`).join(''):'<tr><td colspan="6" class="empty">មិនទាន់មានគ្រូ</td></tr>'}
function usEdit(i){usForm(US[i]);$('#usForm').scrollIntoView({behavior:'smooth',block:'center'})}
async function usSave(){
  usSync();const F=USF;
  if(!F.email)return plToast('សូមបញ្ចូលអ៊ីមែល');
  const teach=F.teach.filter(e=>e.classes.length||e.subjects.length);
  if(!F.admin){
    if(teach.some(e=>!e.classes.length||!e.subjects.length))return plToast('ជួរមុខវិជ្ជាបង្រៀននីមួយៗត្រូវមានទាំងថ្នាក់ និងមុខវិជ្ជា');
    if(!F.homeroom.length&&!teach.length)return plToast('សូមកំណត់យ៉ាងហោចណាស់ 1 សិទ្ធ (បន្ទុកថ្នាក់ ឬមុខវិជ្ជា)')}
  const {error}=await _supabase.rpc('admin_set_perm',{p_email:F.email,p_name:F.name.trim(),p_admin:F.admin,
    p_homeroom:F.admin?[]:F.homeroom,p_teach:F.admin?[]:teach,p_active:F.active});
  if(error)return alert('រក្សាទុកមិនបាន៖ '+error.message);
  plToast('បានរក្សាទុកសិទ្ធ');usForm();renderUsers()}
async function usDel(i){
  const u=US[i];if(!u||!confirm('លុបសិទ្ធរបស់ '+(u.full_name||u.email)+'? (គណនីនឹងចូលមើលអ្វីមិនបាន។ ដើម្បីលុបគណនីទាំងស្រុងសូមលុបក្នុង Authentication)'))return;
  const {error}=await _supabase.rpc('admin_delete_perm',{p_user:u.user_id});
  if(error)return alert('លុបមិនបាន៖ '+error.message);
  plToast('បានលុបសិទ្ធ');renderUsers()}


// ----- កំណត់ / ប្តូរពាក្យសម្ងាត់ ដោយគ្រូខ្លួនឯង -----
function showPw(mode){
  PW_MODE=mode;$('#pwScreen').hidden=false;$('#pwErr').textContent='';$('#pwNew').value='';$('#pwNew2').value='';
  $('#pwTitle').textContent=mode=='set'?'កំណត់ពាក្យសម្ងាត់របស់អ្នក':'ប្តូរពាក្យសម្ងាត់';
  $('#pwDesc').textContent=mode=='set'?'សូមបង្កើតពាក្យសម្ងាត់ថ្មីសម្រាប់គណនីរបស់អ្នក។ មានតែអ្នកម្នាក់ទេដែលដឹងវា។':'បញ្ចូលពាក្យសម្ងាត់ថ្មី។';
  $('#pwCancel').hidden=mode=='set';$('#pwNew').focus()}
$('#pwForm').addEventListener('submit',async e=>{
  e.preventDefault();const a=$('#pwNew').value,b=$('#pwNew2').value,er=$('#pwErr');er.textContent='';
  if(a.length<10||!/[A-Za-z]/.test(a)||!/\d/.test(a))return er.textContent='ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច 10 តួ ហើយមានទាំងអក្សរ និងលេខ';
  if(a!==b)return er.textContent='ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នា';
  $('#pwBtn').disabled=true;
  const {error}=await _supabase.auth.updateUser({password:a});
  $('#pwBtn').disabled=false;
  if(error)return er.textContent='រក្សាទុកមិនបាន៖ '+error.message;
  const wasSet=PW_MODE=='set';NEEDPW=null;try{history.replaceState(null,'',location.pathname)}catch(x){}
  $('#pwScreen').hidden=true;
  if(wasSet){startApp()}else{plToast('បានប្តូរពាក្យសម្ងាត់ហើយ')}});
$('#pwCancel').onclick=()=>{$('#pwScreen').hidden=true};
$('#lgForgot').addEventListener('click',async()=>{
  const em=$('#lgEmail').value.trim(),er=$('#lgErr');
  if(!em){er.textContent='សូមបញ្ចូលអ៊ីមែលរបស់អ្នកជាមុន រួចចុច «ភ្លេចពាក្យសម្ងាត់»';return}
  const {error}=await _supabase.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname});
  er.textContent=error?'ផ្ញើមិនបាន៖ '+error.message:'បើអ៊ីមែលនេះមានក្នុងប្រព័ន្ធ លីងកំណត់ពាក្យសម្ងាត់នឹងត្រូវផ្ញើទៅអ៊ីមែលនោះ (ពិនិត្យក្នុង Spam ផង)។'});
async function usDelAcc(i){
  const u=US[i];if(!u)return;
  if(!confirm('លុបគណនី '+(u.full_name||u.email)+' ចេញពីប្រព័ន្ធទាំងស្រុង? គាត់នឹងចូលមិនបានទៀតទេ និងមិនអាចត្រឡប់វិញបានទេ។'))return;
  const {error}=await _supabase.rpc('admin_delete_user',{p_user:u.user_id});
  if(error)return alert('លុបមិនបាន៖ '+error.message);
  plToast('បានលុបគណនី');renderUsers()}


// ===== នាំចូលសិស្ស/ពិន្ទុពី Excel (Copy → Paste) =====
var IM=null;
const nz=t=>String(t==null?'':t).replace(/[\s\u200b\u200c\u200d\u00a0]+/g,'');
const khNum=t=>String(t).replace(/[០-៩]/g,d=>'០១២៣៤៥៦៧៨៩'.indexOf(d)).replace(',','.');
function imParse(txt){
  const rows=txt.split(/\r?\n/).map(l=>l.split('\t').map(c=>c.trim().replace(/^"(.*)"$/,'$1'))).filter(r=>r.some(c=>c!==''));
  const isSex=c=>['ប្រុស','ស្រី','ប','ស'].includes(c);
  const sx=r=>{for(let i=0;i<=3&&i<r.length;i++)if(isSex(r[i])&&i>0)return i;return -1};
  const first=rows.findIndex(r=>sx(r)>0);
  if(first<0)return{data:[],hdr:[],sx:-1,w:0};
  const S0=sx(rows[first]);let hdr=[];
  for(let i=first-1;i>=0;i--){const r=rows[i];if(sx(r)<0&&r.filter(c=>c!=='').length>=3){hdr=r;break}}
  const data=rows.slice(first).filter(r=>sx(r)==S0).map(r=>{
    const nm=r.slice(0,S0).filter((c,i)=>c!==''&&!(i==0&&/^\d+$/.test(c))).join(' ');
    const sex=['ប្រុស','ប'].includes(r[S0])?'ប្រុស':'ស្រី';
    return{name:nm,sex,cells:r.slice(S0+1)}});
  const w=Math.max(0,...data.map(d=>d.cells.length),hdr.length-S0-1);
  return{data,hdr:hdr.slice(S0+1),sx:S0,w};
}
const IM_ALIAS={'អង់គ្លេស':'ភាសាបរទេស','ភាសាអង់គ្លេស':'ភាសាបរទេស','បរទេស':'ភាសាបរទេស','ផែនដីវិទ្យា':'ផែនដី និងបរិស្ថានវិទ្យា','ផែនដី':'ផែនដី និងបរិស្ថានវិទ្យា','សីលធម៌':'សីលធម៌-ពលរដ្ឋវិជ្ជា','ពលរដ្ឋវិជ្ជា':'សីលធម៌-ពលរដ្ឋវិជ្ជា','សេដ្ធកិច្ច':'សេដ្ឋកិច្ច','សេដ្ឋកិច្ច':'សេដ្ឋកិច្ច','អប់រំកាយ':'អប់រំកាយ កីឡា និងសុខភាព','កីឡា':'អប់រំកាយ កីឡា និងសុខភាព','អក្សរសាស្ត្រ':'អក្សរសាស្ត្រខ្មែរ','អក្សរខ្មែរ':'អក្សរសាស្ត្រខ្មែរ','ខ្មែរ':'អក្សរសាស្ត្រខ្មែរ'};
function imGuess(h,k,L,hasHdr){
  const n0=nz(h),n=n0.replace(/\(.*\)|\/\d+.*$/g,'');   // ដកផ្នែក (150) ឬ /150 ចេញ
  if(hasHdr){
    if(!n)return '';
    const al=IM_ALIAS[n];if(al){const t=L.find(x=>nz(x[0])==nz(al));if(t)return t[0]}
    let f=L.find(x=>nz(x[0])==n)||L.find(x=>n.length>=3&&(nz(x[0]).includes(n)||n.includes(nz(x[0]))))||L.find(x=>n.length>=4&&nz(x[0]).slice(0,4)==n.slice(0,4));
    return f?f[0]:''}
  return L[k]?L[k][0]:''}
function openImport(createDefault){
  document.getElementById('imModal')?.remove();
  const opts=clsList(),cur=($('#scClass')&&$('#scClass').value!='ALL'&&opts.includes($('#scClass').value))?$('#scClass').value:(cls()!='ALL'&&opts.includes(cls())?cls():opts[0]);
  IM={cls:cur,month:mo(),text:'',P:{data:[],hdr:[],sx:-1,w:0},map:[],create:!!createDefault&&isAdmin()};
  const m=document.createElement('div');m.id='imModal';m.className='hr-modal';
  m.innerHTML=`<div class="hr-box im-box"><h3>នាំចូលពី Excel</h3>
  <p>ក្នុង Excel ជ្រើសជួរសិស្សទាំងអស់ (អាចរួមទាំងជួរក្បាលតារាង) ចុច <b>Ctrl+C</b> រួចចុចក្នុងប្រអប់ខាងក្រោម ហើយ <b>Ctrl+V</b>។ ជួរត្រូវមាន ឈ្មោះ និង ភេទ ដូចតារាងពិន្ទុប្រចាំខែ។</p>
  <div class="im-row"><label>ថ្នាក់<select id="imCls">${(isAdmin()?CLASSES:opts).map(c=>`<option ${c==IM.cls?'selected':''}>${c}</option>`).join('')}</select></label>
  <label>ខែ<select id="imMo">${MN.map((n,i)=>{const v=String(i+1).padStart(2,'0');return`<option value="${v}" ${v==IM.month?'selected':''}>${n}</option>`}).join('')}</select></label>
  ${isAdmin()?`<label class="im-ck"><input type="checkbox" id="imCreate" ${IM.create?'checked':''}> បង្កើតសិស្សថ្មី បើរកមិនឃើញក្នុងថ្នាក់</label>`:''}</div>
  <textarea id="imTxt" placeholder="បិទភ្ជាប់ (Ctrl+V) នៅទីនេះ…"></textarea>
  <div id="imOut"></div>
  <div class="hr-act"><button class="btn ghost" id="imCancel">បោះបង់</button><button class="btn" id="imGo" disabled>នាំចូល</button></div></div>`;
  document.body.appendChild(m);
  const rebuild=()=>{IM.P=imParse(IM.text);const L=subsG(kOf(IM.cls)),hasH=IM.P.hdr.some(c=>nz(c));IM.map=Array.from({length:IM.P.w},(_,k)=>imGuess(IM.P.hdr[k]||'',k,L,hasH));imRender()};
  $('#imTxt').addEventListener('input',e=>{IM.text=e.target.value;rebuild()});
  $('#imCls').onchange=e=>{IM.cls=e.target.value;rebuild()};
  $('#imMo').onchange=e=>{IM.month=e.target.value;imRender()};
  if($('#imCreate'))$('#imCreate').onchange=e=>{IM.create=e.target.checked;imRender()};
  $('#imCancel').onclick=()=>m.remove();$('#imGo').onclick=imApply;
}
function imCalc(){
  const L=subsG(kOf(IM.cls)),max=Object.fromEntries(L),stu=S.filter(s=>s.cls==IM.cls),by=new Map();
  stu.forEach(s=>{by.set(nz(s.name),s);const p=s.name.trim().split(/\s+/);if(p.length==2)by.set(nz(p[1]+p[0]),by.get(nz(p[1]+p[0]))||s)});
  const out=[];let ok=0,miss=0,bad=0,cells=0;
  IM.P.data.forEach(d=>{
    const s=by.get(nz(d.name)),vals={},errs=[];
    IM.map.forEach((j,k)=>{const raw=nz(d.cells[k]);if(!j||raw==='')return;
      const v=parseFloat(khNum(raw));
      if(isNaN(v)||!/^[\d.]+$/.test(khNum(raw))){errs.push(j+': «'+d.cells[k]+'»មិនមែនលេខ');return}
      if(v<0||v>max[j]){errs.push(j+': '+v+' លើសអតិបរមា '+max[j]);return}
      if(!canSub(j,IM.cls)){errs.push(j+': គ្មានសិទ្ធ');return}
      vals[j]=Math.round(v*10)/10;cells++});
    if(s)ok++;else if(IM.create)miss++;else{miss++}
    if(errs.length)bad++;
    out.push({d,s,vals,errs})});
  return{out,ok,miss,bad,cells,L}}
function imRender(){
  const el=$('#imOut');if(!el)return;
  const P=IM.P;
  if(!P.data.length){el.innerHTML=IM.text.trim()?'<p class="im-warn">រកមិនឃើញជួរសិស្ស (ត្រូវមានជួរ ឈ្មោះ + ភេទ ប្រុស/ស្រី)។ សូមពិនិត្យថាបាន copy ត្រឹមត្រូវ។</p>':'';$('#imGo').disabled=true;return}
  const C=imCalc(),L=C.L,hasH=P.hdr.some(c=>nz(c));
  const sel=P.w?`<div class="im-map"><b>ផ្គូផ្គងជួរឈរ ↔ មុខវិជ្ជា</b> <small>${hasH?'(ទាយតាមក្បាលតារាង — អាចកែបាន)':'(គ្មានក្បាលតារាង — ទាយតាមលំដាប់ — សូមពិនិត្យ)'}</small><div class="im-cols">${IM.map.map((j,k)=>`<label><span>${esc(P.hdr[k]||('ជួរ '+(k+1)))}</span><select onchange="IM.map[${k}]=this.value;imRender()"><option value="">— មិននាំចូល —</option>${L.map(x=>`<option value="${esc(x[0])}" ${x[0]==j?'selected':''} ${canSub(x[0],IM.cls)?'':'disabled'}>${esc(x[0])} (/${x[1]})${canSub(x[0],IM.cls)?'':' ✕សិទ្ធ'}</option>`).join('')}</select></label>`).join('')}</div></div>`:'';
  const dup=IM.map.filter(x=>x).length!=new Set(IM.map.filter(x=>x)).size;
  const bads=C.out.filter(r=>r.errs.length).slice(0,6).map(r=>`<li>${esc(r.d.name)}៖ ${esc(r.errs.join('; '))}</li>`).join('');
  const prev=C.out.slice(0,6).map(r=>`<tr class="${r.s?'':'im-no'}"><td>${esc(r.d.name)}</td><td>${r.s?'✓ ត្រូវគ្នា':(IM.create?'+ បង្កើតថ្មី':'✗ រកមិនឃើញ')}</td><td>${Object.entries(r.vals).map(([j,v])=>esc(j)+'='+v).join(' · ')||'—'}</td></tr>`).join('');
  el.innerHTML=`${sel}${dup?'<p class="im-warn">មានមុខវិជ្ជាជ្រើសស្ទួនលើច្រើនជួរឈរ សូមកែ។</p>':''}
  <div class="im-sum"><span class="chip">${P.data.length} ជួរសិស្ស</span><span class="chip">ត្រូវគ្នា ${C.ok}</span><span class="chip ${C.miss?'im-bad':''}">${IM.create?'បង្កើតថ្មី':'រកមិនឃើញ'} ${C.miss}</span><span class="chip">ពិន្ទុត្រឹមត្រូវ ${C.cells}</span><span class="chip ${C.bad?'im-bad':''}">កំហុស ${C.bad} ជួរ</span></div>
  ${bads?`<ul class="im-errs">${bads}</ul>`:''}
  <div class="tw"><table class="std-table im-prev"><thead><tr><th>ឈ្មោះ</th><th>ស្ថានភាព</th><th>ពិន្ទុដែលនឹងរក្សាទុក</th></tr></thead><tbody>${prev}</tbody></table></div>`;
  $('#imGo').disabled=dup||!(C.cells||(IM.create&&C.miss));
  $('#imGo').textContent='នាំចូល ('+C.cells+' ពិន្ទុ'+(IM.create&&C.miss?' + '+C.miss+' សិស្សថ្មី':'')+')'}
async function imApply(){
  const C=imCalc(),m=IM.month,btn=$('#imGo');btn.disabled=true;
  try{
    if(IM.create&&isAdmin()){
      for(const r of C.out){if(r.s)continue;
        const id=S.length?Math.max(...S.map(s=>s.id))+1:1;
        const s={id,name:r.d.name.trim(),sex:r.d.sex,cls:IM.cls};S.push(s);r.s=s;await save('student_add',id)}}
    const rows=[];
    C.out.forEach(r=>{if(!r.s||!Object.keys(r.vals).length)return;
      const o=((SC[r.s.id]??={})[m]??={});Object.assign(o,r.vals);
      rows.push({student_id:r.s.id,month:m,scores:o})});
    saveLocal();
    if(rows.length){const {error}=await _supabase.from('scores_data').upsert(rows,{onConflict:'student_id,month'});if(error)permDenied(error)}
    document.getElementById('imModal')?.remove();
    $('#selMonth').value=m;monthPicked=true;render();
    plToast('នាំចូលរួចរាល់៖ '+C.cells+' ពិន្ទុ'+(rows.length?' ('+rows.length+' សិស្ស)':''));
  }catch(e){console.warn(e);btn.disabled=false;plToast('នាំចូលមិនបាន សូមព្យាយាមម្ដងទៀត')}}


/* ===== ឯកសាររដ្ឋបាល ===== */
const DOC_CATS=['លិខិតចូល','លិខិតចេញ','សេចក្តីជូនដំណឹង','សេចក្តីសម្រេច / ដីកា','របាយការណ៍','ផែនការ','ទម្រង់ / ឯកសារគំរូ','ផ្សេងៗ'];
const DOC_EXT={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation'};
let DOCS=[],DOC_INIT=false;
const docSize=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const docDate=d=>{if(!d)return '';const[p,m,y]=[d.slice(8,10),d.slice(5,7),d.slice(0,4)];return p+'/'+m+'/'+y};
function docInit(){
  if(DOC_INIT)return;DOC_INIT=true;
  const opt=DOC_CATS.map(c=>`<option>${c}</option>`).join('');
  $('#dcCat').innerHTML=opt;$('#dcFCat').innerHTML='<option value="">គ្រប់ប្រភេទ</option>'+opt}
async function renderDocs(){
  docInit();
  const {data,error}=await _supabase.from('admin_docs').select('*').order('doc_date',{ascending:false,nullsFirst:false}).order('created_at',{ascending:false});
  if(error){$('#dcBody').innerHTML='<tr><td colspan="7" class="empty">អានបញ្ជីមិនបាន។ សូមដំណើរការ <b>admin-docs.sql</b> ក្នុង Supabase ជាមុន។</td></tr>';return}
  DOCS=data||[];drawDocs()}
function drawDocs(){
  const q=($('#dcQ').value||'').trim().toLowerCase(),fc=$('#dcFCat').value,adm=isAdmin();
  const L=DOCS.filter(d=>(!fc||d.category==fc)&&(!q||[d.title,d.doc_no,d.from_to,d.note,d.file_name].join(' ').toLowerCase().includes(q)));
  $('#dcCount').textContent=L.length+' ឯកសារ';
  $('#dcBody').innerHTML=L.length?L.map((d,i)=>`<tr><td>${i+1}</td>
    <td class="dc-t"><b>${esc(d.title)}</b><small>${esc(d.file_name||'')}${d.size?' · '+docSize(d.size):''}${d.note?'<br>'+esc(d.note):''}</small></td>
    <td>${esc(d.category||'')}</td><td>${esc(d.doc_no||'')}</td><td>${docDate(d.doc_date)}</td><td>${esc(d.from_to||'')}</td>
    <td class="dc-act"><button class="btn sm" onclick="docOpen('${d.id}',0)">បើក</button><button class="btn ghost sm" onclick="docOpen('${d.id}',1)">ទាញយក</button>
    ${adm?`<span class="adm-only"><button class="dc-vis ${d.visibility=='all'?'on':''}" onclick="docVis('${d.id}')" title="ប្តូរអ្នកមើលបាន">${d.visibility=='all'?'គ្រូទាំងអស់':'Admin ប៉ុណ្ណោះ'}</button><button class="btn ghost sm dc-del" onclick="docDel('${d.id}')">លុប</button></span>`:''}</td></tr>`).join(''):'<tr><td colspan="7" class="empty">មិនមានឯកសារ</td></tr>'}
async function docOpen(id,dl){
  const d=DOCS.find(x=>x.id==id);if(!d)return;
  const {data,error}=await _supabase.storage.from('admin-docs').createSignedUrl(d.path,120,dl?{download:d.file_name||true}:undefined);
  if(error||!data)return alert('បើកឯកសារមិនបាន៖ '+(error?error.message:''));
  const a=document.createElement('a');a.href=data.signedUrl;a.target='_blank';a.rel='noopener noreferrer';document.body.appendChild(a);a.click();a.remove()}
async function docUpload(){
  if(!isAdmin())return permDenied&&permDenied();
  const f=$('#dcFile').files[0],title=$('#dcTitle').value.trim();
  if(!title)return plToast('សូមបញ្ចូលចំណងជើងឯកសារ');
  if(!f)return plToast('សូមជ្រើសឯកសារ');
  const ext=(f.name.split('.').pop()||'').toLowerCase();
  if(!DOC_EXT[ext])return plToast('ប្រភេទឯកសារមិនអនុញ្ញាតទេ (PDF, រូបភាព, Word, Excel, PowerPoint)');
  if(f.size>20*1024*1024)return plToast('ឯកសារធំពេក (ត្រឹម 20 MB)');
  const btn=$('#dcSave');btn.disabled=true;btn.textContent='កំពុងផ្ទុកឡើង...';
  const path=crypto.randomUUID()+'.'+ext;
  try{
    const up=await _supabase.storage.from('admin-docs').upload(path,f,{contentType:DOC_EXT[ext],upsert:false});
    if(up.error)throw up.error;
    const row={title,category:$('#dcCat').value,doc_no:$('#dcNo').value.trim()||null,doc_date:$('#dcDate').value||null,from_to:$('#dcFrom').value.trim()||null,note:$('#dcNote').value.trim()||null,visibility:$('#dcVis').value,path,file_name:f.name,mime:DOC_EXT[ext],size:f.size};
    const ins=await _supabase.from('admin_docs').insert([row]);
    if(ins.error){await _supabase.storage.from('admin-docs').remove([path]);throw ins.error}
    ['dcTitle','dcNo','dcDate','dcFrom','dcNote','dcFile'].forEach(k=>$('#'+k).value='');
    plToast('បានផ្ទុកឡើង');renderDocs()
  }catch(e){alert('ផ្ទុកឡើងមិនបាន៖ '+(e.message||e))}
  finally{btn.disabled=false;btn.textContent='ផ្ទុកឡើង'}}
async function docVis(id){
  const d=DOCS.find(x=>x.id==id);if(!d)return;
  const v=d.visibility=='all'?'admin':'all';
  const {error}=await _supabase.from('admin_docs').update({visibility:v}).eq('id',id);
  if(error)return alert('កែមិនបាន៖ '+error.message);
  d.visibility=v;drawDocs();plToast(v=='all'?'គ្រូទាំងអស់មើលបាន':'Admin ប៉ុណ្ណោះមើលបាន')}
async function docDel(id){
  const d=DOCS.find(x=>x.id==id);if(!d||!confirm('លុបឯកសារ «'+d.title+'»? មិនអាចយកមកវិញបានទេ'))return;
  const r=await _supabase.storage.from('admin-docs').remove([d.path]);
  if(r.error)return alert('លុបមិនបាន៖ '+r.error.message);
  const {error}=await _supabase.from('admin_docs').delete().eq('id',id);
  if(error)return alert('លុបមិនបាន៖ '+error.message);
  plToast('បានលុបឯកសារ');renderDocs()}
