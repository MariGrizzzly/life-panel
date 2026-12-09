import { store, sync, toggleTask, updateTask, addInbox, removeInbox, toggleHabit, exportData, importData, markBackup, archiveProject, addHabit, removeHabit, setName, resetAll, startSession, endSession, pull, flush, legacyData, forgetLegacy, setupFresh, setPrefs, saveDiary, currentUserId, addTask, setReported } from './store.js';
import * as Diary from './pages/diary.js';
import { uploadPhoto, removePhoto, onPhotoLoaded } from './photos.js';
import { resetGreeting, isGolden } from './texts.js';
import { icon } from './ui/icons.js';
import { auth } from './remote.js';
import * as Auth from './pages/auth.js';
import { esc, todayISO, addDays } from './util.js';
import { sidebar, tabbar, SECTIONS } from './ui/nav.js';
import { patch } from './ui/morph.js';
import { startFish } from './ui/fish.js';
import { openQuick, quickOpen } from './ui/quick.js';
import { taskModal, projectModal, eventModal, ask } from './ui/modals.js';
import * as Today from './pages/today.js';
import * as Tasks from './pages/tasks.js';
import * as Settings from './pages/settings.js';
import { syncText } from './pages/settings.js';
import { soonPage } from './pages/shared.js';
import * as Sport from './pages/sport.js';
import * as Calendar from './pages/calendar.js';
import * as Billiards from './pages/billiards.js';
import { workoutModal, billiardModal } from './ui/sportModals.js';

const PAGES = { today: Today, tasks: Tasks, settings: Settings, diary: Diary, sport: Sport, billiards: Billiards, calendar: Calendar };
const SOON = {
  calendar: 'Неделя и месяц, события из Apple Календаря, задачи со временем. Добавлять события уже можно — кнопка «Событие» на «Сегодня».',
  diary: 'Запись дня, настроение смайликами, вопросы на выбор, серия дней подряд, фото дня и выгрузка в Apple Дневник.',
  goals: 'Цели на квартал и год, которые считаются сами из других разделов, и статистика привычек.',
  sport: 'Тренировки, замеры тела и графики изменений.',
  billiards: 'Сессии, упражнения и рост точности.',
  english: 'Словарь и повторение карточками.',
  reading: 'Читательский дневник и цель на год.',
  blog: 'Контент-план от идеи до публикации.',
  review: 'Итоги недели с черновиком от ИИ.'
};

const ui = { screen: 'loading', section: 'today', taskSel: 'today', taskView: 'list', todaySphere: 'all', todayPr: 'all', listMenu: false, authTab: 'login', authMsg: '', authMsgKind: '', authBusy: false, authEmail: '', email: '' };
const app = document.getElementById('app');
let theme = 'water';
try { if (localStorage.getItem('panel-theme') === 'golden') theme = 'golden'; } catch {}
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'golden' ? '#473326' : '#0A3358');
}
applyTheme();

