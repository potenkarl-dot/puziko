const $=id=>document.getElementById(id);
const defaults={name:'',reminders:false,times:{breakfast:'09:00',lunch:'13:00',dinner:'19:00'},lastAte:'',snooze:0,pushConfigured:false};
let saved={};try{saved=JSON.parse(localStorage.getItem('puziko.settings.v1')||'{}')}catch{}
let state={...defaults,...saved,times:{...defaults.times,...saved.times}};
// Existing local-only reminders must not silently become push consent.
if (!state.pushConfigured) state.reminders = false;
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
'Лимончик подкуплен Кирюшей: напоминает, что ты чудесная.'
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
// The "later" button remains a local 20-minute snooze. The three
// daily meals are handled only by the server, preventing double reminders.
const mealReminders=[['Лимончик на связи!', 'Чирик! Как твоё пузико? Если проголодалась, найди что-нибудь вкусное.'],['Лимонная забота 🍋','Твой Лимончик напоминает: можно отложить дела и устроить себе вкусный перерыв.'],['Чирик от Лимончика','Надеюсь, ты найдёшь минутку для себя и чего-нибудь вкусненького. Обнимаю крылышками!']];
function notifyMeal(){const [title,message]=mealReminders[Math.floor(Math.random()*mealReminders.length)];showModal('🐤',title,message,'Хорошо ♡')}
function tick(){if(document.visibilityState!=='visible')return;if(state.snooze&&Date.now()>=state.snooze){state.snooze=0;save();notifyMeal()}}
setInterval(tick,15000);document.addEventListener('visibilitychange',tick);
function getLetter(){const p=new URLSearchParams(location.hash.slice(1));return p.get('letter')?.slice(0,400)||''}
function receiveLetter(){const letter=getLetter();if(letter){$('receivedText').textContent=letter;$('received').classList.remove('hidden');showPage('messages');showModal('💌','Тебе послание!',letter,'Как мило ♡')}}
$('dismissReceived').onclick=()=>{$('received').classList.add('hidden');history.replaceState(null,'',location.pathname+location.search)};
$('shareBtn').onclick=async()=>{const letter=$('messageInput').value.trim();if(!letter){showToast('Напиши пару ласковых слов.');return}const url=new URL(location.href);url.hash=new URLSearchParams({letter}).toString();try{if(navigator.share){await navigator.share({title:'Послание от Кирюши ♡',text:'Тебе маленький сюрприз!',url:url.href});return}await navigator.clipboard.writeText(url.href);showToast('Ссылка скопирована! Отправь её в мессенджере.')}catch(err){if(err.name==='AbortError')return;window.prompt('Скопируй ссылку на послание:',url.href)}};
window.addEventListener('hashchange',receiveLetter);render();receiveLetter();tick();


// ---------------- Push (OneSignal Web SDK v16) ----------------
const PUSH_APP_ID = '6ef7f6ed-36f9-4b53-ad13-d470d77cb966';
const PUSH_SCOPE = '/puziko/';
const PUSH_WORKER = '/puziko/OneSignalSDKWorker.js';
const TIME_KEYS = ['breakfast','lunch','dinner'];
const VALID_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || '';
const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const homeScreen = () => navigator.standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches ||
  window.matchMedia('(display-mode: fullscreen)').matches;
const needsHomeScreen = () => isAppleMobile && !homeScreen();
const installHint = 'Лимончик сможет чирикать из фона, если добавить «Пузико» домой. 🍋 В Safari нажми «Поделиться» → «На экран Домой», открой значок и включи напоминания.';

let pushSDK = null, pushBusy = false, pushUnavailable = false;
let syncTail = Promise.resolve(), lastSynced = '', lastSyncTz = '';
let subscriptionTimer = null;

