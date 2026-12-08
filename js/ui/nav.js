import { icon, WAVE_PATH } from './icons.js';
import { esc } from '../util.js';

export const SECTIONS = [
  { id: 'today', label: 'Сегодня', group: 'daily' },
  { id: 'tasks', label: 'Задачи', group: 'daily' },
  { id: 'calendar', label: 'Календарь', group: 'daily' },
  { id: 'diary', label: 'Дневник', group: 'daily' },
  { id: 'goals', label: 'Цели и привычки', group: 'mine', soon: true },
  { id: 'sport', label: 'Спорт', group: 'mine' },
  { id: 'billiards', label: 'Бильярд', group: 'mine' },
  { id: 'english', label: 'Английский', group: 'mine', soon: true },
  { id: 'reading', label: 'Чтение', group: 'mine', soon: true },
  { id: 'blog', label: 'Блог', group: 'mine', soon: true },
  { id: 'review', label: 'Обзор недели', group: 'sum', soon: true },
  { id: 'settings', label: 'Настройки', group: 'sum' }
];

// Морская декорация меню: лучи, пузырьки, медуза. Рыбы запускаются из fish.js.
const SEA = `
<div class="sea" aria-hidden="true" data-skip-morph>
  <div class="caustic" style="width:240px;height:140px;left:-40px;top:-40px"></div>
  <div class="ray" style="left:4%;width:46px;height:75%;transform:rotate(14deg)"></div>
  <div class="ray" style="left:34%;width:28px;height:70%;transform:rotate(10deg);animation-delay:2.4s"></div>
  <div class="ray" style="left:58%;width:60px;height:80%;transform:rotate(18deg);animation-delay:4.6s"></div>
  <div class="ray" style="left:84%;width:34px;height:65%;transform:rotate(12deg);animation-delay:1.3s"></div>
  <span class="jelly" style="left:70%;top:86%;animation-delay:6s"><svg width="34" height="54" viewBox="0 0 34 54"><path d="M2 18 C 2 6 32 6 32 18 C 28 20 6 20 2 18 Z" fill="#F59BD0" fill-opacity="0.75"></path><path d="M8 19 C 6 30 12 38 8 50 M14 20 C 13 32 18 40 15 52 M20 20 C 22 32 16 42 20 52 M26 19 C 28 30 22 38 26 48" stroke="#F8B6DE" stroke-width="1.6" fill="none" stroke-opacity="0.7"></path></svg></span>
  <span class="bub bubtall" style="width:8px;height:8px;left:22%;bottom:-10px"></span>
  <span class="bub bubtall" style="width:5px;height:5px;left:48%;bottom:-10px;animation-delay:4s"></span>
  <span class="bub bubtall" style="width:6px;height:6px;left:76%;bottom:-10px;animation-delay:8s"></span>
  <span class="bub bubtall" style="width:4px;height:4px;left:90%;bottom:-10px;animation-delay:11s"></span>
</div>`;

export function sidebar({ section, name, badges, backupTitle, backupText, backupWarn }) {
  const btn = (s) => `<a class="nav-btn${s.id === section ? ' active' : ''}${s.soon ? ' soon' : ''}" href="#${s.id}" data-key="nav-${s.id}"${s.id === section ? ' aria-current="page"' : ''}>${icon(s.id === 'settings' ? 'settings' : s.id)}<span>${esc(s.label)}</span>${badges[s.id] ? `<span class="badge">${badges[s.id]}</span>` : ''}</a>`;
  const group = (g) => SECTIONS.filter((s) => s.group === g).map(btn).join('');
  return `
<nav class="sidebar" aria-label="Разделы" data-key="sidebar">
  ${SEA}<div class="golden-scenery" aria-hidden="true"><div class="golden-sky"></div><div class="golden-hill far"></div><div class="golden-hill near"></div><svg class="golden-grass" viewBox="0 0 248 180" preserveAspectRatio="xMidYMax slice"><g fill="none" stroke="#f4c18b" stroke-width="1.2" stroke-linecap="round"><path d="M25 180Q38 104 17 70M35 180Q45 125 66 99M65 180Q48 100 73 46M96 180Q96 108 115 73M175 180Q155 104 173 59M210 180Q225 95 208 38M220 180Q208 130 236 96"/><path d="M17 70l-7 -8m7 8 7 -12M73 46l-9 -10m9 10 5 -14M208 38l-8 -12m8 12 7 -14"/></g></svg><span class="golden-dust"></span></div>
  <div class="side-inner">
    <a class="brand" href="#today" aria-label="На «Сегодня»" style="color:inherit;text-decoration:none">
      <div class="brand-orb"><span class="water" style="height:58%;background:linear-gradient(180deg,#4AA3E3,#14629E)"><svg class="wave" viewBox="0 0 240 20" preserveAspectRatio="none" style="position:absolute;left:0;top:-4px;width:200%;height:5px" aria-hidden="true"><path d="${WAVE_PATH}" fill="#4AA3E3"></path></svg></span></div>
      <div><div class="brand-name">${esc(name || 'Моя панель')}</div><div class="brand-sub">личная панель</div></div>
    </a>
    ${group('daily')}
    <div class="nav-sec">Мои разделы</div>
    ${group('mine')}
    <div class="nav-sec">Итоги</div>
    ${group('sum')}
    <a class="backup" href="#settings" style="color:inherit;text-decoration:none"><span class="dot${backupWarn ? ' warn' : ''}"></span><span><b style="font-weight:600">${esc(backupTitle)}</b><br><span style="color:#A9CBE8">${esc(backupText)}</span></span></a>
  </div>
</nav>`;
}

const MAIN_TABS = ['today', 'tasks', 'calendar', 'diary'];
export function tabbar(section, moreOpen = false) {
  const a = (id, label, ic) => `<a href="#${id}" class="${section === id ? 'on' : ''}">${icon(ic, 22)}${label}</a>`;
  const inMore = !MAIN_TABS.includes(section);
  const sheet = moreOpen ? `<div class="moresheet fade" role="menu" aria-label="Все разделы">
      ${SECTIONS.filter((x) => !MAIN_TABS.includes(x.id)).map((x) => `<a href="#${x.id}" role="menuitem" class="${x.id === section ? 'on' : ''}${x.soon ? ' soon' : ''}">${icon(x.id === 'settings' ? 'settings' : x.id, 22)}<span>${esc(x.label)}</span></a>`).join('')}
    </div>` : '';
  return `<nav class="tabbar" aria-label="Разделы" data-key="tabbar">
    ${sheet}
    ${a('today', 'Сегодня', 'today')}${a('tasks', 'Задачи', 'tasks')}
    <button class="plus" data-action="quick-add" aria-label="Новая задача">${icon('plus', 24, 2.2)}</button>
    ${a('calendar', 'Календарь', 'calendar')}${a('diary', 'Дневник', 'diary')}
    <button class="${inMore || moreOpen ? 'on' : ''}" data-action="more-menu" aria-expanded="${moreOpen}" aria-haspopup="menu">${icon('menu', 22)}${inMore ? esc((SECTIONS.find((x) => x.id === section) || {}).label || 'Ещё').split(' ')[0] : 'Ещё'}</button>
  </nav>`;
}
