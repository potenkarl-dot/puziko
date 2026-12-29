/* Local-only media packs. User-chosen files never leave this browser. */
(function(root){
'use strict';
const DB='puziko.quiz.media.v1', STORE='packs', MAX=64*1024*1024;
const TOKEN=/^[a-z0-9][a-z0-9_-]{0,79}$/;
const validToken=v=>typeof v==='string'&&TOKEN.test(v);
const genreTags=new Set(['drama','crime','comedy','scifi','action','history','thriller','romance']);
const enc=/^[A-Za-z0-9+/]+={0,2}$/;
const formats={plain:['По кадру','Угадай фильм по кадру.'],mono:['Чёрно-белый кадр','Угадай фильм по чёрно-белому кадру.'],detail:['Фрагмент кадра','Угадай фильм по увеличенному фрагменту.'],blur:['Размытый кадр','Угадай фильм по слегка размытому кадру.'],pair:['Два кадра','Какому фильму или серии фильмов принадлежат эти кадры?']};
const fail=msg=>{throw new Error(msg)};
const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
function validatePack(raw){
 if(!raw||raw.format!=='puziko-media-pack'||raw.version!==1||!validToken(raw.id)||!str(raw.title,100))fail('Неизвестный формат медиапакета.');
 if(!Array.isArray(raw.questions)||!raw.questions.length||raw.questions.length>3000||!raw.assets||typeof raw.assets!=='object'||Array.isArray(raw.assets))fail('Некорректный список вопросов или файлов.');
 const assets={},questions=[],ids=new Set();let bytes=0;
 const entries=Object.entries(raw.assets);
 if(!entries.length||entries.length>2000)fail('Некорректное число изображений.');
 for(const [id,value] of entries){
  if(!validToken(id)||!value||value.type!=='image/jpeg'||typeof value.base64!=='string'||value.base64.length>2*1024*1024||value.base64.length%4!==0||!enc.test(value.base64))fail('Некорректное изображение.');
  let s;try{s=atob(value.base64)}catch{fail('Изображение повреждено.')}
  if(s.length<4||s.charCodeAt(0)!==255||s.charCodeAt(1)!==216||s.charCodeAt(s.length-2)!==255||s.charCodeAt(s.length-1)!==217)fail('Изображение не является JPEG.');
  bytes+=s.length;if(bytes>MAX)fail('Медиапакет слишком большой.');
  const b=Uint8Array.from(s,c=>c.charCodeAt(0));assets[id]=new Blob([b],{type:'image/jpeg'});
 }
 for(const q of raw.questions){
  if(!q||!validToken(q.id)||ids.has(q.id)||!str(q.answer,180)||!str(q.work,180)||!Array.isArray(q.distractors)||q.distractors.length!==3||!q.distractors.every(x=>str(x,180))||new Set([q.answer,...q.distractors].map(x=>x.trim().toLowerCase())).size!==4||![1,2,3].includes(q.level)||!Number.isInteger(q.year)||q.year<1900||q.year>2100||!Object.hasOwn(formats,q.style)||!Array.isArray(q.images)||q.images.length!==(q.style==='pair'?2:1)||!q.images.every(x=>typeof x==='string'&&Object.hasOwn(assets,x))||(q.style==='pair'&&q.images[0]===q.images[1]))fail('Некорректный вопрос в медиапакете.');
  ids.add(q.id);
  const [format,prompt]=formats[q.style];
  questions.push({id:'local-'+raw.id+'-'+q.id,work:'local-film:'+q.work,section:'film',tags:['local-media',...(Array.isArray(q.tags)?[...new Set(q.tags.filter(t=>genreTags.has(t)))]:[])],year:q.year,level:q.level,format,prompt,answer:q.answer,distractors:q.distractors,explanation:str(q.explanation,400)?q.explanation:q.answer+' · '+q.year,media:{type:'local-image',pack:raw.id,images:q.images,style:q.style}});
 }
 return {id:raw.id,title:raw.title,questions,assets,bytes};
}
let dbPromise,packs=[];
function db(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  if(!root.indexedDB){reject(new Error('Локальное хранилище недоступно.'));return}
  const r=root.indexedDB.open(DB,1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:'id'})};
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbPromise=null};resolve(r.result)};
  r.onerror=()=>reject(r.error||new Error('Не удалось открыть хранилище.'));
  r.onblocked=()=>reject(new Error('Закрой другие вкладки Пузико и повтори.'));
 }).catch(e=>{dbPromise=null;throw e});
 return dbPromise;
}
async function load(){
 const d=await db();
 const all=await new Promise((resolve,reject)=>{
  const t=d.transaction(STORE,'readonly'),r=t.objectStore(STORE).getAll();
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);t.onabort=()=>reject(t.error);
 });
 packs=all;return summary();
}
async function write(action){
 const d=await db();
 await new Promise((resolve,reject)=>{
  const t=d.transaction(STORE,'readwrite');
  t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||new Error('Сохранение отменено.'));
  action(t.objectStore(STORE));
 });
}
async function install(file){
 if(!file||file.size>MAX)fail('Выбери JSON-медиапакет размером до 64 МБ.');
 let raw;try{raw=JSON.parse(await file.text())}catch{fail('Не удалось прочитать JSON-медиапакет.')}
 const p=validatePack(raw);
 if(!packs.some(x=>x.id===p.id)&&packs.length>=12)fail('Можно хранить до 12 пакетов. Сначала удали ненужный.');
 await write(s=>s.put(p));packs=[...packs.filter(x=>x.id!==p.id),p];
 return summary();
}
async function remove(id){await write(s=>s.delete(id));packs=packs.filter(x=>x.id!==id);return summary()}
function summary(){return packs.map(p=>({id:p.id,title:p.title,count:p.questions.length,bytes:p.bytes}))}
function questions(){return packs.flatMap(p=>p.questions)}
function getBlob(pack,id){const b=packs.find(x=>x.id===pack)?.assets?.[id];return b instanceof Blob?b:null}
const api={validatePack,load,install,remove,summary,questions,getBlob};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PuzikoMedia=api;
})(typeof globalThis!=='undefined'?globalThis:this);