function readHash() {
  const id = (location.hash || '').replace(/^#\/?/, '');
  ui.section = SECTIONS.some((s) => s.id === id) ? id : 'today';
}

function render() {
  if (ui.screen !== 'app') {
    const html = ui.screen === 'login' ? Auth.login(ui)
      : ui.screen === 'new-password' ? Auth.newPassword(ui)
      : ui.screen === 'onboard' ? Auth.onboarding(ui, legacyData())
      : Auth.loading(ui.loadingText);
    patch(app, html);
    document.title = 'Моя панель';
    return;
  }
  const s = store.get();
  const today = todayISO();
  const openToday = s.tasks.filter((t) => t.status !== 'done' && t.date && t.date <= today).length;
  const backupWarn = sync.status !== 'ok' && sync.status !== 'saving';
  const backupTitle = sync.status === 'ok' ? 'Сохранено в облаке' : sync.status === 'saving' ? 'Сохраняю…' : sync.status === 'offline' ? 'Нет связи' : 'Проверь подключение';
  const backupText = sync.status === 'offline' ? (sync.pending ? `в очереди: ${sync.pending}` : 'работаю с копией') : sync.status === 'ok' ? 'бэкап каждую ночь' : syncText();

  const page = PAGES[ui.section];
  const label = (SECTIONS.find((x) => x.id === ui.section) || {}).label;
  const [h1, sub] = page ? page.title(s, ui) : [label, ''];
  ui.email = (auth.user() || {}).email || '';
  const body = page ? page.render(s, ui) : soonPage(label, SOON[ui.section] || '');

  const html = `<div class="layout">
    ${sidebar({ section: ui.section, name: s.profile.name, badges: { tasks: openToday || '' }, backupTitle, backupText, backupWarn })}
    <main class="main" id="main" data-key="main">
      <div class="wrap">
        <header style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:16px" data-key="hdr">
          <div style="min-width:0"><h1 class="disp" style="margin:0;font-size:28px;color:var(--deep);text-wrap:balance">${esc(h1)}</h1><div class="muted" style="font-size:14px;margin-top:6px">${esc(sub)}</div></div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div class="theme-switch" role="group" aria-label="Оформление"><button type="button" data-action="theme" data-id="water" aria-label="Вода" title="Вода" aria-pressed="${theme === 'water'}">≈</button><button type="button" data-action="theme" data-id="golden" aria-label="Золотой час" title="Золотой час" aria-pressed="${theme === 'golden'}">☼</button></div><button class="hdr-sync${ui.syncing ? ' spin' : ''}" data-action="sync-now" title="Обновить данные"><span class="dot${backupWarn ? ' warn' : ''}"></span>${esc(ui.syncing ? 'Обновляю…' : sync.status === 'offline' ? 'Нет связи' : sync.status === 'saving' ? 'Сохраняю…' : sync.status === 'error' ? 'Ошибка сохранения' : 'Обновить')}${icon('refresh', 16, 2)}</button></div>
        </header>
        ${body}
      </div>
    </main>
    ${tabbar(ui.section, ui.moreMenu)}
    <button class="fab" data-action="quick-add" data-key="fab" aria-label="Быстро добавить задачу" title="Быстро добавить задачу — клавиша N">${icon('plus', 26, 2.4)}</button>
  </div>`;
  patch(app, html);
  document.title = `${label || 'Сегодня'} — Моя панель`;
  const af = app.querySelector('[data-autofocus]');
  if (af && document.activeElement !== af && !af.dataset.focused) { af.dataset.focused = '1'; af.focus(); }
}

// Быстрое добавление задачи откуда угодно
function quick(projectId) {
  const pr = projectId !== undefined && projectId !== '' ? projectId
    : (ui.section === 'tasks' && store.get().projects.some((p) => p.id === ui.taskSel) ? ui.taskSel : '');
  openQuick({ projectId: pr, date: ui.section !== 'tasks' ? todayISO() : ui.taskSel === 'upcoming' ? addDays(todayISO(), 1) : ui.taskSel === 'nodate' ? '' : todayISO(), toast });
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}

function download(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ===== Действия по кнопкам =====
const actions = {
  'theme': (el) => { theme = el.dataset.id === 'golden' ? 'golden' : 'water'; try { localStorage.setItem('panel-theme', theme); } catch {} applyTheme(); resetGreeting(); render(); },
  'toggle-task': (el) => toggleTask(el.dataset.id),
  'edit-task': (el) => taskModal({ id: el.dataset.id }),
  'add-task': (el) => taskModal(el.dataset.project ? { projectId: el.dataset.project } : {}),
  'quick-add': (el) => quick(el.dataset.project),
  'quick-open': (el) => { ui.quickAdd = ui.quickAdd === el.dataset.project ? null : el.dataset.project; render(); },
  'quick-close': () => { ui.quickAdd = null; render(); },
  'quick-more': (el) => {
    const f = el.closest('form'); const key = f.dataset.project;
    taskModal({ title: f.title.value.trim(), projectId: key === 'none' ? '' : key, date: f.dataset.date });
    ui.quickAdd = null; render();
  },
  'sync-now': async () => {
    flushDiary();
    ui.syncing = true; render();
    try { await pull(); toast('Данные обновлены'); } catch (e) { toast(e.offline ? 'Нет связи — попробую позже' : 'Не получилось: ' + e.message); }
    ui.syncing = false; render();
  },
  'diary-tab': (el) => { ui.diaryTab = el.dataset.id; ui.qMenu = false; render(); },
  'diary-day': (el) => { flushDiary(); ui.diaryDay = el.dataset.to; ui.qMenu = false; render(); },
  'diary-open': (el) => { flushDiary(); ui.diaryDay = el.dataset.day; ui.diaryTab = 'write'; render(); window.scrollTo(0, 0); },
  'diary-mood': (el) => { const d = curDiary(); const v = Number(el.dataset.v); saveDiary(diaryDay(), { mood: d.mood === v ? null : v }); },
  'diary-energy': (el) => { const d = curDiary(); const v = Number(el.dataset.v); saveDiary(diaryDay(), { energy: d.energy === v ? null : v }); },
  'diary-sleep': (el) => { const d = curDiary(); const cur = d.sleep === null || d.sleep === undefined || d.sleep === '' ? 7.5 - Number(el.dataset.step) : Number(d.sleep); saveDiary(diaryDay(), { sleep: Math.max(0, Math.min(16, cur + Number(el.dataset.step))) }); },
  'diary-q-menu': () => { ui.qMenu = !ui.qMenu; render(); },
  'diary-q-add': (el) => { addQuestion(el.dataset.q); },
  'diary-q-remove': async (el) => {
    flushDiary(); const d = curDiary(); const i = Number(el.dataset.i); const a = d.answers[i];
    if (a && (a.a || '').trim() && !(await ask('Убрать вопрос вместе с ответом?', { ok: 'Убрать' }))) return;
    saveDiary(diaryDay(), { answers: d.answers.filter((_, j) => j !== i) });
  },
  'diary-ctx': (el) => {
    flushDiary(); const d = curDiary(); const add = el.dataset.text;
    saveDiary(diaryDay(), { text: (d.text || '').trim() ? `${d.text.replace(/\s+$/, '')}\n${add}` : add });
    const ta = document.getElementById('d-text'); if (ta) { ta.value = curDiary().text; ta.focus(); }
  },
  'diary-copy': async (el) => {
    flushDiary(); const txt = Diary.entryText(store.get(), el.dataset.day);
    if (!txt) { toast('Запись пустая'); return; }
    try { await navigator.clipboard.writeText(txt); toast('Скопировано — вставь в Apple Дневник'); } catch (e) { toast('Не получилось скопировать'); }
  },
  'diary-photo-remove': async () => {
    const d = curDiary(); if (!d.photo || !(await ask('Убрать фото дня?', { ok: 'Убрать' }))) return;
    const path = d.photo; saveDiary(diaryDay(), { photo: null }); removePhoto(path);
  },
  'photo-month': (el) => { ui.photoMonth = el.dataset.to; render(); },
  'set-status': (el) => updateTask(el.dataset.id, { status: el.dataset.status }),
  'add-event': (el) => eventModal(el.dataset.date ? { date: el.dataset.date } : {}),
  'event-edit': (el) => eventModal({ id: el.dataset.id }),
  'cal-view': (el) => { ui.calView = el.dataset.id; if (el.dataset.id === 'month') ui.calSel = ui.calSel || ui.calAnchor || todayISO(); render(); },
  'cal-nav': (el) => { const v = ui.calView || 'week'; const a = ui.calAnchor || todayISO(); const dir = Number(el.dataset.dir); if (v === 'week') ui.calAnchor = addDays(a, 7 * dir); else { const [y, m] = a.split('-').map(Number); const d = new Date(y, m - 1 + dir, 1); ui.calAnchor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; } render(); },
  'cal-today': () => { ui.calAnchor = todayISO(); ui.calSel = todayISO(); render(); },
  'cal-day': (el) => { ui.calSel = el.dataset.day; if (el.dataset.view) { ui.calView = el.dataset.view; ui.calAnchor = el.dataset.day; } render(); },
  'more-menu': () => { ui.moreMenu = !ui.moreMenu; render(); },
  'workout-add': () => workoutModal(),
  'workout-edit': (el) => workoutModal({ id: el.dataset.id }),
  'billiard-add': () => billiardModal(),
  'billiard-edit': (el) => billiardModal({ id: el.dataset.id }),
  'add-project': () => { ui.listMenu = false; projectModal((id) => { if (ui.section === 'tasks') { ui.taskSel = id; render(); } }); },
  'habit': (el) => toggleHabit(el.dataset.id),
  'sign-out': async () => { if (await ask('Выйти из аккаунта на этом устройстве?', { ok: 'Выйти' })) { await auth.signOut(); } },
  'pr-menu': () => { ui.prMenu = !ui.prMenu; render(); },
  'pr-pick': (el) => { ui.todayPr = el.dataset.id; ui.prMenu = false; ui.moreMenu = false; render(); },
  'today-sphere': (el) => { ui.todaySphere = el.dataset.id; ui.todayPr = 'all'; render(); },
  'go': (el) => { if (el.dataset.view) { ui.taskView = el.dataset.view; ui.taskSel = 'today'; } if (el.dataset.sel) { ui.taskSel = el.dataset.sel; ui.taskView = 'list'; } if (el.dataset.view === 'report') ui.reportDay = null; location.hash = '#' + el.dataset.to; },
  'toggle-list-menu': () => { ui.listMenu = !ui.listMenu; render(); },
  'task-sel': (el) => { ui.taskSel = el.dataset.id; if (el.dataset.id === 'done') ui.taskView = 'list'; ui.listMenu = false; render(); },
  'report-day': (el) => { ui.reportDay = el.dataset.day || null; ui.taskView = 'report'; if (ui.taskSel === 'inbox' || ui.taskSel === 'done') ui.taskSel = 'today'; render(); window.scrollTo(0, 0); },
  'task-view': (el) => { ui.taskView = el.dataset.id; if (ui.taskSel === 'inbox') ui.taskSel = 'today'; render(); },
  'inbox-to-task': (el) => { const i = store.get().inbox.find((x) => x.id === el.dataset.id); if (i) taskModal({ title: i.text, fromInbox: i.id }); },
  'inbox-delete': (el) => removeInbox(el.dataset.id),
  'copy-report': async () => {
    const txt = document.getElementById('report-text').textContent + ((document.getElementById('rc') || {}).value ? '\n\nКомментарий:\n' + document.getElementById('rc').value : '');
    try { await navigator.clipboard.writeText(txt); toast('Отчёт скопирован'); } catch (e) { toast('Не получилось скопировать — выдели текст вручную'); }
  },
  'mail-report': () => {
    const txt = document.getElementById('report-text').textContent + ((document.getElementById('rc') || {}).value ? '\n\nКомментарий:\n' + document.getElementById('rc').value : '');
    location.href = `mailto:?subject=${encodeURIComponent(txt.split('\n')[0])}&body=${encodeURIComponent(txt)}`;
  },
  'copy-backup': async () => { try { await navigator.clipboard.writeText(exportData()); markBackup(); toast('Бэкап скопирован — вставь его в заметку или файл'); } catch (e) { toast('Не получилось скопировать'); } },
  'export': () => { download(`panel-backup-${todayISO()}.json`, exportData()); markBackup(); toast('Бэкап сохранён в Загрузки'); },
  'edit-project': (el) => { ui.listMenu = false; projectModal(null, el.dataset.id); },
  'report-done': (el) => { setReported(el.dataset.day || todayISO(), true); toast('Отлично, отчиталась! 🌊'); },
  'report-undo': (el) => setReported(el.dataset.day || todayISO(), false),
  'copy-chat': async (el) => { const t = document.getElementById(el.dataset.target); try { await navigator.clipboard.writeText(t.textContent); toast('Текст скопирован — вставь в чат'); } catch (e) { toast('Не получилось скопировать'); } },
  'archive-project': async (el) => { if (await ask('Убрать проект в архив? Задачи останутся.', { ok: 'В архив' })) archiveProject(el.dataset.id); },
  'remove-habit': async (el) => { if (await ask('Убрать привычку?', { ok: 'Убрать' })) removeHabit(el.dataset.id); },
  'reset-all': async () => { if (await ask('Точно удалить всё? Сначала лучше скачать бэкап.', { ok: 'Удалить всё', danger: true })) { resetAll(); toast('Начинаем с чистого листа'); } }
};

const forms = {
  'quick-inbox': (form) => { const v = form.text.value.trim(); if (!v) return; addInbox(v); form.text.value = ''; toast(isGolden() ? 'Идея сохранена' : 'Поймала! Лежит в улове'); },
  'quick-task': (form) => {
    const v = form.title.value.trim(); if (!v) { ui.quickAdd = null; render(); return; }
    const key = form.dataset.project;
    addTask({ title: v, projectId: key === 'none' ? null : key, date: form.dataset.date || null });
    ui.quickAdd = null; render(); toast('Задача добавлена');
  },
  'diary-q-custom': (form) => { const v = form.q.value.trim(); if (!v) return; addQuestion(v); },
  'save-greetings': (form) => { setPrefs({ [isGolden() ? 'goldenGreetings' : 'greetings']: lines(form.lines.value) }); resetGreeting(); toast('Приветствия сохранены'); },
  'save-questions': (form) => { setPrefs({ questions: lines(form.lines.value) }); toast('Вопросы сохранены'); },
  'save-name': (form) => { setName(form.name.value.trim()); toast('Сохранено'); },
  'add-habit': (form) => { const v = form.name.value.trim(); if (!v) return; addHabit(v); form.name.value = ''; },
  'change-password': async (form) => {
    const v = form.password.value;
    if (v.length < 6) { toast('Пароль — минимум 6 символов'); return; }
    try { await auth.setPassword(v); form.password.value = ''; toast('Пароль изменён'); } catch (e) { toast(e.message); }
  }
};

const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);

// ===== Дневник: автосохранение =====
const diaryDay = () => ui.diaryDay || todayISO();
const curDiary = () => store.get().diary[diaryDay()] || { text: '', answers: [] };
let diaryTimer = null; let diaryPending = null;
function collectDiary(day) {
  const patchD = {};
  const ta = app.querySelector(`[data-diary="text"][data-day="${day}"]`);
  if (ta) patchD.text = ta.value;
  const ans = app.querySelectorAll(`[data-diary="answer"][data-day="${day}"]`);
  if (ans.length) {
    const cur = (store.get().diary[day] || {}).answers || [];
    patchD.answers = cur.map((a, i) => { const el = [...ans].find((x) => Number(x.dataset.i) === i); return el ? { ...a, a: el.value } : a; });
  }
  return patchD;
}
function flushDiary() {
  clearTimeout(diaryTimer);
  if (diaryPending) { const day = diaryPending; diaryPending = null; saveDiary(day, collectDiary(day)); }
}
function addQuestion(q) {
  flushDiary(); const d = curDiary();
  const id = Date.now().toString(36);
  saveDiary(diaryDay(), { answers: [...(d.answers || []), { id, q, a: '' }] });
  ui.qMenu = false; render();
  setTimeout(() => { const el = document.getElementById('ans-' + id); if (el) el.focus(); }, 30);
}
app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.diary) { diaryPending = el.dataset.day; clearTimeout(diaryTimer); diaryTimer = setTimeout(flushDiary, 700); }
  if (el.dataset.input === 'diary-search') { ui.diaryQuery = el.value; render(); }
});
app.addEventListener('focusout', (e) => { if (e.target.dataset && e.target.dataset.diary) flushDiary(); });
window.addEventListener('pagehide', flushDiary);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushDiary(); });