function setPushStatus(message, kind='neutral') {
  $('pushStatus').textContent = message;
  $('pushStatus').dataset.status = kind;
}
function updatePushControls() {
  $('reminderToggle').checked = Boolean(state.reminders);
  $('reminderToggle').disabled = pushBusy;
  $('saveSchedule').disabled = pushBusy;
  $('testNotif').disabled = pushBusy;
  const id = pushSDK?.User?.onesignalId || '';
  $('pushUserId').value = id;
  $('pushTimezone').textContent = deviceTimezone() || 'не определён';
  $('pushDetails').classList.toggle('hidden', !id);
}
function subscriptionActive() {
  const sub = pushSDK?.User?.PushSubscription;
  return Boolean(pushSDK?.Notifications?.permission && sub?.optedIn && sub?.id);
}
function hasPushIdentity() {
  return Boolean(pushSDK?.User?.onesignalId && pushSDK?.User?.PushSubscription?.id);
}
function denied() {
  return pushSDK?.Notifications?.permissionNative === 'denied' ||
    (typeof Notification !== 'undefined' && Notification.permission === 'denied');
}
function readTimes() {
  const times = {};
  for (const key of TIME_KEYS) {
    const value = $(key).value;
    if (!VALID_TIME.test(value)) throw new Error('Введи время для завтрака, обеда и ужина.');
    times[key] = value;
  }
  state.times = times; save();
}
function pushTags() {
  const tz = deviceTimezone();
  if (!tz) throw new Error('Не удалось определить часовой пояс устройства.');
  for (const key of TIME_KEYS) if (!VALID_TIME.test(state.times[key])) throw new Error('Проверь время приёмов пищи.');
  return {
    breakfast: state.times.breakfast,
    lunch: state.times.lunch,
    dinner: state.times.dinner,
    enabled: String(Boolean(state.reminders && subscriptionActive())),
    tz
  };
}
function syncSchedule({force=false, announce=false}={}) {
  // Serialize changes to avoid last-write races when the user changes times quickly.
  const job = async () => {
    updatePushControls();
    if (needsHomeScreen()) {
      setPushStatus(installHint,'warning'); return false;
    }
    if (!pushSDK) {
      setPushStatus(pushUnavailable ? 'Не удалось подключить OneSignal. Проверь интернет, затем открой «Пузико» заново.' : 'Лимончик подключается к OneSignal…','warning');
      return false;
    }
    if (!navigator.onLine) {
      setPushStatus('Расписание сохранено на телефоне. Лимончик синхронизирует его при подключении к интернету.','warning');
      return false;
    }
    if (!hasPushIdentity()) {
      setPushStatus(state.reminders ? 'Лимончик ждёт активации подписки. Подожди немного и проверь чирик.' : 'Расписание сохранено. Включи напоминания, когда захочешь.','neutral');
      return false;
    }
    const tags = pushTags();
    const signature = JSON.stringify([pushSDK.User.onesignalId, pushSDK.User.PushSubscription.id, tags]);
    if (force || signature !== lastSynced) {
      // The Web SDK queues tag writes; the OneSignal dashboard is authoritative.
      await Promise.resolve(pushSDK.User.addTags(tags));
      lastSynced = signature;
      lastSyncTz = tags.tz;
    }
    if (tags.enabled === 'true') {
      setPushStatus('🍋 Подписка активна. Расписание передано OneSignal.','ok');
      if (announce) showToast('Чирик! Лимончик запомнил расписание ♡');
    } else {
      setPushStatus(state.reminders ? 'Разрешение получено, подписка ещё активируется. Проверь её немного позже.' : 'Напоминания выключены. Расписание сохранено.','neutral');
      if (announce && !state.reminders) showToast('Лимончик сохранил расписание ♡');
    }
    return true;
  };
  syncTail = syncTail.catch(()=>{}).then(job).catch(error => {
    console.warn('Puziko push schedule sync:', error?.message || 'unknown');
    lastSynced = '';
    setPushStatus('Лимончик сохранил время на телефоне, но синхронизация не удалась. Попробуй ещё раз.','warning');
    return false;
  });
  return syncTail;
}
function scheduleSubscriptionCheck() {
  clearTimeout(subscriptionTimer);
  subscriptionTimer = setTimeout(() => {
    updatePushControls();
    if (state.reminders && subscriptionActive()) {
      void syncSchedule({force:true});
    } else if (state.reminders) {
      setPushStatus('Подписка пока не активна. Проверь системные уведомления и попробуй включить напоминания снова.','warning');
    }
  }, 12000);
}
function showInstallHint() {
  setPushStatus(installHint,'warning');
  showModal('🍋','Добавь Лимончика на экран Домой',installHint,'Поняла ♡');
}

