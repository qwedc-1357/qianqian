'use strict';
/* 小狗钱钱 · 我的财富罐 */
const KEY='qianqian_v1';

function seedDreams(){
  const mk=(id,em,name,star,desc)=>({id,emoji:em,name,star,desc,target:0,saved:0,photos:(typeof DEFAULT_PICS!=='undefined'&&DEFAULT_PICS[id])?DEFAULT_PICS[id].slice():[]});
  return [
    mk('d1','','高性能显卡 · 算力自由',true,'拥有好多好多高性能显卡，实现算力自由——可以玩、自由创作'),
    mk('d2','','环游世界 · 摄影旅行',true,'买一台摄影机，拍许多漂亮的照片发到网上，或留下来当回忆'),
    mk('d3','','让爸妈和自己开心 · 还清欠钱',true,'一家人开开心心，把欠的钱还清'),
    mk('d4','','手办 · 周边 · 装饰',false,'随心所欲收藏喜欢的手办和周边'),
    mk('d5','','完全由我设计的房子',false,'建和装修一个完全由自己设计的房子，舒舒服服'),
    mk('d6','','帮助他人 · 公益',false,'等非常有钱以后参加公益项目，甚至帮助国家（捐钱）'),
    mk('d7','','好看的衣服和鞋子',false,'随意购买自己想要的好看的衣服和鞋子'),
    mk('d8','','独立自主 · 财务自由',false,'不再受他人约束（财务方面）'),
    mk('d9','','会员自由 · 看剧不受限',false,'看很多很多以前要开会员才能看的剧'),
    mk('d10','','黑胶唱片和播放器',true,'购买黑胶唱片和播放器'),
    mk('d11','','买一辆自行车',false,'')
  ];
}
let db;
let openDream=null;
let STORAGE_OK=true;
try{localStorage.setItem('__t','1');localStorage.removeItem('__t');}catch(e){STORAGE_OK=false;}
function load(){
  try{
    const raw=localStorage.getItem(KEY);
    if(raw){
      let o; try{o=JSON.parse(raw);}catch(e){throw 0;}
      db=Object.assign({bal:{goose:0,dream:0,pocket:0},todos:[],hist:[],seq:1,earned:0},o);
      if(typeof db.bal!=='object'||!db.bal)db.bal={goose:0,dream:0,pocket:0};
      ['goose','dream','pocket'].forEach(k=>{if(typeof db.bal[k]!=='number')db.bal[k]=0;});
      if(!Array.isArray(db.todos))db.todos=[];
      if(!Array.isArray(db.hist))db.hist=[];
      if(!Array.isArray(db.dreams)||!db.dreams.length)db.dreams=seedDreams();
      db.dreams.forEach(d=>{if(!Array.isArray(d.photos))d.photos=(typeof DEFAULT_PICS!=='undefined'&&DEFAULT_PICS[d.id])?DEFAULT_PICS[d.id].slice():[];});
    }
    else throw 0;
  }catch(e){
    db={bal:{goose:0,dream:0,pocket:0},todos:[],hist:[],dreams:seedDreams(),seq:1,earned:0};
  }
}
function save(){if(STORAGE_OK)localStorage.setItem(KEY,JSON.stringify(db));}