// ===== Вход и запуск =====
const setMsg = (text, kind = '') => { ui.authMsg = text; ui.authMsgKind = kind; };

async function enterApp() {
  ui.screen = 'loading'; ui.loadingText = 'Загружаю данные…'; render();
  let user = auth.user();
  if (!user) {
    try { user = await auth.loadUser(); }
    catch (e) {
      if (e.offline) { ui.screen = 'loading'; ui.loadingText = 'Нет связи с сервером. Проверь интернет и обнови страницу.'; render(); return; }
      ui.screen = 'login'; setMsg('Ссылка устарела — войди с паролем', 'err'); render(); return;
    }
  }
  const r = await startSession(user.id);
  if (r && r.empty) {
    ui.screen = 'onboard'; ui.onboardName = ''; setMsg(''); render(); return;
  }
  if (r && r.error && !r.offline && !store.get().updatedAt) {
    ui.screen = 'loading'; ui.loadingText = 'Не получилось загрузить данные: ' + r.error.message; render(); return;
  }
  ui.screen = 'app'; render();
  if (r && r.offline) toast('Нет связи — показываю сохранённую копию');
}

const authForms = {
  async login(f) {
    ui.authEmail = f.email.value.trim();
    ui.authBusy = true; setMsg(''); render();
    try { await auth.signIn(ui.authEmail, f.password.value); ui.authBusy = false; await enterApp(); }
    catch (e) { ui.authBusy = false; setMsg(e.offline ? 'Нет связи с сервером — проверь интернет' : e.message, 'err'); render(); }
  },
  async signup(f) {
    ui.authEmail = f.email.value.trim();
    ui.authBusy = true; setMsg(''); render();
    try {
      const r = await auth.signUp(ui.authEmail, f.password.value);
      ui.authBusy = false;
      if (r.signedIn) await enterApp();
      else { ui.authTab = 'login'; setMsg('Готово! Открой письмо от Supabase и нажми ссылку подтверждения — панель откроется сама.', 'ok'); render(); }
    } catch (e) { ui.authBusy = false; setMsg(e.offline ? 'Нет связи с сервером — проверь интернет' : e.message, 'err'); render(); }
  },
  async reset(f) {
    ui.authEmail = f.email.value.trim();
    ui.authBusy = true; setMsg(''); render();
    try { await auth.resetPassword(ui.authEmail); ui.authBusy = false; setMsg('Письмо отправлено. Открой ссылку из него на этом устройстве.', 'ok'); render(); }
    catch (e) { ui.authBusy = false; setMsg(e.message, 'err'); render(); }
  },
  async 'new-password'(f) {
    ui.authBusy = true; render();
    try { await auth.setPassword(f.password.value); ui.authBusy = false; toast('Пароль сохранён'); await enterApp(); }
    catch (e) { ui.authBusy = false; setMsg(e.message, 'err'); render(); }
  },
  onboard(f) {
    const name = f.name.value.trim();
    const start = f.start ? f.start.value : 'clean';
    const legacy = legacyData();
    setupFresh({ name, legacy: start === 'legacy' && legacy ? legacy.state : null });
    forgetLegacy();
    ui.screen = 'app'; location.hash = '#today'; render();
    toast(name ? `Добро пожаловать, ${name}!` : 'Готово');
  }
};

