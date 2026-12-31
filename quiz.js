/* Kviziко UI — separate state keys, same Puziko page, offline-only. */
(function(){
'use strict';
const Q=window.PuzikoQuiz, M=window.PuzikoMedia, $=id=>document.getElementById(id);
let packBusy=!!M,packReady=false;
if(!Q||!$('quizView'))return;
const STORAGE='puziko.quiz.v1';
let saved;
try{saved=JSON.parse(localStorage.getItem(STORAGE)||'null')}catch{}
const seen=new Set(Array.isArray(saved?.seen)?saved.seen.filter(x=>typeof x==='string').slice(-10000):[]);
let completed=Number.isSafeInteger(saved?.completed)&&saved.completed>=0?saved.completed:0;
const validSession=s=>s&&Array.isArray(s.deck)&&s.deck.length>0&&s.deck.length<=80&&
 s.deck.every(q=>q&&typeof q.id==='string'&&typeof q.prompt==='string'&&typeof q.answer==='string'&&Array.isArray(q.options)&&q.options.length===4&&q.options.includes(q.answer))&&
 Number.isInteger(s.index)&&s.index>=0&&s.index<s.deck.length&&Array.isArray(s.responses)&&s.responses.length<=s.deck.length&&
 ['solo','duel','team'].includes(s.mode)&&Array.isArray(s.names)&&s.names.length===2&&s.names.every(n=>typeof n==='string');
let session=validSession(saved?.session)?saved.session:null;
let category='film',ticketId='all',level=2,length=40,mode='solo',screen='categories',quizOpen=false;
let selectedTicket=null;
function nickname(){
 try{const x=JSON.parse(localStorage.getItem('puziko.settings.v1')||'{}').name;if(typeof x==='string'&&x.trim())return x.trim().slice(0,32)}catch{}
 return 'Нюся';
}
function persist(){
 try{localStorage.setItem(STORAGE,JSON.stringify({version:1,seen:[...seen].slice(-10000),completed,session}))}catch{}
}
const element=(tag,cls,content)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e};
function pressed(button,on){button.setAttribute('aria-pressed',String(on))}
function scrollPage(){window.scrollTo({top:0,behavior:'instant'})}
function gameView(which){
 $('gameLobby').classList.toggle('hidden',which!=='lobby');
 $('mahjongView').classList.toggle('hidden',which!=='mahjong');
 $('quizView').classList.toggle('hidden',which!=='quiz');
 quizOpen=which==='quiz';if(!quizOpen)clearMedia();scrollPage();
 document.dispatchEvent(new CustomEvent('puziko:gameview'));
}
$('openMahjong').addEventListener('click',()=>gameView('mahjong'));
for(const b of document.querySelectorAll('[data-game-back]'))b.addEventListener('click',()=>gameView('lobby'));
const screens={categories:'quizCategories',tickets:'quizTickets',setup:'quizSetup',play:'quizPlay',result:'quizResult'};
function switchScreen(next){
 screen=next;if(next!=='play')clearMedia();
 for(const [key,id] of Object.entries(screens))$(id).classList.toggle('hidden',key!==next);
 $('quizBack').textContent=next==='categories'?'‹ Все игры':next==='tickets'?'‹ Категории':next==='setup'?'‹ Билеты':next==='play'?'‹ В меню (сохранить)':'‹ Категории';
 scrollPage();
}
function updateSummary(){
 $('quizBankTotal').textContent=new Intl.NumberFormat('ru-RU').format(Q.BANK.length);
 $('quizSeenTotal').textContent=new Intl.NumberFormat('ru-RU').format(seen.size);
 const active=session&&!session.done;
 $('quizResume').classList.toggle('hidden',!active);
 $('quizResume').disabled=packBusy;
 if(active)$('quizResumeText').textContent=session.ticketTitle+' · вопрос '+(session.index+1)+' из '+session.deck.length;
}
function refreshPacks(message){
 if(!M)return;
 Q.setLocalQuestions(M.questions());
 const list=$('quizPackList');list.replaceChildren();
 for(const pack of M.summary()){
  const row=element('div','quiz-pack-row'),copy=element('div');
  copy.append(element('strong','',pack.title),element('small','',pack.count+' вопр. · '+(pack.bytes/1048576).toFixed(1)+' МБ'));
  const remove=element('button','','Удалить');remove.type='button';remove.disabled=packBusy;
  remove.addEventListener('click',async()=>{
   if(packBusy)return;
   const uses=session&&!session.done&&session.deck.some(q=>q.media?.pack===pack.id);
   if(!window.confirm('Удалить этот медиапакет с устройства?'+(uses?' В текущем квизе его кадры станут недоступны.':'')))return;
   packBusy=true;refreshPacks('Удаляем пакет…');
   let status='Пакет удалён.';
   try{await M.remove(pack.id);clearMedia()}catch{status='Не удалось удалить пакет. Попробуй ещё раз.'}
   packBusy=false;refreshPacks(status);
  });
  row.append(copy,remove);list.append(row);
 }
 $('quizPackImport').disabled=packBusy||!packReady;
 $('quizPackStatus').textContent=message|| (M.summary().length?'Готово! Кинобилеты с кадрами доступны без интернета.':'Добавь JSON-файл, чтобы открыть кинобилеты с кадрами.');
 if(quizOpen&&screen==='categories')updateSummary();
 else if(quizOpen&&screen==='tickets')renderTickets();
}
function renderCategories(){
 switchScreen('categories');updateSummary();
 const container=$('quizCategoryList');container.replaceChildren();
 for(const cat of Q.CATEGORY){
  const button=element('button','quiz-category');button.type='button';
  button.append(element('span','q-icon',cat.emoji),element('strong','',cat.title),element('small','',cat.description));
  button.addEventListener('click',()=>{category=cat.id;renderTickets()});container.append(button);
 }
}
$('openQuiz').addEventListener('click',()=>{
 gameView('quiz');
 // Show a lightweight UI while question bank is built on first entry.
 if(!quizOpen)return;
 renderCategories();
});
$('quizResume').addEventListener('click',()=>{if(session&&!session.done){session.deck=Q.refreshDeck(session.deck,session.responses.length);persist();switchScreen('play');renderQuestion()}});
function renderTickets(){
 switchScreen('tickets');
 const cat=Q.CATEGORY.find(c=>c.id===category);$('quizCategoryTitle').textContent=cat.title;
 const container=$('quizTicketList');container.replaceChildren();
 for(const t of Q.available(category)){
  const b=element('button','quiz-ticket');b.type='button';
  const copy=element('div','ticket-copy');
  copy.append(element('strong','',t.title),element('span','',t.desc));
  b.append(element('span','ticket-emoji',t.emoji),copy,element('span','ticket-count',t.count+' вопр.'),element('span','ticket-arrow','›'));
  b.addEventListener('click',()=>{ticketId=t.id;selectedTicket=t;renderSetup()});container.append(b);
 }
}
function allowedLengths(cap,gameMode=mode){
 const result=[12,24,40,60,80].filter(n=>n<=cap);
 if(!result.length&&cap>0)result.push(gameMode==='duel'?cap-cap%2:cap);
 if(cap>0&&cap<80&&!result.includes(cap)&&cap-result.at(-1)>=6&&cap<=30)result.push(gameMode==='duel'?cap-cap%2:cap);
 return [...new Set(result)].filter(n=>n>0&&(gameMode!=='duel'||n%2===0)).sort((a,b)=>a-b);
}
const levelNames=['','Лёгкая','Средняя','Сложная'];
const levelDesc=['','Сюжеты, знакомые лица и хиты','Каст, режиссёры, альбомы и детали','Годы, фильмографии, роли и музыкальные связи'];
const photoDesc=['','Обычные кадры','Два кадра, чёрно-белые и редкие кадры','Размытые и увеличенные фрагменты'];
function renderSetup(){
 if(!selectedTicket)selectedTicket=Q.available(category).find(t=>t.id===ticketId);
 if(!selectedTicket){renderTickets();return}
 switchScreen('setup');
 $('quizSetupCategory').textContent=Q.CATEGORY.find(c=>c.id===category).title.toUpperCase();
 $('quizTicketTitle').textContent=selectedTicket.title;
 $('quizTicketDescription').textContent=selectedTicket.desc;
 if(selectedTicket.levels[level-1]<1)level=[2,1,3].find(l=>selectedTicket.levels[l-1]>0)||1;
 renderSetupOptions();
}
function renderSetupOptions(){
 const levels=$('quizLevels');levels.replaceChildren();
 for(let l=1;l<=3;l++){
  const n=selectedTicket.levels[l-1],b=element('button','quiz-option');b.type='button';b.disabled=!n;
  b.append(element('strong','',levelNames[l]+' · '+n+' вопр.'),element('span','',(ticketId.startsWith('frames')?photoDesc:levelDesc)[l]));
  pressed(b,l===level);b.addEventListener('click',()=>{level=l;renderSetupOptions()});levels.append(b);
 }
 for(const b of $('quizModes').querySelectorAll('[data-qmode]'))pressed(b,b.dataset.qmode===mode);
 const cap=selectedTicket.levels[level-1],choices=allowedLengths(cap);
 if(!choices.includes(length))length=choices.filter(x=>x<=length).at(-1)||choices[0]||0;
 const lengths=$('quizLengths');lengths.replaceChildren();
 for(const n of choices){const b=element('button','quiz-length',String(n));b.type='button';pressed(b,n===length);b.addEventListener('click',()=>{length=n;renderSetupOptions()});lengths.append(b)}
 const pool=Q.pool(category,ticketId,level),fresh=pool.filter(x=>!seen.has(x.id)).length,formats=new Set(pool.map(q=>q.format)).size;
 $('quizAvailability').textContent='Новых вопросов: '+fresh+' из '+cap+' · форматов: '+formats+'. '+(fresh<length?'Некоторые вопросы могут повториться.':'Сначала пойдут непройденные вопросы.');
 $('quizStart').disabled=length<1;
}
for(const b of $('quizModes').querySelectorAll('[data-qmode]'))b.addEventListener('click',()=>{mode=b.dataset.qmode;renderSetupOptions()});
function groupRounds(deck){
 const groups=new Map();
 for(const q of deck){if(!groups.has(q.format))groups.set(q.format,[]);groups.get(q.format).push(q)}
 return Q.shuffle([...groups.values()]).flatMap((questions,i,arr)=>questions.map(q=>({...q,round:i+1,rounds:arr.length})));
}
$('quizStart').addEventListener('click',()=>{
 if(session&&!session.done&&!window.confirm('Начать новый билет? Незаконченный квиз будет заменён.'))return;
 const deck=groupRounds(Q.buildDeck(category,ticketId,level,length,[...seen]));
 if(!deck.length)return;
 session={version:1,category,ticketId,ticketTitle:selectedTicket.title,level,mode,names:[nickname(),'Кирюша'],deck,index:0,responses:[],done:false};
 persist();switchScreen('play');renderQuestion();
});
function scores(s=session){
 const out=[0,0],total=[0,0];
 s.responses.forEach((value,i)=>{const player=s.mode==='duel'?i%2:0;total[player]++;if(value===s.deck[i]?.answer)out[player]++});
 return {out,total};
}
function comment(correct){
 const a=correct?['Чирик! Птица одобряет.','Енот уважительно кивает.','У тебя глаз-алмаз!','Лимончик отдаёт честь хохолком.','Капибара впечатлена.']:['Лимончик тоже мог бы перепутать.','Ничего, птица не судит.','Енот уверенно выбрал бы не то.','Едем дальше, хохолок не падает.'];
 return a[Math.floor(Math.random()*a.length)];
}
let lastComment='',lastCommentFor='';
let mediaUrls=[],mediaId=null;
function clearMedia(){
 for(const url of mediaUrls)try{URL.revokeObjectURL(url)}catch{}
 mediaUrls=[];mediaId=null;
 const c=$('quizMedia');if(c){c.replaceChildren();c.classList.add('hidden')}
}
function media(q){
 if(mediaId===q.id)return;
 clearMedia();mediaId=q.id;
 const c=$('quizMedia'),m=q.media;
 if(!m)return;
 function unavailable(){
  if(mediaId!==q.id)return;
  c.replaceChildren(element('p','','Кадр недоступен. Импортируй медиапакет снова или пропусти вопрос.'));
  const skip=element('button','secondary','Пропустить');skip.type='button';
  skip.addEventListener('click',()=>answer(null));c.append(skip);c.classList.remove('hidden');
 }
 if(m.type==='local-image'){
  if(!M||!Array.isArray(m.images)||!['plain','mono','detail','blur','pair'].includes(m.style))return unavailable();
  const blobs=m.images.map(id=>M.getBlob(m.pack,id));
  if(!blobs.length||blobs.some(b=>!b))return unavailable();
  for(const blob of blobs){
   const url=URL.createObjectURL(blob);mediaUrls.push(url);
   const frame=element('div','quiz-local-frame '+m.style),node=element('img');
   node.alt='Кадр к вопросу';node.addEventListener('error',unavailable);node.src=url;
   frame.append(node);c.append(frame);
  }
  c.classList.remove('hidden');return;
 }
 if(typeof m.src!=='string'||!/^media\/[a-zA-Z0-9_./-]+$/.test(m.src)||m.src.includes('..'))return;
 let node;
 if(m.type==='image'){node=element('img');node.alt='Изображение к вопросу';node.src=m.src}
 else if(m.type==='audio'){node=element('audio');node.controls=true;node.preload='metadata';node.src=m.src}
 else return;
 node.addEventListener('error',unavailable);c.append(node);c.classList.remove('hidden');
}
function renderQuestion(){
 if(!session)return;
 if(session.done){renderResult();return}
 const q=session.deck[session.index],answered=session.responses.length>session.index,choice=session.responses[session.index],correct=choice===q.answer;
 const {out}=scores();
 $('quizFormat').textContent=q.format.toUpperCase();
 $('quizRoundLabel').textContent='Вопрос '+(session.index+1)+' / '+session.deck.length;
 $('quizScore').textContent=session.mode==='duel'?out[0]+' : '+out[1]:out[0]+' / '+session.deck.length;
 $('quizProgress').style.width=(session.responses.length/session.deck.length*100)+'%';
 const turn=session.mode==='duel'?'Ход: '+session.names[session.index%2]:session.mode==='team'?'Командный счёт':'Соло';
 $('quizTurn').textContent=turn+(q.round?' · Раунд '+q.round+' из '+q.rounds:'');
 $('quizQuestion').textContent=q.prompt;
 $('quizEmoji').textContent=q.emoji||'';$('quizEmoji').classList.toggle('hidden',!q.emoji);
 media(q);
 const answers=$('quizAnswers');answers.replaceChildren();
 for(const [i,opt] of q.options.entries()){
  const b=element('button','quiz-answer');b.type='button';b.append(element('span','quiz-letter',String.fromCharCode(65+i)),element('span','',opt));
  if(answered){
   b.disabled=true;b.classList.add(opt===q.answer?'is-correct':opt===choice?'is-wrong':'is-dim');
   if(opt===q.answer)b.setAttribute('aria-label','Правильный ответ: '+opt);
  } else b.addEventListener('click',()=>answer(opt));
  answers.append(b);
 }
 $('quizFeedback').classList.toggle('hidden',!answered);
 if(answered){
  if(lastCommentFor!==q.id){lastCommentFor=q.id;lastComment=comment(correct)}
  $('quizFeedbackTitle').textContent=(correct?'Верно! ':choice===null?'Пропущено. ':'Не совсем. ')+lastComment;
  $('quizExplanation').textContent='Правильный ответ: '+q.answer+'. '+(q.explanation||'');
  $('quizNext').textContent=session.index===session.deck.length-1?'Завершить квиз →':'Следующий вопрос →';
 }
}
function answer(value){
 if(!session||session.done||session.responses.length>session.index)return;
 const q=session.deck[session.index];
 if(value!==null&&!q.options.includes(value))return;
 session.responses.push(value);
 if(value!==null)seen.add(q.id);
 persist();renderQuestion();
 $('quizFeedback').scrollIntoView?.({behavior:'smooth',block:'nearest'});
}
$('quizNext').addEventListener('click',()=>{
 if(!session||session.done||session.responses.length<=session.index)return;
 if(session.index===session.deck.length-1){session.done=true;completed++;persist();renderResult();return}
 session.index++;persist();renderQuestion();scrollPage();
});
function renderResult(){
 switchScreen('result');
 const {out,total}=scores();const n=session.deck.length;
 $('quizResultTitle').textContent=session.mode==='duel'?(out[0]===out[1]?'Ничья!':session.names[out[0]>out[1]?0:1]+' побеждает!'):'Квиз пройден!';
 $('quizResultSubtitle').textContent=session.ticketTitle+' · '+levelNames[session.level]+' сложность';
 $('quizResultScore').textContent=session.mode==='duel'?session.names[0]+' '+out[0]+' : '+out[1]+' '+session.names[1]:out[0]+' / '+n;
 $('quizResultComment').textContent=session.mode==='duel'?'Лимончик требует реванш. Вы оба молодцы!':out[0]===n?'Идеальная партия! Лимончик в интеллектуальном шоке.':out[0]>=n/2?'Отлично! Енот просит научить его играть.':'Каждая попытка — повод узнать что-то новое. Птица одобряет.';
 const container=$('quizReviewList');container.replaceChildren();
 session.deck.forEach((q,i)=>{
  const reply=session.responses[i],row=element('div','quiz-review-item');
  row.append(element('strong','',(reply===q.answer?'✓ ':'✗ ')+(i+1)+'. '+q.prompt),element('p','','Ответ: '+(reply??'пропущен')+'\nПравильно: '+q.answer+(q.explanation?'\n'+q.explanation:'')));
  container.append(row);
 });
 $('quizReview').classList.add('hidden');$('quizReviewToggle').textContent='Посмотреть ответы';
}
$('quizReviewToggle').addEventListener('click',()=>{const hidden=$('quizReview').classList.contains('hidden');$('quizReview').classList.toggle('hidden',!hidden);$('quizReviewToggle').textContent=hidden?'Скрыть ответы':'Посмотреть ответы'});
$('quizAgain').addEventListener('click',()=>{category=session.category;ticketId=session.ticketId;level=session.level;mode=session.mode;length=session.deck.length;selectedTicket=Q.available(category).find(t=>t.id===ticketId);renderSetup()});
$('quizResultHome').addEventListener('click',renderCategories);
$('quizBack').addEventListener('click',()=>{
 if(screen==='categories'){gameView('lobby');return}
 if(screen==='tickets'||screen==='play'||screen==='result'){persist();renderCategories();return}
 if(screen==='setup')renderTickets();
});
if(M){
 const input=$('quizPackFile');
 $('quizPackImport').addEventListener('click',()=>{if(!packBusy&&packReady)input.click()});
 input.addEventListener('change',async()=>{
  const file=input.files?.[0];input.value='';if(!file||packBusy)return;
  packBusy=true;refreshPacks('Читаем и проверяем файл…');
  let status='Медиапакет добавлен! Открой «Фильмы» → «Кино по кадрам».';
  try{
   await M.install(file);
   // Persistence is best-effort, never a prerequisite for import.
   try{window.navigator?.storage?.persist?.().catch(()=>{})}catch{}
  }catch(e){status='Не удалось импортировать. '+(e?.name==='QuotaExceededError'?'На устройстве недостаточно места.':e?.message||'Проверь файл.')}
  packBusy=false;refreshPacks(status);
 });
 M.load().then(()=>{packReady=true;packBusy=false;refreshPacks()}).catch(()=>{
  packBusy=false;refreshPacks('Локальное хранилище недоступно. Текстовые квизы работают как обычно.');
 });
}
// Keep game subpage on navigation away; session persisted immediately on every answer.
window.addEventListener('pagehide',persist);
})();