$('reminderToggle').onchange = async event => {
  const turnOn = event.target.checked;
  if (pushBusy) { updatePushControls(); return; }
  // Check iOS before the SDK or Notification API: ordinary Safari cannot prompt.
  if (turnOn && needsHomeScreen()) {
    state.reminders = false; state.pushConfigured = true; save(); updatePushControls();
    showInstallHint(); return;
  }
  if (turnOn && (!pushSDK || !pushSDK.Notifications.isPushSupported())) {
    state.reminders = false; save(); updatePushControls();
    setPushStatus(pushUnavailable ? 'Не удалось подключить OneSignal. Проверь интернет и открой приложение заново.' : pushSDK ? 'Этот браузер не поддерживает push. На iPhone нужен iOS 16.4+ и запуск с экрана Домой.' : 'Лимончик ещё подключается. Попробуй через несколько секунд.','warning');
    return;
  }
  if (turnOn && !navigator.onLine) {
    state.reminders = false; save(); updatePushControls();
    setPushStatus('Для первого подключения напоминаний нужен интернет.','warning');
    return;
  }
  state.reminders = turnOn; state.pushConfigured = true; save();
  pushBusy = true; updatePushControls();
  try {
    if (turnOn) {
      // IMPORTANT iOS: call within the original tap/change event, before any await.
      const permissionRequest = pushSDK.Notifications.requestPermission();
      await permissionRequest;
      if (!pushSDK.Notifications.permission) {
        state.reminders = false; save(); updatePushControls();
        await syncSchedule({force:true});
        setPushStatus(denied() ? 'Уведомления запрещены. Разреши их в системных настройках «Пузико» и включи тумблер снова.' : 'Лимончик подождёт, пока ты решишь разрешить уведомления.','warning');
        return;
      }
      if (!pushSDK.User.PushSubscription.optedIn) await pushSDK.User.PushSubscription.optIn();
      await syncSchedule({force:true,announce:true});
      if (!subscriptionActive()) scheduleSubscriptionCheck();
    } else {
      clearTimeout(subscriptionTimer);
      // Publish disabled first, then opt out on this device to stop delivery.
      const synced = await syncSchedule({force:true});
      if (pushSDK && pushSDK.User.PushSubscription.optedIn) await pushSDK.User.PushSubscription.optOut();
      if (navigator.onLine && synced) {
        setPushStatus('Лимончик больше не будет присылать напоминания.','neutral');
        showToast('Напоминания выключены ♡');
      } else {
        setPushStatus('Напоминания выключены на телефоне. Нужно подключение, чтобы подтвердить отключение на сервере.','warning');
      }
    }
  } catch (error) {
    console.warn('Puziko push permission:', error?.message || 'unknown');
    if (turnOn) state.reminders = false;
    save(); lastSynced = '';
    setPushStatus('Не получилось изменить подписку. Проверь интернет и разрешения, затем попробуй ещё раз.','warning');
  } finally { pushBusy = false; updatePushControls();
    if (state.reminders && subscriptionActive()) void syncSchedule({force:true});
  }
};
for (const key of TIME_KEYS) $(key).onchange = () => {
  try {
    readTimes(); lastSynced = '';
    setPushStatus('Время изменено. Нажми «Сохранить расписание».','neutral');
  } catch (error) { setPushStatus(error.message,'warning'); }
};
$('saveSchedule').onclick = async () => {
  try { readTimes(); await syncSchedule({force:true,announce:true}); }
  catch (error) { setPushStatus(error.message,'warning'); }
};
$('testNotif').onclick = async () => {
  if (needsHomeScreen()) { showInstallHint(); return; }
  if (!pushSDK) { setPushStatus('OneSignal пока недоступен. Проверь интернет и открой приложение заново.','warning'); return; }
  updatePushControls();
  if (!subscriptionActive()) {
    showModal('🍋','Чирик пока не подключён',denied() ? 'Проверь разрешения на уведомления в системных настройках.' : 'Включи напоминания и разреши уведомления. Затем проверь ещё раз.','Хорошо ♡');
    return;
  }
  await syncSchedule({force:true});
  showModal('🍋','Лимончик на связи!',state.reminders ? 'Подписка на push активна. Для проверки реальной доставки Кирюша может отправить тестовое уведомление из OneSignal или назначить ближайшее время завтрака.' : 'Подписка активна, но расписание выключено. Включи напоминания, если хочешь получать чирики.','Ура ♡');
};
$('copyUserId').onclick = async () => {
  const id = $('pushUserId').value;
  if (!id) return;
  try { await navigator.clipboard.writeText(id); showToast('ID скопирован для Кирюши ♡'); }
  catch (_) { window.prompt('Скопируй OneSignal User ID:',id); }
};