app.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-auth-tab]');
  if (tab) { e.preventDefault(); const em = document.getElementById('a-email'); if (em) ui.authEmail = em.value; ui.authTab = tab.dataset.authTab; setMsg(''); render(); return; }
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'FORM') {
    if ((ui.listMenu || ui.qMenu || ui.prMenu || ui.moreMenu) && !e.target.closest('.menu, .moresheet')) { ui.listMenu = false; ui.qMenu = false; ui.prMenu = false; ui.moreMenu = false; render(); }
    return;
  }
  if ((ui.listMenu || ui.qMenu || ui.prMenu || ui.moreMenu) && !e.target.closest('.menu, .moresheet') && !['toggle-list-menu', 'diary-q-menu', 'pr-menu', 'more-menu'].includes(el.dataset.action)) { ui.listMenu = false; ui.qMenu = false; ui.prMenu = false; ui.moreMenu = false; }
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});
app.addEventListener('submit', (e) => {
  const af = e.target.closest('form[data-auth]');
  if (af) { e.preventDefault(); authForms[af.dataset.auth](af); return; }
  const f = e.target.closest('form[data-action]');
  if (f && forms[f.dataset.action]) { e.preventDefault(); forms[f.dataset.action](f); }
});
app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.change === 'today-project') { ui.todayPr = el.value; render(); }
  if (el.dataset.change === 'diary-photo' && el.files && el.files[0]) {
    const day = el.dataset.day; const file = el.files[0]; const old = (store.get().diary[day] || {}).photo;
    ui.photoBusy = true; render();
    uploadPhoto(currentUserId(), day, file)
      .then((path) => { saveDiary(day, { photo: path }); if (old) removePhoto(old); toast('Фото дня сохранено'); })
      .catch((err) => toast(err.offline ? 'Нет связи — фото не загрузилось' : 'Фото не загрузилось: ' + err.message))
      .finally(() => { ui.photoBusy = false; el.value = ''; render(); });
  }
  if (el.dataset.change === 'import' && el.files && el.files[0]) {
    const r = new FileReader();
    r.onload = async () => {
      try { if (await ask('Заменить текущие данные данными из файла?', { ok: 'Заменить' })) { importData(r.result); toast('Данные восстановлены'); } }
      catch (err) { toast('Не получилось: ' + err.message); }
      el.value = '';
    };
    r.readAsText(el.files[0]);
  }
});
document.addEventListener('keydown', (e) => {
  // N (или Т в русской раскладке) и ⌘K / Ctrl+K — быстро добавить задачу
  if (ui.screen === 'app' && !quickOpen() && !document.querySelector('#modal-root .backdrop, [data-ask]')) {
    const t = e.target; const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const k = (e.key || '').toLowerCase();
    if (((e.metaKey || e.ctrlKey) && (k === 'k' || k === 'л')) || (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && (k === 'n' || k === 'т'))) { e.preventDefault(); quick(); return; }
  }
  if (e.key !== 'Escape') return;
  if (ui.listMenu || ui.qMenu || ui.prMenu || ui.moreMenu) { ui.listMenu = false; ui.qMenu = false; ui.prMenu = false; ui.moreMenu = false; render(); }
  else if (ui.quickAdd && e.target.closest && e.target.closest('.quick-add')) { ui.quickAdd = null; render(); }
});

