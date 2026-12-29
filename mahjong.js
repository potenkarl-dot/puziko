/* Lemon mahjong: original layouts, removable pairs, local-only state. */
(function(){
'use strict';
const SYMBOLS=[
 {name:'Кот',emoji:'🐱',sticker:0},{name:'Енот',emoji:'🦝',sticker:1},
 {name:'Хомяк',emoji:'🐹',sticker:2},{name:'Капибара',emoji:'🦫',sticker:3},
 {name:'Лимон',emoji:'🍋'},{name:'Лимончик',emoji:'🐤'},{name:'Подсолнух',emoji:'🌻'},
 {name:'Печенье',emoji:'🍪'},{name:'Клубника',emoji:'🍓'},{name:'Чай',emoji:'🍵'},
 {name:'Клевер',emoji:'🍀'},{name:'Бабочка',emoji:'🦋'}
];
const LEVELS={
 easy:{cols:6,rows:4,label:'Лёгкий',name:'Полянка'},
 medium:{cols:8,rows:5,label:'Средний',name:'Птичье гнездо'},
 hard:{cols:8,rows:6,label:'Сложный',name:'Пирамида капибары'}
};
const LEVEL_KEYS=Object.keys(LEVELS);
function layout(level){
 const out=[];
 const rect=(x,y,w,h,z,skip=()=>false)=>{
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)if(!skip(dx,dy))out.push({id:out.length,x:x+dx,y:y+dy,z});
 };
 if(level==='easy'){rect(0,0,6,4,0);rect(1,1,4,2,1)}
 else if(level==='medium'){
  rect(0,0,8,5,0,(x,y)=>(x===0||x===7)&&(y===0||y===4));
  rect(1,1,6,3,1);rect(3,1.5,2,2,2);
 } else if(level==='hard'){
  rect(0,0,8,6,0);rect(1,1,6,4,1);rect(2,2,4,2,2);rect(3,2.5,2,1,3);
 } else throw Error('Unknown level');
 return out;
}
// Geometry is independent of labels. A tile is free only if nothing
// overlaps it from above and one horizontal side on its own level is open.
function graph(positions){
 return positions.map(a=>{
  const top=[],left=[],right=[];
  for(const b of positions){
   if(a.id===b.id)continue;
   const overlapY=Math.abs(a.y-b.y)<1;
   if(b.z>a.z&&overlapY&&Math.abs(a.x-b.x)<1)top.push(b.id);
   else if(b.z===a.z&&overlapY){
    if(b.x===a.x-1)left.push(b.id);
    if(b.x===a.x+1)right.push(b.id);
   }
  }
  return {top,left,right};
 });
}
const BOARDS=Object.fromEntries(LEVEL_KEYS.map(level=>{
 const positions=layout(level);return [level,{positions,graph:graph(positions)}];
}));
function isFree(g,active,id){
 if(!active[id])return false;
 const a=g[id];
 return !a.top.some(i=>active[i])&&(!a.left.some(i=>active[i])||!a.right.some(i=>active[i]));
}
function freeIds(g,active){
 return g.flatMap((_,i)=>isFree(g,active,i)?[i]:[]);
}
function shuffled(arr,rng=Math.random){
 const list=arr.slice();
 for(let i=list.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list;
}
// Construct the deal by removing geometrically legal pairs first, then
// assigning matching labels to those pairs. Keep the witness solution.
function removalPlan(g,active,rng=Math.random,attempts=72){
 const count=active.filter(Boolean).length;
 if(count%2)return null;
 if(!count)return [];
 if(freeIds(g,active).length<2)return null;
 for(let attempt=0;attempt<attempts;attempt++){
  const remaining=active.slice(),plan=[];
  while(plan.length<count/2){
   const free=freeIds(g,remaining);
   if(free.length<2)break;
   const a=free.splice(Math.floor(rng()*free.length),1)[0];
   const b=free[Math.floor(rng()*free.length)];
   remaining[a]=remaining[b]=false;plan.push([a,b]);
  }
  if(plan.length===count/2)return plan;
 }
 return null;
}
function makeGame(level,rng=Math.random){
 if(!LEVEL_KEYS.includes(level))level='easy';
 const g=BOARDS[level].graph,n=g.length,active=Array(n).fill(true);
 const plan=removalPlan(g,active,rng)||removalPlan(g,active,()=>0,1);
 if(!plan)throw Error('Could not generate a playable layout');
 const kinds=Array(n),labels=shuffled(plan.map((_,i)=>i%SYMBOLS.length),rng);
 plan.forEach(([a,b],i)=>{kinds[a]=kinds[b]=labels[i]});
 return {version:1,level,kinds,active,plan,history:[],elapsed:0};
}
function validPair(game,a,b){
 const g=BOARDS[game.level].graph;
 return Number.isInteger(a)&&Number.isInteger(b)&&a!==b&&a>=0&&b>=0&&a<g.length&&b<g.length&&
  isFree(g,game.active,a)&&isFree(g,game.active,b)&&game.kinds[a]===game.kinds[b];
}
function matchingPairs(game){
 const g=BOARDS[game.level].graph,free=freeIds(g,game.active),pairs=[];
 for(let i=0;i<free.length;i++)for(let j=i+1;j<free.length;j++)
  if(game.kinds[free[i]]===game.kinds[free[j]])pairs.push([free[i],free[j]]);
 return pairs;
}
function hintPair(game){
 return game.plan.find(([a,b])=>validPair(game,a,b))||matchingPairs(game)[0]||null;
}
function remove(game,a,b){
 if(!validPair(game,a,b))return false;
 game.active[a]=game.active[b]=false;
 game.history.push({type:'pair',ids:[a,b]});
 if(game.history.length>160)game.history.shift();
 return true;
}
function remix(game,rng=Math.random){
 const g=BOARDS[game.level].graph,plan=removalPlan(g,game.active,rng);
 if(!plan||!plan.length)return false;
 const counts=Array(SYMBOLS.length).fill(0);
 game.kinds.forEach((kind,id)=>{if(game.active[id])counts[kind]++});
 if(counts.some(x=>x%2))return false;
 const labels=shuffled(counts.flatMap((n,i)=>Array(n/2).fill(i)),rng);
 game.history.push({type:'shuffle',kinds:game.kinds.slice(),plan:game.plan.map(p=>p.slice())});
 // Bound persisted history against unlimited reshuffles.
 if(game.history.length>160)game.history.shift();
 game.plan=plan;
 plan.forEach(([a,b],i)=>{game.kinds[a]=game.kinds[b]=labels[i]});
 return true;
}
function undo(game){
 const last=game.history.pop();
 if(!last)return false;
 if(last.type==='pair'){for(const id of last.ids)game.active[id]=true}
 else if(last.type==='shuffle'){game.kinds=last.kinds;game.plan=last.plan}
 return true;
}
const isWon=game=>!game.active.some(Boolean);
function restoreGame(candidate){
 if(!candidate||candidate.version!==1||!LEVEL_KEYS.includes(candidate.level))return null;
 const n=BOARDS[candidate.level].positions.length;
 const kindList=a=>Array.isArray(a)&&a.length===n&&a.every(k=>Number.isInteger(k)&&k>=0&&k<SYMBOLS.length);
 const validId=id=>Number.isInteger(id)&&id>=0&&id<n;
 const pair=p=>Array.isArray(p)&&p.length===2&&p.every(validId)&&p[0]!==p[1];
 const planValid=p=>Array.isArray(p)&&p.length<=n/2&&p.every(pair);
 if(!kindList(candidate.kinds)||!Array.isArray(candidate.active)||candidate.active.length!==n||
    !candidate.active.every(v=>typeof v==='boolean')||!planValid(candidate.plan)||
    !Number.isFinite(candidate.elapsed)||candidate.elapsed<0||
    !Array.isArray(candidate.history)||candidate.history.length>160)return null;
 if(!candidate.history.every(h=>h&&(h.type==='pair'?pair(h.ids):h.type==='shuffle'&&kindList(h.kinds)&&planValid(h.plan))))return null;
 const count=Array(SYMBOLS.length).fill(0);
 candidate.kinds.forEach((k,i)=>{if(candidate.active[i])count[k]++});
 if(count.some(c=>c%2))return null;
 return candidate;
}
const Core={SYMBOLS,LEVELS,BOARDS,layout,graph,isFree,freeIds,removalPlan,makeGame,validPair,matchingPairs,hintPair,remove,remix,undo,isWon,restoreGame};
if(typeof module!=='undefined'&&module.exports)module.exports=Core;
if(typeof document==='undefined')return;

// ---------------- UI / persistence ----------------
const $=id=>document.getElementById(id);
const board=$('mjBoard'),page=$('games');
if(!board||!page)return; // old cached HTML stays safe during a deploy
const STORAGE='puziko.mahjong.v1';
let saved;
try{saved=JSON.parse(localStorage.getItem(STORAGE)||'null')}catch{}
let game=restoreGame(saved?.game)||makeGame('easy');
const records={};
for(const level of LEVEL_KEYS){
 const r=saved?.records?.[level];
 records[level]={wins:Number.isSafeInteger(r?.wins)&&r.wins>=0?r.wins:0,best:Number.isFinite(r?.best)&&r.best>=1?r.best:null};
}
let selected=null,highlight=[],stickerLoaded=false,notice='',warning=false,newRecord=false;
let tiles=[];
let lastTick=Date.now();
let clockRunning=false;
let lastSavedSecond=-1;
const levelButtons=[...page.querySelectorAll('.mj-level')];
const victories=[
 'Лимончик аплодирует крылышками. Хохолок тоже.',
 'Плитки побеждены. Капибара одобряет.',
 'Хомяк объявил тебя гением и ушёл за печенькой.',
 'Кирюша гордится тобой. Енот требует реванш.'
];
const chirps=[
 'Чирик! Пара найдена.',
 'У Лимончика глаз-алмаз. Но у тебя лучше.',
 'Енот уважительно кивает.',
 'Хомяк в шоке. В хорошем смысле.',
 'Хохолок одобрительно колышется.'
];
function persist(){
 try{localStorage.setItem(STORAGE,JSON.stringify({game,records}))}catch{}
}
function formatTime(seconds){
 const t=Math.max(0,Math.floor(seconds)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=String(t%60).padStart(2,'0');
 return h? h+':'+String(m).padStart(2,'0')+':'+s:m+':'+s;
}
function updateClock(){
 const now=Date.now();
 if(clockRunning)game.elapsed+=Math.min(3,Math.max(0,(now-lastTick)/1000));
 lastTick=now;
 clockRunning=page.classList.contains('active')&&!$('mahjongView')?.classList.contains('hidden')&&document.visibilityState==='visible'&&!isWon(game);
 $('mjTime').textContent=formatTime(game.elapsed);
 const second=Math.floor(game.elapsed);
 if(second!==lastSavedSecond&&second%5===0){lastSavedSecond=second;persist()}
}
function setNotice(text='',warn=false){notice=text;warning=warn}
function stats(){
 const n=game.active.length,left=game.active.filter(Boolean).length,record=records[game.level];
 $('mjPairs').textContent=String(left/2);
 $('mjTime').textContent=formatTime(game.elapsed);
 $('mjBest').textContent=record.best===null?'—':formatTime(record.best);
 $('mjProgress').style.width=(100*(n-left)/n)+'%';
 $('mjWins').textContent='Побед на этом уровне: '+record.wins;
}
function updateUI(){
 const won=isWon(game),pairs=matchingPairs(game),g=BOARDS[game.level].graph;
 for(const p of BOARDS[game.level].positions){
  const button=tiles[p.id];if(!button)continue;
  const live=game.active[p.id],free=isFree(g,game.active,p.id),kind=SYMBOLS[game.kinds[p.id]];
  button.classList.toggle('is-removed',!live);
  button.classList.toggle('is-blocked',live&&!free);
  button.classList.toggle('is-selected',live&&p.id===selected);
  button.classList.toggle('is-hinted',live&&highlight.includes(p.id));
  button.setAttribute('aria-label',kind.name+(free?', свободна':', закрыта'));
  button.setAttribute('aria-pressed',String(p.id===selected));
  button.setAttribute('aria-disabled',String(!free));
  button.tabIndex=free?0:-1;
  const face=button.firstElementChild, glyph=face.firstElementChild;
  glyph.textContent=kind.emoji;
  if(kind.sticker!==undefined)face.dataset.sticker=String(kind.sticker);
  else delete face.dataset.sticker;
 }
 for(const button of levelButtons)button.setAttribute('aria-pressed',String(button.dataset.level===game.level));
 $('mjUndo').disabled=won||!game.history.length;
 $('mjHint').disabled=won||!pairs.length;
 $('mjShuffle').disabled=won;
 $('mjVictory').classList.toggle('hidden',!won);
 if(won){
  $('mjVictoryText').textContent=newRecord?'Новый рекорд: '+formatTime(records[game.level].best)+'! '+victories[records[game.level].wins%victories.length]:victories[records[game.level].wins%victories.length];
 }
 if(won){$('mjStatus').textContent='Все пары собраны!';$('mjStatus').dataset.warning='false'}
 else if(!pairs.length){$('mjStatus').textContent=warning&&notice?notice:'Нет свободных пар. Попробуй смешать плитки или отменить ход.';$('mjStatus').dataset.warning='true'}
 else{$('mjStatus').textContent=notice||'Нажми на две одинаковые свободные плитки.';$('mjStatus').dataset.warning=String(warning)}
 stats();
}
function createBoard(){
 const config=LEVELS[game.level],positions=BOARDS[game.level].positions;
 board.style.setProperty('--mj-ratio',String(config.cols/(config.rows*1.22)));
 board.classList.toggle('stickers-ready',stickerLoaded);
 board.setAttribute('aria-label','Игровое поле: '+config.name);
 board.replaceChildren();tiles=[];
 const fragment=document.createDocumentFragment();
 for(const p of positions){
  const button=document.createElement('button');button.type='button';button.className='mj-tile';
  button.style.setProperty('--mj-x',(100*p.x/config.cols)+'%');
  button.style.setProperty('--mj-y',(100*p.y/config.rows)+'%');
  button.style.setProperty('--mj-w',(100/config.cols)+'%');
  button.style.setProperty('--mj-h',(100/config.rows)+'%');
  button.style.setProperty('--mj-offset-x',(-p.z*1.6)+'px');
  button.style.setProperty('--mj-offset-y',(-p.z*2.7)+'px');
  button.style.setProperty('--mj-z',String(10+p.z*100+p.id));
  const face=document.createElement('span');face.className='mj-face';face.setAttribute('aria-hidden','true');
  const glyph=document.createElement('span');glyph.className='mj-glyph';
  const art=document.createElement('span');art.className='mj-sticker';
  face.append(glyph,art);button.append(face);
  button.addEventListener('click',()=>choose(p.id));
  tiles[p.id]=button;fragment.append(button);
 }
 board.append(fragment);updateUI();
}
function choose(id){
 if(isWon(game)||!game.active[id])return;
 const g=BOARDS[game.level].graph;
 if(!isFree(g,game.active,id)){setNotice('Плитка закрыта сверху или с двух боков. Выбери свободную.',true);updateUI();return}
 highlight=[];
 if(selected===id){selected=null;setNotice();updateUI();return}
 if(selected===null){selected=id;setNotice('Теперь найди такую же свободную плитку.');updateUI();return}
 if(!validPair(game,selected,id)){
  selected=id;setNotice('Нужны одинаковые плитки. Попробуй ещё раз.');updateUI();return;
 }
 updateClock();
 const previous=selected;
 const moveFocus=document.activeElement===tiles[id]||document.activeElement===tiles[previous];
 remove(game,previous,id);selected=null;
 if(isWon(game)){
  clockRunning=false;
  const r=records[game.level];r.wins++;
  const duration=Math.max(1,Math.floor(game.elapsed));
  newRecord=r.best===null||duration<r.best;if(newRecord)r.best=duration;
 } else {setNotice(chirps[Math.floor(Math.random()*chirps.length)])}
 persist();updateUI();
 if(moveFocus){
  if(isWon(game))$('mjAgain').focus({preventScroll:true});
  else{const next=freeIds(g,game.active)[0];if(next!==undefined)tiles[next]?.focus({preventScroll:true})}
 }
}
function begin(level,confirmReset=true){
 if(!LEVEL_KEYS.includes(level))return;
 if(confirmReset&&!isWon(game)&&game.history.length&&!window.confirm('Начать новую партию? Текущая раскладка не сохранится.'))return;
 updateClock();
 game=makeGame(level);selected=null;highlight=[];newRecord=false;lastSavedSecond=-1;
 lastTick=Date.now();clockRunning=page.classList.contains('active')&&!$('mahjongView')?.classList.contains('hidden')&&document.visibilityState==='visible';
 setNotice('Лимончик готов к интеллектуальной движухе.');
 createBoard();persist();
}
for(const button of levelButtons)button.addEventListener('click',()=>{
 if(button.dataset.level!==game.level)begin(button.dataset.level);
});
$('mjNew').addEventListener('click',()=>begin(game.level));
$('mjAgain').addEventListener('click',()=>begin(game.level,false));
$('mjHint').addEventListener('click',()=>{
 updateClock();const pair=hintPair(game);
 if(!pair)return;
 selected=null;highlight=pair;setNotice('Псс! Лимончик нашёл пару.');updateUI();
});
$('mjUndo').addEventListener('click',()=>{
 if(isWon(game))return;
 updateClock();
 if(undo(game)){selected=null;highlight=[];setNotice('Отмотали ход. Птица делает вид, что так и было.');persist();updateUI()}
});
$('mjShuffle').addEventListener('click',()=>{
 if(isWon(game))return;
 updateClock();selected=null;highlight=[];
 if(remix(game)){setNotice('Плитки перемешаны. Снова есть путь к победе!');persist()}
 else setNotice('Эта конфигурация не перемешивается. Отмени ход и попробуй снова.',true);
 updateUI();
});
const sprite=new Image();
sprite.onload=()=>{stickerLoaded=true;board.classList.add('stickers-ready')};
sprite.src='meme-stickers.png';
for(const button of document.querySelectorAll('.nav-item, #settingsTop, .brand'))button.addEventListener('click',()=>{updateClock();persist()});
document.addEventListener('visibilitychange',()=>{updateClock();persist()});
document.addEventListener('puziko:gameview',()=>{updateClock();persist()});
window.addEventListener('pagehide',()=>{updateClock();clockRunning=false;persist()});
window.addEventListener('pageshow',updateClock);
setInterval(updateClock,1000);
createBoard();updateClock();persist();
})();
