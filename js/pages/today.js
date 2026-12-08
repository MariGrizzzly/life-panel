import { esc, todayISO, plural, longDate, addDays, doneDay } from '../util.js';
import { reportDue } from '../report.js';
import { greetingLine, isGolden } from '../texts.js';
import { icon, water, WAVE_PATH, WAVE_PATH_SOFT } from '../ui/icons.js';
import { chevron } from '../ui/fields.js';
import { projectOf, SPHERES, EVENT_CATS, habitStreak, NO_PROJECT, diaryStreak } from '../store.js';
import { taskRow } from './shared.js';

export function title(s) { return [greetingLine(s), longDate(todayISO())]; }

export function render(s, ui) {
  const today = todayISO();
  const todayTasks = s.tasks.filter((t) => t.date === today);
  const done = todayTasks.filter((t) => t.status === 'done').length;
  const total = todayTasks.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const events = s.events.filter((e) => e.date === today).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));

  // Фильтр: сфера или конкретный проект
  const filtered = todayTasks.filter((t) => {
    const p = projectOf(t);
    if (ui.todayPr !== 'all') return (t.projectId || 'none') === ui.todayPr;
    return ui.todaySphere === 'all' || p.sphere === ui.todaySphere;
  });
  const groups = [];
  [...s.projects, NO_PROJECT].forEach((p) => {
    const items = filtered.filter((t) => (t.projectId || null) === p.id);
    if (items.length) groups.push({ p, items });
  });

  const nextEvent = events.find((e) => e.time && e.time >= new Date().toTimeString().slice(0, 5));
  // Без «осталось N из M» — цифры уже есть в шаре справа; тут только ближайшее событие
  const summary = nextEvent ? `Дальше — «${esc(nextEvent.title)}» в ${esc(nextEvent.time)}.` : '';
  const yDay = addDays(today, -1);
  const yDone = s.tasks.filter((t) => t.status === 'done' && doneDay(t) === yDay).length;
  const rep = reportDue(s, today);
  const tomorrowEv = s.events.filter((e) => e.date === addDays(today, 1)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  const streak = diaryStreak();
  const wroteToday = !!(s.diary && s.diary[today] && (s.diary[today].text || s.diary[today].mood || (s.diary[today].answers || []).length));

  const wDoneN = s.tasks.filter((t) => t.date === today && t.status === 'done' && projectOf(t).sphere === 'work').length;
  const wDoingN = s.tasks.filter((t) => t.status === 'doing' && projectOf(t).sphere === 'work').length;

  const sphereSeg = [['all', 'Все'], ['personal', 'Личное'], ['work', 'Работа']].map(([id, label]) =>
    `<button class="${ui.todayPr === 'all' && ui.todaySphere === id ? 'on' : ''}" data-action="today-sphere" data-id="${id}">${label}</button>`).join('');
  const prOpt = (id, name, color) => `<button class="opt${ui.todayPr === id ? ' on' : ''}" role="option" aria-selected="${ui.todayPr === id}" data-action="pr-pick" data-id="${esc(id)}">${color ? `<span class="pdot" style="background:${esc(color)};width:9px;height:9px"></span>` : ''}<span style="flex:1">${esc(name)}</span>${ui.todayPr === id ? '<span aria-hidden="true">✓</span>' : ''}</button>`;
  const curP = s.projects.find((p) => p.id === ui.todayPr);
  const prSec = (sphere, label) => { const ps = s.projects.filter((p) => p.sphere === sphere && !p.archived); return ps.length ? `<div class="menu-sec">${label}</div>${ps.map((p) => prOpt(p.id, p.name, p.color)).join('')}` : ''; };
  const prCurrent = ui.todayPr === 'all' ? '<span>Все проекты</span>' : ui.todayPr === 'none' ? '<span class="pdot" style="background:#9AAAB5;width:9px;height:9px"></span><span>Без проекта</span>' : curP ? `<span class="pdot" style="background:${esc(curP.color)};width:9px;height:9px"></span><span>${esc(curP.name)}</span>` : '<span>Все проекты</span>';

  const habitsHtml = s.habits.map((h) => {
    const on = !!(s.habitLog[today] && s.habitLog[today][h.id]);
    const st = habitStreak(h.id);
    return `<button class="habit${on ? ' on' : ''}" data-action="habit" data-id="${esc(h.id)}" aria-pressed="${on}" data-key="h-${esc(h.id)}">${water(on ? 100 : 0, { key: h.id })}<span class="lbl">${esc(h.name)}</span><span class="st">${on ? `готово · серия ${st + 1}` : st ? `серия ${st} ${plural(st, ['день', 'дня', 'дней'])}` : 'сегодня ещё нет'}</span></button>`;
  }).join('');

  return `
<div class="fade" data-key="page-today" style="display:flex;flex-direction:column;gap:20px">
  ${s.hasDemo ? `<div class="demo-note"><span style="flex:1 1 260px">Сейчас здесь демо-данные, чтобы было видно, как всё работает. Когда начнёшь пользоваться по-настоящему — удали их одной кнопкой.</span><button class="btn small ghost" data-action="clear-demo">Удалить демо-данные</button></div>` : ''}

  <section class="hero" aria-label="Обзор дня">
    <div aria-hidden="true" data-skip-morph>
      <div class="ray" style="left:8%;width:70px;transform:rotate(18deg)"></div>
      <div class="ray" style="left:26%;width:40px;transform:rotate(12deg);animation-delay:2.2s"></div>
      <div class="ray" style="left:48%;width:90px;transform:rotate(20deg);animation-delay:4s"></div>
      <div class="ray" style="left:70%;width:50px;transform:rotate(14deg);animation-delay:1.2s"></div>
      <div class="caustic" style="width:260px;height:120px;left:10%;top:-40px"></div>
      <div class="caustic" style="width:200px;height:100px;left:55%;top:-30px;animation-delay:3s"></div>
      <span class="bub" style="width:10px;height:10px;left:12%;bottom:10px"></span>
      <span class="bub" style="width:6px;height:6px;left:18%;bottom:4px;animation-delay:1.4s;animation-duration:6s"></span>
      <span class="bub" style="width:8px;height:8px;left:37%;bottom:8px;animation-delay:2.6s"></span>
      <span class="bub" style="width:12px;height:12px;left:58%;bottom:6px;animation-delay:3.4s;animation-duration:6.5s"></span>
      <span class="bub" style="width:7px;height:7px;left:66%;bottom:4px;animation-delay:1.9s"></span>
    </div>
    <div class="golden-landscape" aria-hidden="true"><i></i><i></i><i></i><span class="golden-birds"><svg viewBox="0 0 120 40"><path d="M5 22q9 -12 18 0q9 -12 18 0 M48 12q7 -9 14 0q7 -9 14 0 M85 28q6 -8 12 0q6 -8 12 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span></div><div class="hero-row">
      <div class="hero-text">
        ${summary ? `<div style="font-size:18px;line-height:1.5;max-width:560px">${summary}</div>` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn white" data-action="quick-add">${icon('plus', 18, 2.2)}Задача</button>
          <button class="btn glass" data-action="add-event">${icon('calendar', 18)}Событие</button>
          <a class="btn glass" href="#diary">${icon('diary', 18)}Дневник</a>
        </div>
        <form class="quick" data-action="quick-inbox">
          <label for="qc" class="sr">${isGolden() ? 'Идея или ссылка на потом' : 'Улов: мысль, идея или ссылка на потом'}</label>
          <input id="qc" name="text" class="input" placeholder="${isGolden() ? 'Мысль, которая зажглась. Сохрани её' : 'Поймала мысль? Закидываю в улов'}" autocomplete="off" enterkeyhint="send">
        </form>
      </div>
      <div class="orbwrap" style="flex:none;display:flex;align-items:center;gap:18px">
        <div class="orb" style="--sun-progress:${pct}%" role="img" aria-label="Выполнено ${pct}% задач на сегодня">
          <div class="water" style="height:${pct}%">
            <svg class="wave2" viewBox="0 0 240 20" preserveAspectRatio="none" style="position:absolute;left:0;top:-12px;width:200%;height:13px" aria-hidden="true"><path d="${WAVE_PATH_SOFT}" fill="#A6DBFA" fill-opacity="0.75"></path></svg>
            <svg class="wave" viewBox="0 0 240 20" preserveAspectRatio="none" style="position:absolute;left:0;top:-9px;width:200%;height:10px" aria-hidden="true"><path d="${WAVE_PATH}" fill="#6BC0F5"></path></svg>
            <div style="position:absolute;inset:0;overflow:hidden" data-skip-morph>
              <span class="bub" style="width:6px;height:6px;left:30%;bottom:4px;animation-duration:3.6s"></span>
              <span class="bub" style="width:4px;height:4px;left:52%;bottom:2px;animation-delay:1.2s;animation-duration:3s"></span>
              <span class="bub" style="width:5px;height:5px;left:68%;bottom:6px;animation-delay:2.1s;animation-duration:4s"></span>
            </div>
          </div>
          <div class="orb-glint"></div>
        </div>
        <div><div class="disp" style="font-size:34px">${pct}%</div><div style="font-size:13px;margin-top:4px;color:#CFE6F8">сделано ${done} из ${total}</div></div>
      </div>
    </div>
  </section>

  <div class="row2">
    <section class="card" style="flex:2 1 560px;display:flex;flex-direction:column;gap:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <h2 class="h2" style="font-size:18px">Задачи на сегодня</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <div class="seg" role="group" aria-label="Сфера">${sphereSeg}</div>
          <div style="position:relative">
            <button class="selbtn" data-action="pr-menu" aria-haspopup="listbox" aria-expanded="${!!ui.prMenu}">${prCurrent}${chevron}</button>
            ${ui.prMenu ? `<div class="menu fade" role="listbox" style="top:48px;right:0;min-width:240px;max-height:360px;overflow:auto">
              ${prOpt('all', 'Все проекты', '')}${prOpt('none', 'Без проекта', '#9AAAB5')}
              ${prSec('work', 'Работа')}
              ${prSec('personal', 'Личное')}
            </div>` : ''}
          </div>
        </div>
      </div>
      ${groups.length ? `<div class="grid-cards">${groups.map(({ p, items }) => {
        const dn = items.filter((t) => t.status === 'done').length;
        const sp = SPHERES[p.sphere];
        return `<div class="pcard lift" data-key="pc-${esc(p.id || 'none')}">
          <div style="display:flex;align-items:center;gap:8px"><span class="pdot" style="background:${esc(p.color)}"></span>${p.id ? `<button class="ptitle" data-action="edit-project" data-id="${esc(p.id)}" title="Настройки проекта · чат в Битриксе">${esc(p.name)}${p.bitrixUrl ? `<span class="plink" aria-label="чат привязан">${icon('chat', 14, 2)}</span>` : ''}</button>` : `<span style="flex:1;font-size:15px;font-weight:600">${esc(p.name)}</span>`}<span class="chip" style="background:${sp.bg};color:${sp.fg}">${sp.label}</span><button class="iconbtn" data-action="quick-open" data-project="${esc(p.id || 'none')}" aria-label="Добавить задачу в «${esc(p.name)}»" title="Добавить задачу">${icon('plus', 18, 2.2)}</button></div>
          <div style="display:flex;align-items:center;gap:8px;margin:6px 0 2px"><div class="track" style="flex:1;height:5px"><div class="liquid" style="width:${Math.round((dn / items.length) * 100)}%"></div></div><span class="muted" style="font-size:12px;font-weight:600">${dn}/${items.length}</span></div>
          ${items.map((t) => taskRow(t, { meta: t.time })).join('')}
          ${quickAddForm(ui, p.id || 'none', today)}
        </div>`;
      }).join('')}</div>` : `<div class="empty">${total ? 'В этом фильтре на сегодня пусто' : (isGolden() ? 'Свободный горизонт. Добавь задачу, когда появится идея.' : 'На сегодня чисто. Нажми «Задача», когда что-то всплывёт.')}</div>`}
      <div style="display:flex;justify-content:flex-end;border-top:1px solid #F0F4F8;padding-top:10px"><button class="link" style="font-size:13px" data-action="go" data-to="tasks" data-sel="done">${yDone ? `Вчера сделано: ${yDone} — вся история →` : 'История сделанного →'}</button></div>
    </section>

    <div style="flex:1 1 300px;min-width:0;display:flex;flex-direction:column;gap:20px">
      <section class="card" style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between;align-items:center"><a class="h2" href="#calendar" style="color:inherit;text-decoration:none">Сегодня в календаре →</a><button class="link" data-action="add-event">+ Событие</button></div>
        ${events.length ? events.map((e) => { const c = EVENT_CATS[e.cat] || EVENT_CATS.personal; return `<button class="event" data-action="event-edit" data-id="${esc(e.id)}" data-key="ev-${esc(e.id)}"><div class="t">${esc(e.time || '—')}</div><div class="b" style="background:${c.bg}"><div style="font-size:14px;font-weight:500">${esc(e.title)}</div><div style="font-size:12px;font-weight:600;color:${c.fg}">${c.label}</div></div></button>`; }).join('') : '<div class="muted" style="font-size:14px">Событий нет</div>'}
        ${tomorrowEv.length ? `<div class="tmrw"><span class="label">Завтра</span>${tomorrowEv.map((e) => `<button class="link" data-action="event-edit" data-id="${esc(e.id)}"><b>${esc(e.time || 'весь день')}</b> ${esc(e.title)}</button>`).join('')}</div>` : ''}
      </section>
      <section class="dayclose">
        <div aria-hidden="true" data-skip-morph><span class="bub" style="width:7px;height:7px;left:85%;bottom:10px;animation-delay:.5s"></span><span class="bub" style="width:5px;height:5px;left:92%;bottom:6px;animation-delay:2.5s"></span></div>
        <div style="position:relative;display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><h2 class="h2" style="color:#FFFFFF">Закрыть день</h2></div>
        <button data-action="go" data-to="tasks" data-view="report" class="${rep.due ? 'due' : rep.done ? 'okd' : ''}"><span style="flex:1"><span style="font-size:14px;font-weight:600">${rep.done ? '✓ Отчиталась по задачам' : rep.due ? 'Пора отчитаться по задачам' : 'Отчёт по работе'}</span><small>${rep.done ? (rep.reportedAt ? `в ${new Date(rep.reportedAt).toTimeString().slice(0, 5)} · ` : '') + `${wDoneN} ${plural(wDoneN, ['задача готова', 'задачи готовы', 'задач готово'])}` : rep.due ? 'статусы → отчёт → чаты Битрикса' : `${wDoneN} ${plural(wDoneN, ['задача готова', 'задачи готовы', 'задач готово'])}, ${wDoingN} в работе${rep.before ? ' · бот напомнит в 17:10' : ''}`}</small></span><span aria-hidden="true">→</span></button>
        <button data-action="go" data-to="diary"><span style="flex:1"><span style="font-size:14px;font-weight:600">${wroteToday ? 'Дневник: запись есть' : 'Пара строк в дневник'}</span><small>${streak ? `${streak} ${plural(streak, ['день', 'дня', 'дней'])} подряд${wroteToday ? '' : ' — не прерывай серию'}` : 'настроение, мысли и фото дня'}</small></span><span aria-hidden="true">→</span></button>
      </section>
    </div>
  </div>

  <section class="card" style="display:flex;flex-direction:column;gap:10px">
    <h2 class="h2">Привычки</h2>
    ${s.habits.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">${habitsHtml}</div>` : '<div class="muted">Привычек пока нет. Добавить можно в Настройках.</div>'}
  </section>
</div>`;
}

// Строка быстрого добавления внутри карточки проекта
export function quickAddForm(ui, key, date) {
  if (ui.quickAdd !== key) return '';
  return `<form class="quick-add fade" data-action="quick-task" data-project="${esc(key)}" data-date="${esc(date || '')}" data-key="qa-${esc(key)}">
    <label for="qa-${esc(key)}" class="sr">Новая задача</label>
    <input id="qa-${esc(key)}" name="title" placeholder="Новая задача — Enter" autocomplete="off" enterkeyhint="done" data-autofocus>
    <button type="button" class="iconbtn" data-action="quick-more" aria-label="Открыть полную форму" title="Дата, время, теги">${icon('menu', 18)}</button>
    <button type="button" class="iconbtn" data-action="quick-close" aria-label="Закрыть">${icon('close', 16, 2)}</button>
  </form>`;
}