const fmt=n=>'¥'+Number(n||0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
function dream(id){return db.dreams.find(d=>d.id===id);}
function total(){return db.bal.goose+db.bal.dream+db.bal.pocket+db.dreams.reduce((s,d)=>s+d.saved,0);}
function toast(msg){const t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(t._tm);t._tm=setTimeout(()=>t.hidden=true,2600);}

/* ---------- 渲染 ---------- */
function render(){
  $('totalBig').textContent=fmt(total());
  $('balGoose').textContent=fmt(db.bal.goose);
  $('balDream').textContent=fmt(db.bal.dream);
  $('balPocket').textContent=fmt(db.bal.pocket);
  const t=total();
  const w=(v)=>t>0?Math.min(100,v/t*100):0;
  const savedSum=db.dreams.reduce((s,d)=>s+d.saved,0);
  $('sbGoose').style.width=w(db.bal.goose)+'%';
  $('sbDream').style.width=w(db.bal.dream+savedSum)+'%';
  $('sbPocket').style.width=w(db.bal.pocket)+'%';
  renderTodos();renderHist();renderDreams();renderDreamSelect();save();
}

function renderTodos(){
  const list=$('todoList');
  db.todos.sort((a,b)=>a.created-b.created);
  $('todoCount').textContent=db.todos.length?db.todos.length+' 个待存':'';
  if(!db.todos.length){list.innerHTML='<div class="empty">还没有待办，去「记一笔」赚到的钱，就会生成存钱待办</div>';return;}
  const NAME={goose:'存入鹅账户',dream:'存入梦想',pocket:'存入零花钱'};
  const now=Date.now();
  list.innerHTML=db.todos.map(td=>{
    const dn=td.dreamId?dream(td.dreamId):null;
    const hours=Math.floor((now-td.created)/3600000);
    const late=hours>=72;
    const when=hours<1?'刚刚创建':hours+' 小时前创建';
    return `<div class="todo ${td.type}${late?' overdue':''}">
      <div class="tx"><b>${NAME[td.type]}${dn?' → '+esc(dn.name):''}</b>
        <small>${esc(td.note||'')}${td.note?' · ':''}${when}${late?' · <span class="late">超72小时！马上就做！</span>':''}</small>
      </div>
      <span class="amt">${fmt(td.amt)}</span>
      <div class="btns"><button class="btn-ok" data-ok="${td.id}">存入</button><button class="btn-no" data-no="${td.id}">放弃</button></div>
    </div>`;
  }).join('');
}

function renderHist(){
  const list=$('histList');
  if(!db.hist.length){list.innerHTML='<div class="empty">还没有记录</div>';return;}
  list.innerHTML=db.hist.slice(0,10).map(h=>{
    const d=new Date(h.t),ds=`${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    return `<div><span>${ds} · ${esc(h.txt)}</span><em class="${h.amt>=0?'plus':'minus'}">${h.amt>=0?'+':''}${fmt(h.amt)}</em></div>`;
  }).join('');
}

function renderDreamSelect(){
  const sel=$('inDream'),cur=sel.value;
  sel.innerHTML='<option value="">先放梦想基金池，之后再分配</option>'+
    db.dreams.map(d=>`<option value="${d.id}">${esc(d.name)}${d.star?'（重要）':''}</option>`).join('');
  sel.value=[...sel.options].some(o=>o.value===cur)?cur:'';
}

function renderDreams(){
  const list=$('dreamList');
  if(!db.dreams.length){list.innerHTML='<div class="empty">还没有梦想，点上方「＋ 新梦想」添加</div>';return;}
  list.innerHTML=db.dreams.map(d=>{
    const pct=d.target>0?Math.min(100,d.saved/d.target*100):0;
    const open=openDream===d.id;
    return `<div class="dream" data-did="${d.id}">
      <div class="dhead">
        <div class="nm"><b>${esc(d.name)}</b></div>
        ${d.star?'<span class="star">重要</span>':''}
      </div>
      <div class="pbar"><i style="width:${pct}%"></i></div>
      <div class="pnum"><em>${fmt(d.saved)}</em>${d.target>0?` / ${fmt(d.target)}（${Math.floor(pct)}%）`:''}</div>
      <div class="dbtns slim">
        <button data-act="in">存入</button>
        <button data-act="more">${open?'收起 ▲':'⋯ 更多'}</button>
      </div>
      ${open?`
      <div class="dbtns slim">
        <button data-act="from">基金池转入</button>
        <button data-act="target">设目标</button>
        <button data-act="edit">改金额</button>
        <button data-act="search">找图</button>
        <button data-act="del" class="danger">删除</button>
      </div>
      <div class="addpic"><input type="url" placeholder="粘贴图片网址（https://…）" data-url><button data-act="addpic">加入相册</button></div>`:''}
      <div class="pics">${d.photos.map((p,i)=>`<div class="pic"><img src="${esc(p)}" alt="梦想照片" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.opacity=0"><button class="del" data-del="${i}">✕</button></div>`).join('')}</div>
    </div>`;
  }).join('');
}

/* ---------- 记一笔 ---------- */
function addIncome(){
  const amt=Math.round(parseFloat($('inAmount').value)*100)/100;
  if(!(amt>0)){toast('请输入有效的金额');return;}
  const note=$('inNote').value.trim();
  const dreamId=$('inDream').value||null;
  const now=Date.now();
  db.todos.push({id:db.seq++,type:'goose',amt:Math.round(amt*50)/100,note,dreamId:null,created:now});
  db.todos.push({id:db.seq++,type:'dream',amt:Math.round(amt*40)/100,note,dreamId,created:now});
  db.todos.push({id:db.seq++,type:'pocket',amt:Math.round(amt*10)/100,note,dreamId:null,created:now});
  db.earned=(db.earned||0)+amt;
  $('inAmount').value='';$('inNote').value='';
  toast('已生成 3 个存钱待办，记得 72 小时内完成');
  render();switchTab('dash');
}

/* ---------- 待办操作 ---------- */
function applyDone(td,dreamId){
  const which=dreamId||td.dreamId;
  if(td.type==='dream'&&!which){openPicker(td);return;}
  let kindText={goose:'养鹅',dream:'梦想',pocket:'零花'}[td.type];
  if(td.type!=='dream')db.bal[td.type]+=td.amt;
  if(td.type==='dream'&&which){const d=dream(which);if(d){d.saved+=td.amt;kindText='梦想·'+d.name;}}
  db.hist.unshift({t:Date.now(),txt:kindText+' 存入',amt:td.amt});
  db.todos=db.todos.filter(x=>x.id!==td.id);
  toast('已存入 '+fmt(td.amt));
  render();
}
function openPicker(td){
  const m=$('mask');
  $('pickList').innerHTML=db.dreams.map(d=>`<button class="pick" data-pick="${d.id}">${esc(d.name)}${d.star?'（重要）':''}<small>已存 ${fmt(d.saved)}</small></button>`).join('');
  m.hidden=false;m._todo=td;
}
function closePicker(){$('mask').hidden=true;$('mask')._todo=null;}

/* ---------- 梦想操作 ---------- */
function askNum(msg,def){const v=prompt(msg,def==null?'':def);if(v==null)return null;const n=parseFloat(v);return isNaN(n)?null:Math.round(n*100)/100;}
function dreamAction(d,act,el){
  if(act==='more'){openDream=openDream===d.id?null:d.id;}
  else if(act==='in'){
    const amt=askNum(`往「${d.name}」的储蓄罐存多少？`,'');
    if(!(amt>0))return;
    if(db.bal.pocket>=amt){db.bal.pocket-=amt;db.hist.unshift({t:Date.now(),txt:'零花 → 梦想·'+d.name,amt:-amt});}
    else if(confirm('零花钱不够这笔（只有 '+fmt(db.bal.pocket)+'）。\n如果是现金直接存了（比如压岁钱），点确定照样记入；点取消先去「记一笔」。')){
      db.hist.unshift({t:Date.now(),txt:'现金直接存入梦想·'+d.name,amt:0});
    }else return;
    d.saved+=amt;db.hist.unshift({t:Date.now(),txt:'存入梦想·'+d.name+' 储蓄罐',amt:amt});
    toast('储蓄罐 +'+fmt(amt));
  }else if(act==='from'){
    if(db.bal.dream<=0){toast('梦想基金池是空的，先去「记一笔」吧');return;}
    const amt=askNum('从梦想基金池转入多少？（池里现有 '+fmt(db.bal.dream)+'）',db.bal.dream);
    if(!(amt>0))return;
    if(amt>db.bal.dream){toast('基金池没有这么多哦');return;}
    db.bal.dream-=amt;d.saved+=amt;
    db.hist.unshift({t:Date.now(),txt:'基金池 → 梦想·'+d.name,amt:amt});
    toast('已转入 '+fmt(amt));
  }else if(act==='target'){
    const t=askNum('给「'+d.name+'」设个目标金额：',d.target||'');
    if(t==null)return;
    d.target=t;if(t>0&&d.saved>=t)toast('目标已达成！🏆');
  }else if(act==='search'){
    window.open('https://www.bing.com/images/search?q='+encodeURIComponent(d.name+' 高清'),'_blank');
    toast('看中哪张 → 复制图片地址 → 粘贴到下面加入相册');
  }else if(act==='edit'){
    const v=askNum('「'+d.name+'」储蓄罐现在实际有多少？直接改成：',d.saved);
    if(v==null)return;
    const delta=Math.round((v-d.saved)*100)/100;
    d.saved=Math.max(0,v);
    if(delta!==0){db.hist.unshift({t:Date.now(),txt:'手动调整 梦想·'+d.name,amt:delta});toast('已改为 '+fmt(d.saved));}
  }else if(act==='del'){
    if(confirm('删除梦想「'+d.name+'」？储蓄罐里的钱和相册会一起删除。')){db.dreams=db.dreams.filter(x=>x.id!==d.id);}
  }else if(act==='addpic'){
    const inp=el.parentElement.querySelector('[data-url]');
    const u=(inp.value||'').trim();
    if(!/^https?:\/\//i.test(u)){toast('请粘贴 http(s):// 开头的图片网址');return;}
    d.photos.push(u);inp.value='';toast('已加入相册');
  }
  render();
}

/* ---------- 事件绑定 ---------- */
function switchTab(name){
  ['dash','add','dreams'].forEach(v=>$('view-'+v).hidden=v!==name);
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===name));
  window.scrollTo(0,0);
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
$('btnIncome').onclick=addIncome;
$('btnNewDream').onclick=()=>{
  const box=$('newDreamBox');
  box.hidden=!box.hidden;
  if(!box.hidden)$('ndName').focus();
};
$('btnAddDream').onclick=()=>{
  const name=$('ndName').value.trim();
  if(!name){toast('给梦想起个名字吧');return;}
  const em='';
  db.dreams.push({id:'d'+Date.now().toString(36),emoji:em,name,star:false,desc:'',target:0,saved:0,photos:[]});
  $('ndName').value='';
  toast('梦想已加入，给它设个目标、贴上照片吧');
  render();
};
$('todoList').addEventListener('click',e=>{
  const ok=e.target.closest('[data-ok]'),no=e.target.closest('[data-no]');
  if(ok){const td=db.todos.find(x=>x.id==ok.dataset.ok);if(td)applyDone(td);}
  if(no){const td=db.todos.find(x=>x.id==no.dataset.no);
    if(td&&confirm('放弃这笔待办？（'+fmt(td.amt)+' 不会存入）')){db.todos=db.todos.filter(x=>x.id!==td.id);render();}}
});
$('pickList').addEventListener('click',e=>{
  const b=e.target.closest('[data-pick]');
  if(b){const td=$('mask')._todo;if(td)applyDone(td,b.dataset.pick);closePicker();}
});
$('pickCancel').onclick=closePicker;
document.querySelectorAll('.bal').forEach(el=>{
  el.onclick=()=>{
    const t=el.classList.contains('goose')?'goose':el.classList.contains('dream')?'dream':'pocket';
    const name={goose:'鹅账户',dream:'梦想基金',pocket:'零花钱'}[t];
    const v=askNum(name+' 现在实际有多少？直接改成：',db.bal[t]);
    if(v==null)return;
    const delta=Math.round((v-db.bal[t])*100)/100;
    db.bal[t]=Math.max(0,v);
    if(delta!==0){db.hist.unshift({t:Date.now(),txt:'手动调整 '+name,amt:delta});toast(name+' 已改为 '+fmt(db.bal[t]));}
    render();
  };
});
$('dreamList').addEventListener('click',e=>{
  const card=e.target.closest('.dream');if(!card)return;
  const d=dream(card.dataset.did);if(!d)return;
  const del=e.target.closest('[data-del]');
  if(del){const i=+del.dataset.del;if(confirm('从相册删除这张照片？')){d.photos.splice(i,1);render();}return;}
  const act=e.target.closest('[data-act]');
  if(act)dreamAction(d,act.dataset.act,act);
});
$('btnExport').onclick=()=>{
  const blob=new Blob([JSON.stringify(db,null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='财富罐备份_'+new Date().toISOString().slice(0,10)+'.json';a.click();
  toast('已导出备份文件，记得存好');
};
$('importFile').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);
    if(!d.bal||!d.dreams)throw 0;
    db=d;save();render();toast('导入成功');
  }catch(_){toast('文件不对，导入失败');}};
  r.readAsText(f);e.target.value='';
};
$('btnReset').onclick=()=>{
  if(confirm('确定清空所有数据重新开始？建议先导出备份。')){
    if(confirm('再次确认：全部清空？')){localStorage.removeItem(KEY);load();render();toast('已清空，新的开始');}
  }
};

load();render();
if(!STORAGE_OK){
  const b=document.createElement('div');
  b.style.cssText='position:fixed;top:0;left:0;right:0;z-index:999;background:#d94f3a;color:#fff;padding:10px 14px;font-size:13px;font-weight:600;line-height:1.5';
  b.textContent='这里不会保存数据，一刷新就没了！请复制网址 qwedc-1357.github.io/qianqian 用 Safari 打开';
  document.body.appendChild(b);
}