// Register only the combined worker. Respect an existing SDK registration
// for this scope (including the SDK's own query parameters). The legacy file
// is a compatibility shim for devices that haven't loaded the new code yet.
async function ensureUnifiedWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext || !location.pathname.startsWith(PUSH_SCOPE)) return;
  try {
    const existing = await navigator.serviceWorker.getRegistration(PUSH_SCOPE);
    const worker = existing?.installing || existing?.waiting || existing?.active;
    if (existing?.scope === new URL(PUSH_SCOPE,location.origin).href &&
        worker && new URL(worker.scriptURL).pathname === PUSH_WORKER) return;
    await navigator.serviceWorker.register(PUSH_WORKER,{scope:PUSH_SCOPE});
  } catch(error) {
    console.warn('Puziko merged worker:',error?.message || 'unknown');
  }
}
const workerReady = ensureUnifiedWorker();
window.OneSignalDeferred = window.OneSignalDeferred || [];
if (needsHomeScreen()) {
  setPushStatus(installHint,'warning');
} else {
  let sdkStarted = false;
  const sdkTimeout = setTimeout(() => {
    if (!pushSDK) {
      pushUnavailable = true;
      setPushStatus('Лимончик пока не смог подключиться к OneSignal. Проверь интернет и открой приложение заново.','warning');
    }
  },15000);
  $('onesignalSDK')?.addEventListener('error',()=>{
    pushUnavailable = true;
    setPushStatus('Не удалось загрузить OneSignal. Проверь интернет и попробуй снова.','warning');
  });
  window.OneSignalDeferred.push(async function(OneSignal) {
    if (sdkStarted) return; sdkStarted = true;
    try {
      await workerReady;
      await OneSignal.init({
        appId: PUSH_APP_ID,
        serviceWorkerParam: { scope: '/puziko/' },
        serviceWorkerPath: 'puziko/OneSignalSDKWorker.js',
        autoResubscribe: false,
        notifyButton: { enable: false },
        welcomeNotification: { disable: true },
        promptOptions: { slidedown: { prompts: [{type:'push',autoPrompt:false}] } }
      });
      pushSDK = OneSignal; pushUnavailable = false; clearTimeout(sdkTimeout);
      const onStateChange = () => {
        updatePushControls();
        lastSynced = '';
        if (!pushBusy) void reconcilePush();
      };
      OneSignal.User.PushSubscription.addEventListener('change',onStateChange);
      OneSignal.User.addEventListener('change',onStateChange);
      OneSignal.Notifications.addEventListener('permissionChange',onStateChange);
      await reconcilePush();
    } catch (error) {
      clearTimeout(sdkTimeout); pushUnavailable = true;
      console.warn('Puziko OneSignal init:',error?.message || 'unknown');
      setPushStatus('Лимончик не смог подключить уведомления. Проверь интернет, адрес сайта и настройки OneSignal.','warning');
    }
  });
}
let reconciling = false;
async function reconcilePush() {
  if (!pushSDK || pushBusy || reconciling) return;
  reconciling = true;
  try {
    if (!pushSDK.Notifications.isPushSupported()) {
      setPushStatus('Этот браузер не поддерживает push. На iPhone нужен iOS 16.4+ и запуск с экрана Домой.','warning');
      return;
    }
    // Never open a permission prompt automatically. Reconcile only an already
    // requested preference; if the user's device permission was revoked, disable.
    if (state.reminders && !pushSDK.Notifications.permission) {
      state.reminders = false; save();
    }
    await syncSchedule({force:true});
    if (!state.reminders && pushSDK.User.PushSubscription.optedIn && navigator.onLine) {
      await pushSDK.User.PushSubscription.optOut();
    }
  } catch (error) {
    lastSynced = '';
    setPushStatus('Лимончик не смог синхронизировать подписку. Проверь подключение.','warning');
  } finally { reconciling = false; updatePushControls(); }
}
window.addEventListener('online',()=>void reconcilePush());
document.addEventListener('visibilitychange',()=>{
  if (document.visibilityState === 'visible') void reconcilePush();
});
setInterval(()=>{
  if (document.visibilityState === 'visible' && pushSDK && deviceTimezone() !== lastSyncTz && hasPushIdentity()) void syncSchedule();
},60000);
updatePushControls();