window.addEventListener('hashchange', () => { flushDiary(); readHash(); ui.listMenu = false; ui.qMenu = false; ui.prMenu = false; ui.moreMenu = false; ui.quickAdd = null; render(); window.scrollTo(0, 0); });
store.subscribe(() => { if (ui.screen === 'app') render(); });
auth.onChange((sess) => {
  if (!sess && ui.screen !== 'login') { endSession(); ui.screen = 'login'; ui.authTab = 'login'; setMsg('Ты вышла из аккаунта'); render(); }
});

// Возвращаемся в приложение (например, с другого устройства что-то добавили) — подтягиваем свежие данные
let lastPullAt = 0;
function refresh(minGap = 1000) {
  if (ui.screen !== 'app' || document.hidden) return;
  if (Date.now() - lastPullAt < minGap) return;
  if (diaryPending || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.diary)) return; // не мешаем писать
  lastPullAt = Date.now();
  pull().catch(() => {});
}
document.addEventListener('visibilitychange', () => refresh());
window.addEventListener('focus', () => refresh());
window.addEventListener('pageshow', () => refresh(0));
setInterval(() => refresh(12000), 120000);
onPhotoLoaded(() => { if (ui.screen === 'app') render(); });
window.addEventListener('online', () => { if (ui.screen === 'app') flush().then(() => pull()).catch(() => {}); });
setInterval(() => { if (ui.screen === 'app' && sync.pending) flush().catch(() => {}); }, 30000);

const link = auth.init();
readHash();
if (link.linkError) { ui.screen = 'login'; setMsg('Ссылка из письма не сработала: ' + link.linkError, 'err'); render(); }
else if (link.linkType === 'recovery') { ui.screen = 'new-password'; render(); }
else if (auth.session()) { enterApp(); }
else { ui.screen = 'login'; render(); }
startFish();

// Работа без интернета (после первого открытия)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
