/* Quiz question generator and ticket catalogue, with no network calls. */
(function(root){
'use strict';
const data=typeof module!=='undefined'&&module.exports?require('./quiz-data.js'):root.PuzikoQuizData;
const cinema=[...data.films,...data.series,...data.animation];
const music=[...data.music,...data.classical];
const all=[...cinema,...music];
const unique=a=>[...new Set(a.filter(Boolean))];
function hash(s){let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
function shuffle(a,rng=Math.random){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function seeded(seed){let n=parseInt(hash(seed),36)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const has=(r,...tags)=>tags.some(t=>r.tags?.includes(t));
const sameEra=(a,b)=>Math.floor(a.year/10)===Math.floor(b.year/10);
const similar=(a,b)=>(a.kind===b.kind?5:0)+(sameEra(a,b)?3:0)+(a.tags?.filter(x=>b.tags?.includes(x)).length||0)*2;
const favorite=['Квентин Тарантино','Гай Ричи','Дэвид Линч','Стэнли Кубрик','Алексей Балабанов'];
const byKind=r=>r.kind==='classical'?'music':r.kind;
const workId=r=>r.kind+':'+hash(r.title+'|'+(r.artist||r.year));
const sectionLabel={film:'фильм',series:'сериал',animation:'мультфильм'};
// Explicit cast pools for the current catalogue. Unclassified people are never
// used as filler: new actors must be added intentionally, not guessed by name.
const actorGroups=new Map([
 ...[
  "Агния Кузнецова","Аида Тумутова","Айо Эдебири","Ана де Армас","Аня Тейлор-Джой","Аня Чалотра","Аулии Кравальо",
  "Бонни Хант","Бритт Лауэр","Гвинет Пэлтроу","Гленн Клоуз","Дакота Фэннинг","Деми Мур","Дженна Ортега",
  "Дженнифер Энистон","Джессика Честейн","Джина Дэвис","Джиннифер Гудвин","Джоан Аллен","Джоди Фостер","Джулия Робертс",
  "Дрю Бэрримор","Дэйви Чейз","Зендея","Зои Белл","Зои Салдана","Идина Мензел","Изабелла Росселлини",
  "Ингеборга Дапкунайте","Кара Хэйуорд","Каролина Айххорн","Кая Скоделарио","Кейт Уинслет","Кристен Белл","Кэмерон Диас",
  "Кэри Маллиган","Кэрри-Энн Мосс","Кэтрин Зета-Джонс","Кэтрин О’Хара","Лиза Эдельстайн","Лили Джеймс","Линда Хэмилтон",
  "Лора Дерн","Лора Линни","Лора Хэрринг","Лори Петти","Люси Лью","Магда Шубански","Майки Мэдисон",
  "Маргарет Куолли","Марго Робби","Милли Бобби Браун","Минг-На Вэнь","Минни Драйвер","Мишель Йео","Мэнди Мур",
  "Мэри Элизабет Уинстэд","Наоми Аки","Наоми Уоттс","Натали Портман","Николетта Браски","Николь Кидман","Нуми Рапас",
  "Одри Тоту","Оливия Колман","Оливия Кук","Патриция Аркетт","Пейдж О’Хара","Пэм Гриер","Ребекка Фергюсон",
  "Рената Литвинова","Риз Уизерспун","Робин Райт","Розали Чан","Розамунд Пайк","Рэй Сихорн","Салли Хокинс",
  "Сандра О","Сигурни Уивер","Сисси Спейсек","Скарлетт Йоханссон","Стефани Беатрис","Сьюзен Сарандон","Тери Хэтчер",
  "Тина Фей","Ума Турман","Урсула Корберо","Филлис Смит","Франческа Аннис","Фрэнсис Макдорманд","Хейли Стайнфелд",
  "Хелен Хант","Холли Хантер","Шарлиз Терон","Шелли Дюваль","Шерил Ли","Шэрон Стоун","Эванджелин Лилли",
  "Элисса Найт","Элла Пернелл","Эллен Дедженерес","Эми Адамс","Эми Полер","Эмили Блант","Эмили Уотсон",
  "Эмилия Кларк","Эмма Майерс","Эмма Стоун","Эмма Уотсон","Энди Макдауэлл","Энн Хэтэуэй",
 ].map(n=>[n,'f']),
 ...[
  "Аарон Пол","Адам Скотт","Алан Рикман","Александр Мосин","Александр Яценко","Алексей Панин","Алексей Полуян",
  "Алексей Чадов","Алешандри Родригис","Аль Пачино","Альберт Брукс","Альваро Морте","Арми Хаммер","Арнольд Шварценеггер",
  "Бен Аффлек","Бен Бёртт","Бен Кингсли","Бен Стиллер","Бенедикт Камбербэтч","Билл Мюррей","Билл Пуллман",
  "Билли Кристал","Боб Оденкёрк","Боб Хоскинс","Брайан Кокс","Брайан Крэнстон","Брэд Питт","Брюс Уиллис",
  "Вагнер Моура","Вигго Мортенсен","Виктор Сухоруков","Винсент Д’Онофрио","Вуди Харрельсон","Гай Пирс","Гаэль Гарсиа Берналь",
  "Генри Кавилл","Генри Томас","Дар Салим","Дастин Хоффман","Дж. К. Симмонс","Джанкарло Эспозито","Джаред Гилман",
  "Джаред Харрис","Джей Барушель","Джейк Джилленхол","Джейк Джонсон","Джейми Фокс","Джеймс Кромвелл","Джеймс Эрл Джонс",
  "Джейсон Бейтман","Джейсон Джеймс Рихтер","Джейсон Сигел","Джейсон Стейтем","Джейсон Флеминг","Джейсон Шварцман","Джек Блэк",
  "Джек Куэйд","Джек Николсон","Джерард Батлер","Джереми Айронс","Джереми Аллен Уайт","Джереми Ирвин","Джереми Реннер",
  "Джереми Стронг","Джесси Айзенберг","Джефф Бриджес","Джефф Дэниелс","Джим Керри","Джим Парсонс","Джин Хэкмен",
  "Джо Пеши","Джозеф Гордон-Левитт","Джон Войт","Джон Гудман","Джон Гудмен","Джон Дэвид Вашингтон","Джон Красински",
  "Джон Легуизамо","Джон Траволта","Джон Хёрт","Джона Хилл","Джонни Галэки","Джонни Депп","Джордан Нагаи",
  "Джордж Клуни","Джош Бролин","Джош Рэднор","Джуд Лоу","Дмитрий Дюжев","Дуэйн Джонсон","Дэвид Кэррадайн",
  "Дэмсон Идрис","Дэниел Крейг","Дэниел Рэдклифф","Закари Ливай","Ирфан Хан","Итан Хоук","Иэн Келли",
  "Иэн Маккеллен","Кайл Маклахлен","Карл Урбан","Карл Уэзерс","Ке Хюи Куан","Киану Ривз","Киллиан Мёрфи",
  "Ким Сан-гён","Кит Харингтон","Космо Джарвис","Крейг Т. Нельсон","Крис Рок","Крис Сандерс","Крис Сарандон",
  "Кристиан Бэйл","Кристиан Слейтер","Кристоф Вальц","Кристофер Ллойд","Курт Рассел","Леандру Фирмину","Леонардо Ди Каприо",
  "Леонид Бичевин","Ли Джон-джэ","Лиам Нисон","Лоренс Фишбёрн","Лу Романо","Луис Хофман","Майк Майерс",
  "Майкл Б. Джордан","Майкл Бин","Майкл Джей Фокс","Майкл Кларк Дункан","Майкл Сера","Майкл Фассбендер","Майлз Теллер",
  "Маколей Калкин","Марк Руффало","Марк Эйдельштейн","Мартин Фримен","Матьё Кассовиц","Мена Массуд","Микаэл Нюквист",
  "Михаил Скрябин","Морган Фримен","Мэтт Деймон","Мэтт Смит","Мэттью Бродерик","Мэттью Макконахи","Мэттью Модайн",
  "Мэттью Фокс","Ник Фрост","Николас Кейдж","Нил Патрик Харрис","Норман Ридус","Олег Гаркуша","Омар Си",
  "Орландо Блум","Осси Дэвис","Оуэн Уилсон","Пак Хэ-су","Паттон Освальт","Педро Паскаль","Пол Андерсон",
  "Пэдди Консидайн","Райан Гослинг","Рами Малек","Рассел Кроу","Ричард Гир","Ричард Фарнсуорт","Робби Бенсон",
  "Роберт Дауни — младший","Роберт Де Ниро","Роберт Паттинсон","Роберто Бениньи","Робин Уильямс","Рутгер Хауэр","Рэй Лиотта",
  "Рэй Романо","Рэй Уайз","Рэйф Файнс","Саймон Пегг","Сергей Бодров — младший","Сергей Маковецкий","Скотт Уайнгер",
  "Сон Кан-хо","Стеллан Скарсгард","Стив Карелл","Сурадж Шарма","Сэм Нилл","Сэм Уортингтон","Сэмюэл Л. Джексон",
  "Тай Шеридан","Тео Джеймс","Тим Аллен","Тим Роббинс","Тим Рот","Тимоти Шаламе","Том Круз",
  "Том Уилкинсон","Том Харди","Том Хэнкс","Томас Броди-Сангстер","Тони Голдуин","Тони Револори","Уилл Смит",
  "Уилл Феррелл","Уильям Х. Мэйси","Уолтон Гоггинс","Финн Вулфхард","Финн Уайтхед","Франсуа Клюзе","Хавьер Бардем",
  "Харви Кейтель","Харрисон Форд","Хироюки Санада","Хит Леджер","Хоакин Феникс","Холт Маккэллани","Хью Бонневилль",
  "Хью Джекман","Хью Лори","Хьюго Уивинг","Чарли Ханнэм","Чарльз Гродин","Чхве Мин-сик","Чхве У-щик",
  "Шамеик Мур","Эд Аснер","Эдвард Нортон","Эдди Мерфи","Элайджа Вуд","Эндрю Гарфилд","Эндрю Линкольн",
  "Энсел Элгорт","Энтони Гонсалес","Энтони Хопкинс","Ю Джи-тхэ",
 ].map(n=>[n,'m'])
]);
const actorGroup=n=>actorGroups.get(n)||null;
// A and B are cast credits, not guaranteed to match the named character.
const roleActorOverrides={
 'film-49':'Линда Хэмилтон',
 'film-51':'Линда Хэмилтон',
 'film-71':'Розамунд Пайк',
 'series-4':'Мэтт Смит',
 'series-12':'Джим Парсонс'
};
const actorFor=r=>roleActorOverrides[r.id]||r.a;
const animeRoles={
 'animation-32':'f','animation-33':'f','animation-34':'f',
 'animation-35':'m','animation-36':'f','animation-37':'f','animation-38':'m'
};
const roleGroup=r=>animeRoles[r.id]||actorGroup(actorFor(r));
const canonicalActor=n=>n==='Джон Гудмен'?'Джон Гудман':n;
const quote=n=>'«'+String(n).replace(/«/g,'„').replace(/»/g,'“')+'»';
const workType=r=>r.kind==='series'?'сериале':r.kind==='animation'?'мультфильме':'фильме';
const market=r=>has(r,'russian')?'ru':(['film-102','film-103','film-104','series-16'].includes(r.id)?'kr':'other');
function rankFor(r,x){
 return (r.kind===x.kind?8:0)+(market(r)===market(x)?12:0)+
  Math.max(0,8-Math.abs(r.year-x.year)*.5)+(r.tags?.filter(t=>t!=='russian'&&x.tags?.includes(t)).length||0)*4;
}
function rankedChoices(entries,seed,canonical=x=>x){
 const seen=new Set(),distinct=[];
 // Subtle deterministic jitter breaks ties; choose among the closest candidates only.
 const rnd=seeded(seed);
 const ranked=entries.map(e=>({...e,score:e.score+rnd()*2})).sort((a,b)=>b.score-a.score);
 for(const e of ranked){const k=canonical(e.value);if(seen.has(k))continue;seen.add(k);distinct.push(e)}
 return shuffle(distinct.slice(0,6),seeded(seed+'-pick')).slice(0,3).map(e=>e.value);
}
// These are former child cast credits; don't pit them against obvious adult
// roles in the same early period. If the pool is too small, keep same-group
// names rather than fabricate a new credit.
const youngCreditUntil={
 'Дрю Бэрримор':1990,'Генри Томас':1990,'Маколей Калкин':1998,
 'Дэниел Рэдклифф':2008,'Эмма Уотсон':2008,'Джейсон Джеймс Рихтер':1998,
 'Джаред Гилман':2018,'Кара Хэйуорд':2018,'Милли Бобби Браун':2021,
 'Финн Вулфхард':2021,'Дэйви Чейз':2009,'Джордан Нагаи':2015,
 'Энтони Гонсалес':2023
};
function actorChoices(r,answer,variant){
 const group=actorGroup(answer);
 if(!group)return [];
 // Explicit same-era alternatives for the example with multiple generations of cast.
 if(r.id==='film-135')return variant==='cast'?
  ['Наоми Уоттс','Николь Кидман','Шарлиз Терон']:
  ['Эми Адамс','Лора Дерн','Джулия Робертс'];
 const excluded=new Set([r.a,r.b,answer].map(canonicalActor));
 const credits=cinema.filter(x=>(r.kind==='animation')===(x.kind==='animation'))
  .flatMap(x=>[x.a,x.b].filter(n=>n&&actorGroup(n)===group&&!excluded.has(canonicalActor(n)))
   .map(n=>({value:canonicalActor(n),score:rankFor(r,x),market:market(x),year:x.year})));
 // Where possible, retain the original cinema market (for example Russian or Korean).
 const sameMarket=credits.filter(x=>x.market===market(r));
 let selected=r.kind!=='animation'&&market(r)!=='other'&&new Set(sameMarket.map(x=>x.value)).size>=3?sameMarket:credits;
 const answerYoung=!!youngCreditUntil[answer]&&r.year<=youngCreditUntil[answer];
 const agePeers=selected.filter(x=>answerYoung=== (!!youngCreditUntil[x.value]&&r.year<=youngCreditUntil[x.value]));
 if(new Set(agePeers.map(x=>x.value)).size>=3)selected=agePeers;
 const near=selected.filter(x=>Math.abs(x.year-r.year)<=10);
 if(new Set(near.map(x=>x.value)).size>=3)selected=near;
 return rankedChoices(selected,workId(r)+'-'+variant,canonicalActor);
}
function characterChoices(r,family){
 const group=roleGroup(r);
 if(!group)return [];
 const others=family.filter(x=>x!==r&&x.role&&x.role!==r.role&&x.clue!==r.clue&&roleGroup(x)===group)
  .map(x=>({value:x.role,score:rankFor(r,x)}));
 return rankedChoices(others,workId(r)+'-role');
}

const BANK=[],keys=new Set();
let localQuestions=[];
function setLocalQuestions(questions){localQuestions=Array.isArray(questions)?questions.slice():[];}
let built=false;
function add(r,code,level,format,prompt,answer,wrong,explanation,extra={},legacy=null){
 answer=String(answer||'').trim();if(!answer)return;
 const pool=unique(wrong.map(x=>String(x||'').trim())).filter(x=>x.toLowerCase()!==answer.toLowerCase());
 if(pool.length<3)return;
 // Preserve IDs and deduplication from v7 when wording or a wrong key is corrected.
 const key=legacy?legacy.prompt+'|'+legacy.answer:prompt+'|'+answer;if(keys.has(key))return;keys.add(key);
 const id=byKind(r)+'-'+hash(code+'|'+key);
 const distractors=shuffle(pool,seeded(id)).slice(0,3);
 BANK.push({id,work:workId(r),section:byKind(r),tags:r.tags||[],year:r.year,director:r.director||'',level,format,prompt,answer,distractors,explanation,...extra});
}
function other(r,list,field,exclude=()=>false){
 // Similar titles/artists first, with stable random tie breaking.
 return shuffle(list.filter(x=>x!==r&&!exclude(x)&&x[field]),seeded(workId(r)+field))
  .sort((a,b)=>similar(r,b)-similar(r,a)).slice(0,40).map(x=>x[field]);
}
function yearOptions(year){return [-5,-4,-3,-2,-1,1,2,3,4,5].map(x=>year+x).filter(x=>x>=1900&&x<=2026)}
const movieExplanation=r=>r.title+' · '+r.year+(r.director?' · '+r.director:'')+(r.a?' · '+r.a:'');
function ensureBank(){
if(built)return;built=true;
for(const r of cinema){
 const family=cinema.filter(x=>x.kind===r.kind),kind=sectionLabel[r.kind],desc=movieExplanation(r);
 if(r.clue)add(r,'plot',1,'По сюжету','Как называется '+kind+'?\n'+r.clue,r.title,other(r,family,'title'),desc);
 // Rebus: short emoji combinations only; ensure no competing identical rebus.
 if(r.emoji&&[...r.emoji.replace(/[\uFE0F\u200D]/g,'')].length>=2)
  add(r,'emoji',1,'Эмодзи-ребус','Угадай '+kind+' по эмодзи:',r.title,other(r,family,'title',x=>x.emoji===r.emoji),desc,{emoji:r.emoji});
 if(r.a&&r.b){
  add(r,'casttitle',2,'По касту','В каком '+(r.kind==='series'?'сериале':r.kind==='animation'?'мультфильме':'фильме')+' '+r.year+' года '+(r.kind==='animation'?'в оригинальной озвучке участвовали':'снимались')+' '+r.a+' и '+r.b+'?',r.title,other(r,family,'title',x=>[x.a,x.b].includes(r.a)&&[x.a,x.b].includes(r.b)),desc);
 }
 if(r.director){
  add(r,'director',2,'Режиссёры','Кто указан как режиссёр или режиссёрская команда «'+r.title+'» ('+r.year+')?',r.director,other(r,family,'director',x=>x.director===r.director||x.director.includes(r.director)||r.director.includes(x.director)),desc);
  add(r,'directorfilm',3,'Фильмография','Какая из этих картин входит в фильмографию?\nРежиссура: '+r.director+'.',r.title,other(r,family,'title',x=>!x.director||x.director===r.director||x.director.includes(r.director)||r.director.includes(x.director)),desc,{}, {prompt:'Какую из этих картин снял(и) '+r.director+'?',answer:r.title});
 }
 if(r.role){
  const performer=actorFor(r),roleDesc=r.role+(performer?' — '+performer:'')+' · '+quote(r.title)+' ('+r.year+').';
  if(r.clue)add(r,'cluerole',3,'Детали сюжета','Кто из перечисленных персонажей появляется в произведении по этому сюжету?\n'+r.clue,r.role,characterChoices(r,family),roleDesc);
  add(r,'character',2,'Персонажи','В каком '+workType(r)+' '+r.year+' года есть персонаж '+quote(r.role)+'?',r.title,other(r,family,'title',x=>x.role===r.role),roleDesc,{}, {prompt:'В каком произведении '+r.year+' года есть персонаж '+r.role+'?',answer:r.title});
  if(performer){
   const oldHard=(r.kind==='animation'?'Кто озвучил персонажа в оригинальной версии':'Кто сыграл персонажа')+' «'+r.role+'» в произведении '+r.year+' года?';
   const hard=(r.kind==='animation'?'Кто озвучил этого персонажа в оригинальной версии мультфильма':'Кто исполнил эту роль в '+workType(r))+' '+r.year+' года?\nПерсонаж: '+r.role+'.';
   // Voice acting can differ from singing/child portrayals; use the recorded credited role.
   add(r,'actor',3,r.kind==='animation'?'Оригинальная озвучка':'Актёры',hard,performer,actorChoices(r,performer,'actor'),roleDesc,{}, {prompt:oldHard,answer:r.a});
  }
 }
 // Avoid contradictory alternate premiere dates for a handful of titles.
 if(!['Джентльмены','V — значит вендетта'].includes(r.title))
  add(r,'year',3,'Год выпуска',(r.kind==='series'?'В каком году стартовал сериал':'Каков год выпуска')+' «'+r.title+'»?',String(r.year),yearOptions(r.year).map(String),desc);
 if(actorFor(r)&&r.role){
  const performer=actorFor(r);
  const oldPrompt=(r.kind==='animation'?'Кто озвучил в оригинале':'Кто сыграл')+' «'+r.role+'» в «'+r.title+'»?';
  const prompt=(r.kind==='animation'?'Кто озвучил персонажа':'Кто исполнил роль персонажа')+' '+quote(r.role)+' в '+workType(r)+' '+quote(r.title)+(r.kind==='animation'?' (оригинальная озвучка)':'')+'?';
  add(r,'cast',1,r.kind==='animation'?'Озвучка':'Кто снимался?',prompt,performer,actorChoices(r,performer,'cast'),r.role+' — '+performer+' · '+quote(r.title)+' ('+r.year+').',{}, {prompt:oldPrompt,answer:r.a});
 }
 // Easy era question is only used as a fallback for thin tickets.
 if(r.year) add(r,'decade',1,'Эпохи','В каком десятилетии '+(r.kind==='series'?'появился сериал':'вышел фильм')+' «'+r.title+'»?',Math.floor(r.year/10)*10+'-е',['1980-е','1990-е','2000-е','2010-е','2020-е'],desc);
}
for(const r of music){
 const isClassic=r.kind==='classical',family=isClassic?data.classical:data.music,desc=r.artist+' — '+r.title+(r.album?' · «'+r.album+'» ('+r.year+')':'');
 const similarArtists=other(r,family,'artist',x=>x.artist===r.artist);
 if(isClassic){
  add(r,'composer',1,'Композиторы','Кто написал «'+r.title+'»?',r.artist,similarArtists,desc);
  add(r,'work',2,'Классические произведения','Какое произведение принадлежит '+r.artist+'?',r.title,other(r,family,'title',x=>x.artist===r.artist),desc);
  add(r,'era-classic',3,'Музыкальные эпохи','К какому десятилетию относится премьера произведения «'+r.title+'» ('+r.artist+')?',Math.floor(r.year/10)*10+'-е',['1900-е','1910-е','1920-е','1930-е','1940-е','1950-е','1960-е','1970-е','1980-е','1990-е'],r.title+' — '+r.year+'.');
  continue;
 }
 const parenthetical=r.album?' (альбом «'+r.album+'»)':' (известная версия '+r.year+' года)';
 add(r,'artist',1,'Угадай исполнителя','Кто записал «'+r.title+'»'+parenthetical+'?',r.artist,similarArtists,desc);
 // A different recording of a song can have covers; anchor the answer to artist.
 const oldTrack='Какой из этих треков записал(а) '+r.artist+(r.album?' (альбом «'+r.album+'»)':' ('+r.year+')')+'?';
 add(r,'track',2,'Песни и исполнители','Какой из этих треков записан этим исполнителем?\n'+r.artist+(r.album?' · альбом '+quote(r.album):' · '+r.year),r.title,other(r,family,'title',x=>x.artist===r.artist),desc,{}, {prompt:oldTrack,answer:r.title});
 if(r.album){
  add(r,'albumArtist',1,'Угадай по альбому','Кто выпустил альбом «'+r.album+'» ('+r.year+')?',r.artist,similarArtists,r.artist+' — «'+r.album+'», '+r.year+'.');
  add(r,'album',2,'Альбомы','На каком из этих альбомов есть '+quote(r.title)+'?\nИсполнитель: '+r.artist+'.',r.album,(unique(family.filter(x=>x.artist===r.artist&&x.album&&x.album!==r.album).map(x=>x.album)).length>=3?unique(family.filter(x=>x.artist===r.artist&&x.album&&x.album!==r.album).map(x=>x.album)):other(r,family,'album',x=>x.album===r.album||x.artist===r.artist)),desc,{}, {prompt:'На каком из этих альбомов '+r.artist+' есть «'+r.title+'»?',answer:r.album});
  add(r,'albumTrack',3,'Трек-лист','Какой трек вошёл в альбом «'+r.album+'» ('+r.artist+')?',r.title,other(r,family,'title',x=>x.artist===r.artist||x.album===r.album),desc);
  if(!has(r,'russian'))add(r,'albumYear',3,'Хронология музыки','В каком году вышел альбом «'+r.album+'» ('+r.artist+')?',String(r.year),yearOptions(r.year).map(String),r.artist+' — «'+r.album+'», '+r.year+'.');
 }
 add(r,'era',2,'Музыкальные эпохи','К какому десятилетию относится '+(r.album?'альбом с треком':'указанная известная запись')+' «'+r.title+'» ('+r.artist+')?',Math.floor(r.year/10)*10+'-е',['1950-е','1960-е','1970-е','1980-е','1990-е','2000-е','2010-е','2020-е'],desc+(r.album?'':' · '+r.year));
 if(!r.album&&!has(r,'russian'))add(r,'release',3,'Хронология музыки','В каком году вышла известная запись «'+r.title+'» ('+r.artist+')?',String(r.year),yearOptions(r.year).map(String),desc+' · '+r.year);
 // Hard artist question based on two tracks from the same performer.
 const partner=family.find(x=>x!==r&&x.artist===r.artist&&x.title!==r.title&&x.album!==r.album);
 if(partner)add(r,'twoTracks',3,'Два трека — один артист','Какой исполнитель записал обе композиции: «'+r.title+'» и «'+partner.title+'»?',r.artist,similarArtists,r.artist+' — «'+r.title+'» и «'+partner.title+'».');
}
for(const q of data.custom){
 if(!q||![1,2,3].includes(q.level)||!q.prompt||!q.answer||!Array.isArray(q.distractors)||q.distractors.length!==3||unique([q.answer,...q.distractors]).length!==4)continue;
 BANK.push({work:q.work||q.id,tags:[],...q,id:'custom-'+q.id});
}
}
const CATEGORY=[
 {id:'film',title:'Фильмы',emoji:'🎬',description:'Кино разных эпох',sections:['film']},
 {id:'screen',title:'Фильмы и сериалы',emoji:'🍿',description:'Большой экран и популярные сериалы',sections:['film','series']},
 {id:'series',title:'Сериалы',emoji:'📺',description:'Самые известные сериалы XXI века',sections:['series']},
 {id:'animation',title:'Мультфильмы',emoji:'🧸',description:'Disney, Pixar, DreamWorks и аниме',sections:['animation']},
 {id:'music',title:'Музыка',emoji:'🎧',description:'От классики до современных хитов',sections:['music']},
 {id:'mix',title:'Большой микс',emoji:'🎲',description:'Кино, мультфильмы и музыка вперемешку',sections:['film','series','animation','music']}
];
const ticket=(id,title,emoji,desc,test=()=>true)=>({id,title,emoji,desc,test});
const decades=[1980,1990,2000,2010,2020];
const filmTickets=[
 ticket('all','Большой кинобилет','🎬','Все эпохи и жанры'),
 ticket('frames','Кино по кадрам','🖼️','Кадры из локальных медиапакетов',q=>has(q,'local-media')),
 ticket('framesretro','Ретро: по кадрам','📽️','Кино до 2000 года',q=>has(q,'local-media')&&q.year<2000),
 ticket('framesnew','Современное кино: по кадрам','🍿','Кино с 2000 года',q=>has(q,'local-media')&&q.year>=2000),
 ticket('favorites','Режиссёрская пятёрка','🎞️','Тарантино, Ричи, Кубрик, Линч, Балабанов',q=>favorite.includes(q.director)),
 ...favorite.map((director,i)=>ticket('director'+i,director,['💼','🃏','♟️','🌲','🎸'][i],'Фильмография и детали',q=>q.director===director)),
 ...decades.map(y=>ticket('film'+y,'Кино '+y+'-х','📽️','Фильмы своего десятилетия',q=>q.year>=y&&q.year<y+10)),
 ticket('crime','Криминал и детективы','🔎','Ограбления, тайны, расследования',q=>has(q,'crime','mystery','thriller')),
 ticket('fantasy','Фантастика и фэнтези','🚀','Другие миры и невероятные приключения',q=>has(q,'scifi','fantasy')),
 ticket('comedy','Комедии и романтика','😄','Лёгкие и романтические фильмы',q=>has(q,'comedy','romance')),
 ticket('drama','Драмы и история','🎭','Большие истории и исторические картины',q=>has(q,'drama','history','war')),
 ticket('action','Боевики и приключения','🏍️','Погони, путешествия, экшен',q=>has(q,'action','adventure','western')),
 ticket('horror','Ужасы и триллеры','🌙','Мистики и напряжение',q=>has(q,'horror','thriller')),
 ticket('russian','Наше кино','🇷🇺','Российские картины',q=>has(q,'russian')),
 ticket('animals','Звери на экране','🐾','Фильмы с животными и необычными питомцами',q=>has(q,'animal')),
 ticket('casting','Актёрский состав','🎭','Актёры, каст и герои',q=>['По касту','Кто снимался?','Актёры','Персонажи'].includes(q.format)),
 ticket('shots','Сюжет и детали','💡','Описания, ребусы, детали, животные',q=>['По сюжету','Эмодзи-ребус','Детали сюжета','По животному','Персонажи'].includes(q.format))
];
const seriesTickets=[
 ticket('all','Популярные сериалы','📺','Главные сериальные хиты XXI века'),
 ticket('s00','Сериалы 2000-х','📼','С начала XXI века',q=>q.year>=2000&&q.year<2010),
 ticket('s10','Сериалы 2010-х','📱','Телевизионные хиты десятилетия',q=>q.year>=2010&&q.year<2020),
 ticket('s20','Сериалы 2020-х','🍿','Знакомые современные сериалы',q=>q.year>=2020),
 ticket('scrime','Детективы и криминал','🔎','Расследования и криминальные истории',q=>has(q,'crime','mystery','thriller')),
 ticket('sfantasy','Фантастика и фэнтези','🐉','Миры за пределами реальности',q=>has(q,'fantasy','scifi')),
 ticket('scomedy','Сюжеты и комедии','😄','Драмы и комедийные сериалы',q=>has(q,'comedy','drama'))
];
const animationTickets=[
 ticket('all','Мультмикс','🧸','Все студии и эпохи'),
 ticket('disney','Disney','🏰','Принцессы и приключения',q=>has(q,'disney')),
 ticket('pixar','Pixar','💡','Игрушки, эмоции, роботы и многое другое',q=>has(q,'pixar')),
 ticket('dreamworks','DreamWorks','🐉','Огры, панды, драконы',q=>has(q,'dreamworks')),
 ticket('anime','Аниме','🌸','Миядзаки и Синкай',q=>has(q,'anime')),
 ticket('animals','Звери и друзья','🐾','Мультфильмы с животными',q=>has(q,'animal')),
 ticket('new','Мультфильмы XXI века','🎨','С 2000 года',q=>q.year>=2000)
];
const musicTickets=[
 ticket('all','Музыкальный микс','🎧','Разные жанры и десятилетия'),
 ticket('russian','Русскоязычная музыка','🇷🇺','Рок, поп, рэп и шансон',q=>has(q,'russian')&&!has(q,'classical')),
 ticket('foreign','Зарубежные хиты','🌍','Популярная музыка из разных стран',q=>!has(q,'russian','classical')),
 ticket('xx','Двадцатый век','📻','Музыка 1900–1999',q=>q.year<2000),
 ticket('xxi','Двадцать первый век','🎧','Музыка с 2000 года',q=>q.year>=2000),
 ...[1950,1960,1970,1980,1990,2000,2010,2020].map(y=>ticket('music'+y,y+'-е','💿','Хиты десятилетия',q=>q.year>=y&&q.year<y+10)),
 ticket('rock','Рок и альтернативная сцена','🎸','Классический рок, инди, панк',q=>has(q,'rock','punk','indie')),
 ticket('metal','Тяжёлая музыка','🤘','Метал и тяжёлый рок',q=>has(q,'metal')),
 ticket('pop','Поп и диско','✨','Танцевальные и поп-хиты',q=>has(q,'pop','disco','funk')),
 ticket('rap','Рэп и хип-хоп','🎤','Русская и зарубежная сцена',q=>has(q,'rap')),
 ticket('electronic','Электроника','🎛️','Техно, танцевальная музыка и трип-хоп',q=>has(q,'electronic')),
 ticket('soul','Джаз, соул и R&B','🎷','Духовые, грув и вокал',q=>has(q,'jazz','soul')),
 ticket('country','Фолк, кантри и акустика','🪕','От классики кантри до инди-фолка',q=>has(q,'country','folk')),
 ticket('global','Латино, K-pop, регги','🌴','Хиты мира',q=>has(q,'latin','kpop','reggae')),
 ticket('classical','Классика XX века','🎻','Композиторы и произведения',q=>has(q,'classical')),
 ticket('soundtrack','Кино и музыка','🎼','Композиторы фильмов и музыка из кино',q=>q.format==='Композиторы кино'||has(q,'soundtrack'))
];
function tickets(category){
 const cat=CATEGORY.find(x=>x.id===category);if(!cat)return [];
 if(category==='film')return filmTickets;
 if(category==='screen')return [
  ticket('all','Кино + сериалы','🍿','Вся экранная коллекция'),
  ...filmTickets.filter(t=>!t.id.startsWith('director')&&t.id!=='all'),
  ticket('popular','Популярные сериалы','📺','От культовых до современных',q=>q.section==='series')
 ];
 if(category==='series')return seriesTickets;
 if(category==='animation')return animationTickets;
 if(category==='music')return musicTickets;
 return [ticket('all','Всё вперемешку','🎲','Неожиданная смесь всех категорий'),ticket('screen','Экран и саундтреки','🍿','Кино, сериалы и музыка в кино',q=>q.section!=='music'||has(q,'soundtrack')),ticket('new','Современный микс','🌟','С 2000 года',q=>q.year>=2000),ticket('retro','Ретро','📼','До 2000 года',q=>q.year<2000)];
}
function pool(category,ticketId,level){
 ensureBank();
 const cat=CATEGORY.find(x=>x.id===category);
 if(!cat)return [];
 const t=tickets(category).find(x=>x.id===ticketId);if(!t)return [];
 return [...BANK,...localQuestions].filter(q=>(cat.sections.includes(q.section)||(category==='music'&&ticketId==='soundtrack'&&q.format==='Композиторы кино'))&&t.test(q)&&(!level||q.level===level));
}
function available(category){
 return tickets(category).filter(t=>pool(category,t.id).length>=4).map(t=>({...t,count:pool(category,t.id).length,levels:[1,2,3].map(l=>pool(category,t.id,l).length)}));
}
// Select diverse question formats and different works where possible.
// Unanswered question IDs are prioritized, but a small ticket can be replayed.
function buildDeck(category,ticketId,level,count,seen=[],rng=Math.random){
 const p=pool(category,ticketId,level),seenSet=new Set(seen),chosen=[],used=new Set(),works=new Set(),prompts=new Set(),counts={};
 count=Math.max(0,Math.min(p.length,count));
 const remaining=shuffle(p,rng);
 while(chosen.length<count){
  let best=-1,score=Infinity;
  for(let i=0;i<remaining.length;i++){
   const q=remaining[i];if(used.has(q.id))continue;
   // Prefer an unseen question and a different work before balancing formats.
   const rank=(seenSet.has(q.id)?100000:0)+(works.has(q.work)?1000:0)+(prompts.has(q.prompt)?25:0)+(counts[q.format]||0)*4;
   if(rank<score){score=rank;best=i}
  }
  if(best<0)break;
  const q=remaining[best];used.add(q.id);works.add(q.work);prompts.add(q.prompt);counts[q.format]=(counts[q.format]||0)+1;chosen.push(q);
 }
 // Interleave formats to keep every ticket varied rather than asking all years in a row.
 return chosen.map(q=>({...q,options:shuffle([q.answer,...q.distractors],rng)}));
}
function refreshDeck(deck,answeredCount){
 ensureBank();
 const bank=new Map(BANK.map(q=>[q.id,q]));
 return deck.map((old,i)=>{
  if(i<answeredCount||old.media)return old;
  const next=bank.get(old.id);
  if(!next)return old;
  const choices=[next.answer,...next.distractors];
  const sameChoices=old.options.length===4&&choices.every(c=>old.options.includes(c));
  if(old.prompt===next.prompt&&old.answer===next.answer&&old.explanation===next.explanation&&sameChoices)return old;
  return {...old,...next,options:sameChoices?old.options.slice():shuffle(choices,seeded(old.id+'-v8'))};
 });
}
const api={get BANK(){ensureBank();return [...BANK,...localQuestions]},setLocalQuestions,CATEGORY,tickets,available,pool,buildDeck,shuffle,refreshDeck,actorGroup,roleGroup};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PuzikoQuiz=api;
})(typeof globalThis!=='undefined'?globalThis:this);
