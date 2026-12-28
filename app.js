const $=id=>document.getElementById(id);
const defaults={name:'',reminders:false,times:{breakfast:'09:00',lunch:'13:00',dinner:'19:00'},lastAte:'',snooze:0,seen:{}};
let saved={};try{saved=JSON.parse(localStorage.getItem('puziko.settings.v1')||'{}')}catch{}
let state={...defaults,...saved,times:{...defaults.times,...saved.times},seen:{...saved.seen}};
const save=()=>{try{localStorage.setItem('puziko.settings.v1',JSON.stringify(state))}catch{}};
const localDay=()=>new Date().toLocaleDateString('sv-SE');
const messages=[
'Ты — моя любимая часть любого дня.',
'Ты не должна заслуживать отдых. Просто выдохни, солнышко.',
'Хочу, чтобы сегодня тебе встретилось что-нибудь очень хорошее.',
'Даже когда мы не рядом, я мысленно держу тебя за руку.',
'Не забывай, что ты очень-очень любима.',
'Мир стал чуточку уютнее, когда в нём появилась ты.',
'Пусть сегодня будет место для маленьких радостей.',
 'Чирик! Лимончик передаёт тебе обнимашки.',
'Лимончик знает: ты слаще самого сладкого фрукта.',
'Если день немного кислый, держи лимонную порцию любви! 🍋',
'Лимончик подкуплен твоим мальчиком: напоминает, что ты чудесная.'
];
const chirps=['Чирик! Лимончик рядом ♡','Почеши мне хохолок!','Ты моя любимая хозяйка!','Лимончик, но не кислый! 🍋','Мур… ой, я же попугай!','Цем-цем от Лимончика!','Лимонная доза любви ♡'];
let birdIndex=0,msgIndex=new Date().getDate()%messages.length,toastTimer,modalPrevFocus;
function showToast(t){$('toast').textContent=t;$('toast').classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.add('hidden'),4200)}
function showPage(p){if(!['home','messages','settings'].includes(p))p='home';document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===p));document.querySelectorAll('.nav-item').forEach(el=>{el.classList.toggle('active',el.dataset.page===p);if(el.dataset.page===p)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});window.scrollTo({top:0,behavior:'instant'})}
document.querySelectorAll('[data-page]').forEach(el=>el.addEventListener('click',()=>showPage(el.dataset.page)));
$('settingsTop').onclick=()=>showPage('settings');
document.querySelector('.brand').onclick=e=>{e.preventDefault();showPage('home')};
function showModal(emoji,title,message,button='Обнимаю ♡'){modalPrevFocus=document.activeElement;$('modalEmoji').textContent=emoji;$('modalTitle').textContent=title;$('modalText').textContent=message;$('modalOk').textContent=button;$('modalBackdrop').classList.remove('hidden');$('modalOk').focus()}
function closeModal(){$('modalBackdrop').classList.add('hidden');if(modalPrevFocus instanceof HTMLElement)modalPrevFocus.focus()}
$('closeModal').onclick=closeModal;$('modalOk').onclick=closeModal;
$('modalBackdrop').onclick=e=>{if(e.target===$('modalBackdrop'))closeModal()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
function render(){
 $('dateLabel').textContent=new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
 $('greeting').textContent='Привет, '+(state.name.trim()||'солнышко')+'!';
 $('nickname').value=state.name;$('reminderToggle').checked=state.reminders;
 for(const k of Object.keys(state.times))$(k).value=state.times[k];
 $('messageOfDay').textContent='«'+messages[msgIndex]+'»';
 $('dailyQuote').textContent=messages[(new Date().getDate()+4)%messages.length];
 if(state.lastAte===localDay()){$('mealTitle').textContent='Как хорошо, солнышко!';$('mealText').textContent='Пусть сегодня у тебя будет побольше вкусного и приятного.';$('ateBtn').innerHTML='Я покушала ещё <span>♡</span>'}else{$('mealTitle').textContent='Как твоё пузико?';$('mealText').textContent='Если проголодалась, найди что-нибудь вкусное. Ты заслуживаешь заботы.';$('ateBtn').innerHTML='Я покушала <span>♡</span>'}
}
$('birdButton').onclick=()=>{$('speech').textContent=chirps[birdIndex++%chirps.length];$('birdButton').classList.remove('pop');void $('birdButton').offsetWidth;$('birdButton').classList.add('pop')};
$('ateBtn').onclick=()=>{state.lastAte=localDay();state.snooze=0;save();render();$('speech').textContent='Чирик! Обнял крылышками ♡';showModal('🍋','На здоровье!','Лимончик желает, чтобы тебе было вкусно и хорошо. Обнимаю крылышками!','Спасибо ♡')};
$('laterBtn').onclick=()=>{state.snooze=Date.now()+20*60*1000;save();showToast('Хорошо! Напомню через 20 минут, если приложение останется открытым.');$('speech').textContent='Лимончик подождёт ♡'};
$('hugBtn').onclick=()=>showModal('🫂','Обнимаю крепко-крепко','Представь, что я рядом, укрываю тебя одеялком и целую в носик. Всё будет хорошо.');
$('giftBtn').onclick=()=>{let surprise=messages[Math.floor(Math.random()*messages.length)];showModal('🎁','Сюрприз от Лимончика!',surprise,'Улыбнулась ♡')};
$('anotherMsg').onclick=()=>{msgIndex=(msgIndex+1)%messages.length;$('messageOfDay').textContent='«'+messages[msgIndex]+'»'};
$('saveName').onclick=()=>{state.name=$('nickname').value.trim().replace(/[!]+$/,'');save();render();showToast('Сохранили ♡')};
$('reminderToggle').onchange=e=>{state.reminders=e.target.checked;save();showToast(state.reminders?'Напоминания включены (при открытом приложении).':'Напоминания отключены.')};
for(const key of Object.keys(defaults.times))$(key).onchange=e=>{if(e.target.value){state.times[key]=e.target.value;save();showToast('Время сохранено ♡')}};
const mealReminders=[['Лимончик на связи!', 'Чирик! Как твоё пузико? Если проголодалась, найди что-нибудь вкусное.'],['Лимонная забота 🍋','Твой Лимончик напоминает: можно отложить дела и устроить себе вкусный перерыв.'],['Чирик от Лимончика','Надеюсь, ты найдёшь минутку для себя и чего-нибудь вкусненького. Обнимаю крылышками!']];
function notifyMeal(){const [title,message]=mealReminders[Math.floor(Math.random()*mealReminders.length)];showModal('🐤',title,message,'Хорошо ♡')}
$('testNotif').onclick=notifyMeal;
function tick(){const now=new Date(),day=localDay(),time=now.toTimeString().slice(0,5);if(document.visibilityState!=='visible')return;if(state.snooze&&Date.now()>=state.snooze){state.snooze=0;save();notifyMeal()}if(!state.reminders)return;for(const [k,v] of Object.entries(state.times)){if(!v)continue;const id=day+'-'+k+'-'+v;if(time===v&&!state.seen[id]){state.seen[id]=true;for(const old of Object.keys(state.seen))if(!old.startsWith(day))delete state.seen[old];save();notifyMeal();break}}}
setInterval(tick,15000);document.addEventListener('visibilitychange',tick);
function getLetter(){const p=new URLSearchParams(location.hash.slice(1));return p.get('letter')?.slice(0,400)||''}
function receiveLetter(){const letter=getLetter();if(letter){$('receivedText').textContent=letter;$('received').classList.remove('hidden');showPage('messages');showModal('💌','Тебе послание!',letter,'Как мило ♡')}}
$('dismissReceived').onclick=()=>{$('received').classList.add('hidden');history.replaceState(null,'',location.pathname+location.search)};
$('shareBtn').onclick=async()=>{const letter=$('messageInput').value.trim();if(!letter){showToast('Напиши пару ласковых слов.');return}const url=new URL(location.href);url.hash=new URLSearchParams({letter}).toString();try{if(navigator.share){await navigator.share({title:'Послание от любимого ♡',text:'Тебе маленький сюрприз!',url:url.href});return}await navigator.clipboard.writeText(url.href);showToast('Ссылка скопирована! Отправь её в мессенджере.')}catch(err){if(err.name==='AbortError')return;window.prompt('Скопируй ссылку на послание:',url.href)}};
window.addEventListener('hashchange',receiveLetter);render();receiveLetter();tick();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
