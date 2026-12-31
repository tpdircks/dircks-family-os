/* Elite 14 home-screen app. All data stays in localStorage on this phone. */
(function () {
  'use strict';

  const VERSION = '20261231e';
  const content = window.Elite14Content;
  const model = window.Elite14Model;
  const storage = window.localStorage;
  const params = new URLSearchParams(location.search);
  const URGE_MS = Math.max(1000, (Number(params.get('urgeSeconds')) || 14 * 60) * 1000);

  let state = model.load(storage);
  let view = 'today';
  let browseDay = 1;
  let unlocked = !state.pinEnabled;
  let pinBuffer = '';
  let pinMode = '';
  let pinDraft = '';
  let onboardStep = 0;
  let draft = null;
  let stumbleStep = 0;
  let stumbleDraft = { trigger: '', toldSomeone: false, tradeMade: false };
  let sundayWeek = 'week1';
  let audioCtx = null;
  let wakeLock = null;
  let tickTimer = null;
  let clockNow = Date.now();

  const app = document.getElementById('app');

  function persist() {
    state = model.save(storage, state);
  }

  function todayDay() {
    return model.currentDayNumber(state.startDate, new Date());
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function registerWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
      console.warn('Elite 14 offline shell was not installed.', error);
    });
  }

  function primeAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended' && audioCtx.resume) {
        const resumed = audioCtx.resume();
        if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
      }
      const buffer = audioCtx.createBuffer(1, 1, 22050);
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);
      source.start(0);
    } catch (error) { /* audio stays locked until the next tap */ }
  }

  function tone(when, frequency, length) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.2, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(when);
    osc.stop(when + length + 0.02);
  }

  function playAlert() {
    primeAudio();
    if (!audioCtx) return;
    const start = () => {
      if (!audioCtx || audioCtx.state !== 'running') return;
      const now = audioCtx.currentTime;
      tone(now, 880, 0.18);
      tone(now + 0.22, 1175, 0.28);
    };
    if (audioCtx.state === 'suspended' && audioCtx.resume) {
      const resumed = audioCtx.resume();
      if (resumed && typeof resumed.then === 'function') {
        resumed.then(start).catch(() => {});
        return;
      }
    }
    start();
  }

  async function syncWakeLock(want) {
    if (!navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
    try {
      if (want && document.visibilityState === 'visible' && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!want && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch (error) { /* the screen may still sleep on this phone */ }
  }

  function startTicker() {
    if (tickTimer) return;
    tickTimer = setInterval(() => {
      clockNow = Date.now();
      if (state.urgeTimer) {
        const left = model.remainingMs(state.urgeTimer, clockNow);
        const node = document.getElementById('urge-clock');
        if (node) node.textContent = model.formatClock(left);
        if (left <= 0 && !state.urgeTimer.chimed) {
          state.urgeTimer.chimed = true;
          persist();
          playAlert();
          view = 'urge-done';
          render();
        }
      }
    }, 250);
  }

  function stopTicker() {
    if (!tickTimer) return;
    clearInterval(tickTimer);
    tickTimer = null;
  }

  function navHtml(current) {
    const items = [
      ['today', 'Today'],
      ['checkpoints', 'Checkpoints'],
      ['urge', 'Urge'],
      ['tracker', 'Tracker'],
      ['more', 'More']
    ];
    return `<nav class="nav" aria-label="Elite 14">${items.map(([id, label]) => (
      `<button type="button" class="${id === 'urge' ? 'urge-nav' : ''}" data-go="${id}" ${current === id ? 'aria-current="page"' : ''}>${label}</button>`
    )).join('')}</nav>`;
  }

  function topbar(title, sub) {
    return `<header class="topbar">
      <div class="brand">
        <div class="mark" aria-hidden="true">E</div>
        <div>
          <div class="brand-name">${escapeHtml(title)}</div>
          <div class="brand-sub">${escapeHtml(sub || 'Elite 14')}</div>
        </div>
      </div>
    </header>`;
  }

  function pinScreen(title, hint) {
    const dots = [0, 1, 2, 3].map((i) => `<span class="${pinBuffer.length > i ? 'on' : ''}"></span>`).join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
    return `<main class="shell no-nav">
      ${topbar('Elite 14', 'Private on this phone')}
      <section class="card">
        <p class="eyebrow">PIN</p>
        <h1>${escapeHtml(title)}</h1>
        <p class="muted">${escapeHtml(hint)}</p>
        <div class="pin-dots" aria-hidden="true">${dots}</div>
        <p id="pin-status" class="status" role="status"></p>
        <div class="pin-pad">${keys.map((key) => {
          if (!key) return '<span></span>';
          if (key === 'del') return '<button type="button" data-pin="del">Delete</button>';
          return `<button type="button" data-pin="${key}">${key}</button>`;
        }).join('')}</div>
        ${pinMode === 'unlock' ? '' : '<button type="button" class="btn secondary full" data-action="pin-cancel">Cancel</button>'}
      </section>
    </main>`;
  }

  function welcomeScreen() {
    const c = content.COVER;
    return `<main class="shell no-nav">
      <p class="eyebrow">${escapeHtml(c.eyebrow)}</p>
      <h1>${escapeHtml(c.title)}<br>${escapeHtml(c.subtitle)}</h1>
      <p class="italic muted">${escapeHtml(c.tagline)}</p>
      <section class="card gold-edge">
        <p class="eyebrow">${escapeHtml(c.prepared)}</p>
        <h2>${escapeHtml(state.firstName || 'Isaiah')}</h2>
        <p>${escapeHtml(c.intro)}</p>
      </section>
      <p class="muted">${escapeHtml(c.author)}. ${escapeHtml(c.book)}. ${escapeHtml(c.site)}</p>
      <button type="button" class="btn primary full" data-action="onboard-start">Start the 14 days</button>
    </main>`;
  }

  function onboardScreen() {
    if (!draft) {
      draft = {
        firstName: state.firstName || '',
        why: state.why || '',
        triggers: state.triggers.map((row) => ({ ...row })),
        dangerHours: state.dangerHours || '',
        favoriteTradeIds: state.favoriteTradeIds.slice(),
        customTrade: state.customTrade || '',
        startDate: state.startDate || model.isoDate(new Date())
      };
    }
    const steps = [
      () => `<p class="eyebrow">STEP 1 OF 5</p><h1>Your first name</h1>
        <label for="first-name">First name</label>
        <input id="first-name" type="text" maxlength="40" value="${escapeHtml(draft.firstName)}" autocomplete="given-name">`,
      () => `<p class="eyebrow">STEP 2 OF 5</p><h1>Who I Want to Be at 25</h1>
        <p>${escapeHtml(content.WHY.body)}</p>
        <label for="why">${escapeHtml(content.WHY.label)}</label>
        <textarea id="why" maxlength="240">${escapeHtml(draft.why)}</textarea>`,
      () => `<p class="eyebrow">STEP 3 OF 5</p><h1>Top 3 triggers and danger hours</h1>
        <p>${escapeHtml(content.TRIGGERS.body)}</p>
        ${draft.triggers.map((row, i) => `<section class="card">
          <label>Trigger ${i + 1}</label>
          <input data-trigger="${i}" data-field="trigger" type="text" value="${escapeHtml(row.trigger)}" placeholder="MY TOP 3 TRIGGERS">
          <label>Time of day</label>
          <input data-trigger="${i}" data-field="timeOfDay" type="text" value="${escapeHtml(row.timeOfDay)}">
          <label>What I usually feel right before</label>
          <input data-trigger="${i}" data-field="feeling" type="text" value="${escapeHtml(row.feeling)}">
        </section>`).join('')}
        <label for="danger-hours">Danger hours</label>
        <input id="danger-hours" type="text" value="${escapeHtml(draft.dangerHours)}" placeholder="Late night, after homework">`,
      () => `<p class="eyebrow">STEP 4 OF 5</p><h1>Favorite 14-Minute Trades</h1>
        <p>${escapeHtml(content.TRADE_MENU_LABEL)}</p>
        <div class="stack">${content.TRADES.map((trade) => `<button type="button" class="choice" data-trade="${trade.id}" aria-pressed="${draft.favoriteTradeIds.includes(trade.id)}">
          <strong>${escapeHtml(trade.name)}</strong>
          <span>${escapeHtml(trade.detail)}</span>
        </button>`).join('')}</div>
        ${draft.favoriteTradeIds.includes('own') ? `<label for="custom-trade">Your Own Trade</label>
          <input id="custom-trade" type="text" maxlength="80" value="${escapeHtml(draft.customTrade)}">` : ''}`,
      () => `<p class="eyebrow">STEP 5 OF 5</p><h1>Start date</h1>
        <p>Day 1 begins on this date. You can still browse every mission.</p>
        <label for="start-date">Start date</label>
        <input id="start-date" type="date" value="${escapeHtml(draft.startDate)}">
        <p class="muted">Optional: add a 4-digit PIN later in More. Everything stays on this phone.</p>`
    ];
    const last = onboardStep === steps.length - 1;
    return `<main class="shell no-nav">
      ${topbar('Elite 14', 'Set up')}
      <section class="card">${steps[onboardStep]()}</section>
      <p id="onboard-status" class="status" role="status"></p>
      <div class="row">
        <button type="button" class="btn secondary" data-action="onboard-back">${onboardStep === 0 ? 'Back' : 'Back'}</button>
        <button type="button" class="btn primary" data-action="${last ? 'onboard-finish' : 'onboard-next'}">${last ? 'Begin Day 1' : 'Next'}</button>
      </div>
    </main>`;
  }

  function todayScreen() {
    const current = todayDay();
    const dayNum = model.clampDay(browseDay || current);
    const mission = content.dayByNumber(dayNum);
    const log = state.days[dayNum];
    const viewingToday = dayNum === current;
    return `<main class="shell">
      ${topbar(state.firstName ? `${state.firstName}` : 'Elite 14', viewingToday ? `Day ${dayNum} of 14` : `Browsing Day ${dayNum}`)}
      <div class="day-nav">
        <button type="button" class="btn secondary" data-action="day-prev" ${dayNum <= 1 ? 'disabled' : ''}>Prev</button>
        <div>
          <div class="brand-name">Day ${String(dayNum).padStart(2, '0')}</div>
          ${mission.checkpoint ? `<span class="pill">CHECKPOINT ${mission.checkpoint}</span>` : ''}
        </div>
        <button type="button" class="btn secondary" data-action="day-next" ${dayNum >= 14 ? 'disabled' : ''}>Next</button>
      </div>
      <section class="card gold-edge">
        <p class="eyebrow">TODAY'S MISSION</p>
        <h1>${escapeHtml(mission.title)}</h1>
        <p><span class="section-label">Read</span><br>${escapeHtml(mission.read)}</p>
        <p><span class="section-label">Concrete action</span><br>${escapeHtml(mission.action)}</p>
        <p><span class="section-label">14-Minute Trade</span><br>${escapeHtml(mission.trade)}</p>
        <p class="muted"><span class="section-label">Reflect</span><br>${escapeHtml(mission.reflect)}</p>
      </section>
      <section class="card">
        ${content.CHECKBOXES.map((box) => `<button type="button" class="check" data-check="${box.id}" data-day="${dayNum}" aria-pressed="${log[box.id]}">
          <span class="box" aria-hidden="true"></span><span>${escapeHtml(box.today)}</span>
        </button>`).join('')}
        <label for="reflection" style="margin-top:12px">One honest line</label>
        <textarea id="reflection" data-day="${dayNum}" maxlength="240" placeholder="${escapeHtml(mission.reflect)}">${escapeHtml(log.reflection)}</textarea>
      </section>
      ${mission.checkpoint ? `<button type="button" class="btn gold full" data-go="checkpoints">Open Checkpoint ${mission.checkpoint}</button>` : ''}
      ${!viewingToday ? `<button type="button" class="btn secondary full" data-action="day-today">Back to today</button>` : ''}
      ${navHtml('today')}
    </main>`;
  }

  function urgeScreen() {
    const trades = model.favoriteTrades(state);
    const timer = state.urgeTimer;
    const left = timer ? model.remainingMs(timer, clockNow) : URGE_MS;
    return `<main class="shell focus">
      ${topbar('Urge', '14-Minute Trade')}
      <p class="quote italic">${escapeHtml(content.GAP_QUOTE.text)}</p>
      <div class="clock" id="urge-clock" role="timer">${model.formatClock(left)}</div>
      ${timer ? '' : '<button type="button" class="btn primary full" data-action="urge-start">Start 14 minutes</button>'}
      <section class="card gold-edge">
        <p class="eyebrow">WHO I WANT TO BE AT 25</p>
        <h2>${escapeHtml(state.why || 'Write your why in setup.')}</h2>
      </section>
      <section class="card">
        <p class="section-label">Widen the Gap</p>
        <div class="steps">${content.GAP_STEPS.map((step) => `<div class="step"><strong>Step ${step.n}. ${escapeHtml(step.title)}</strong><p class="muted">${escapeHtml(step.detail)}</p></div>`).join('')}</div>
      </section>
      <section class="card">
        <p class="section-label">Your trades</p>
        <div class="stack">${trades.map((trade) => `<button type="button" class="choice" data-urge-trade="${trade.id}" aria-pressed="${timer?.tradeId === trade.id}">
          <strong>${escapeHtml(trade.name)}</strong><span>${escapeHtml(trade.detail || '')}</span>
        </button>`).join('')}</div>
      </section>
      ${timer ? '<button type="button" class="btn secondary full" data-action="urge-cancel">End early</button>' : ''}
      <button type="button" class="btn ghost full" data-go="today">Back to Today</button>
    </main>`;
  }

  function urgeDoneScreen() {
    const trades = model.favoriteTrades(state);
    const picked = trades.find((row) => row.id === state.urgeTimer?.tradeId) || trades[0];
    return `<main class="shell focus">
      ${topbar('Trade complete', '14 minutes')}
      <section class="card navy">
        <p class="eyebrow">TIME</p>
        <h1>The 14 minutes are done.</h1>
        <p>Did you make the trade?</p>
      </section>
      <section class="card">
        <p class="muted">${escapeHtml(picked ? picked.name : '14-Minute Trade')}</p>
        <div class="stack">
          <button type="button" class="btn primary full" data-action="urge-yes">Yes, I made the trade</button>
          <button type="button" class="btn secondary full" data-action="urge-no">Not this time</button>
        </div>
      </section>
    </main>`;
  }

  function checkpointsScreen() {
    const copy = content.CHECKPOINTS_COPY;
    const current = todayDay();
    return `<main class="shell">
      ${topbar('Checkpoints', 'Not finish lines')}
      <section class="card gold-edge">
        <p class="eyebrow">${escapeHtml(copy.cite)}</p>
        <h1>${escapeHtml(copy.heading)}</h1>
        <p>${escapeHtml(copy.body)}</p>
      </section>
      <p class="section-label">${escapeHtml(copy.rewardsLabel)}</p>
      <div class="badge-grid">${copy.items.map((item) => {
        const earned = Boolean(state.checkpointsEarned[item.day]);
        const reached = current >= item.day;
        const cls = earned ? 'earned' : (reached ? '' : 'locked');
        return `<article class="badge ${cls}">
          <p class="eyebrow">${escapeHtml(item.badge)}</p>
          <h2>Day ${item.day}: ${escapeHtml(item.title)}</h2>
          <p class="muted">${earned ? 'Earned. A slip never takes this away.' : (reached ? 'This checkpoint is open.' : 'This checkpoint opens on its day.')}</p>
          <label for="reward-${item.day}">${escapeHtml(item.rewardLabel)}</label>
          <input id="reward-${item.day}" data-reward="${item.day}" type="text" maxlength="80" value="${escapeHtml(state.checkpointRewards[item.day])}" placeholder="Pick this with your dad">
          <button type="button" class="btn ${earned ? 'secondary' : 'primary'} full" data-claim="${item.day}" ${reached || earned ? '' : 'disabled'}>${earned ? 'Checkpoint saved' : 'Claim checkpoint'}</button>
        </article>`;
      }).join('')}</div>
      ${navHtml('checkpoints')}
    </main>`;
  }

  function trackerScreen() {
    const cols = content.CHECKBOXES;
    return `<main class="shell">
      ${topbar('Tracker', content.TRACKER.kicker)}
      <h1>${escapeHtml(content.TRACKER.heading)}</h1>
      <p>${escapeHtml(content.TRACKER.intro)}</p>
      <div class="grid-wrap card">
        <table class="tracker">
          <thead><tr>
            <th>DAY</th>
            ${cols.map((col) => `<th>${escapeHtml(col.tracker)}</th>`).join('')}
            <th>QUICK NOTE, TRADE USED, OR WIN</th>
          </tr></thead>
          <tbody>${content.DAYS.map((mission) => {
            const log = state.days[mission.day];
            return `<tr class="${mission.checkpoint ? 'cp' : ''}">
              <td class="day">Day ${String(mission.day).padStart(2, '0')}${mission.checkpoint ? ' CP' : ''}</td>
              ${cols.map((col) => `<td><button type="button" class="cell" data-check="${col.id}" data-day="${mission.day}" aria-pressed="${log[col.id]}" aria-label="${escapeHtml(col.today)} day ${mission.day}">${log[col.id] ? '✓' : ''}</button></td>`).join('')}
              <td><input class="note" data-note="${mission.day}" type="text" maxlength="80" value="${escapeHtml(log.reflection)}"></td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
      <button type="button" class="btn primary full" data-go="sunday">Sunday Check-In</button>
      ${navHtml('tracker')}
    </main>`;
  }

  function sundayScreen() {
    const week = state.sunday[sundayWeek];
    const copy = content.SUNDAY;
    return `<main class="shell">
      ${topbar('Sunday Check-In', '5 minutes')}
      <section class="card gold-edge">
        <p class="eyebrow">${escapeHtml(copy.cite)}</p>
        <h1>${escapeHtml(copy.heading)}</h1>
        <p>${escapeHtml(copy.body)}</p>
      </section>
      <div class="row">
        <button type="button" class="btn ${sundayWeek === 'week1' ? 'primary' : 'secondary'}" data-week="week1">Week 1</button>
        <button type="button" class="btn ${sundayWeek === 'week2' ? 'primary' : 'secondary'}" data-week="week2">Week 2</button>
      </div>
      <section class="card">
        <p class="section-label">${sundayWeek === 'week1' ? copy.week1 : copy.week2}</p>
        ${copy.questions.map((q) => `<label for="sun-${q.id}">${escapeHtml(q.label)}: ${escapeHtml(q.prompt)}</label>
          <textarea id="sun-${q.id}" data-sunday="${q.id}">${escapeHtml(week[q.id])}</textarea>`).join('')}
      </section>
      <button type="button" class="btn secondary full" data-go="tracker">Back to Tracker</button>
      ${navHtml('tracker')}
    </main>`;
  }

  function stumbleScreen() {
    const copy = content.STUMBLE;
    if (stumbleStep === 0) {
      return `<main class="shell">
        ${topbar('Stumble', 'Never miss twice')}
        <section class="card gold-edge">
          <h1>${escapeHtml(copy.heading)}</h1>
          <p>${escapeHtml(copy.intro)}</p>
          <p>${escapeHtml(copy.guideBody)}</p>
        </section>
        <button type="button" class="btn primary full" data-action="stumble-next">Start the reset</button>
        <button type="button" class="btn secondary full" data-go="more">Back</button>
        ${navHtml('more')}
      </main>`;
    }
    const step = copy.steps[stumbleStep - 1];
    const last = stumbleStep === copy.steps.length;
    return `<main class="shell no-nav">
      ${topbar('Stumble', `Step ${stumbleStep} of 4`)}
      <section class="card gold-edge">
        <p class="eyebrow">${escapeHtml(step.title)}</p>
        <h1>${escapeHtml(step.title)}</h1>
        <p>${escapeHtml(step.body)}</p>
        ${step.id === 'tell' ? `<label for="stumble-person">${escapeHtml(copy.personLabel)}</label>
          <input id="stumble-person" type="text" value="${escapeHtml(state.stumblePerson)}">` : ''}
        ${step.id === 'first5' ? `<label for="stumble-move">${escapeHtml(copy.moveLabel)}</label>
          <input id="stumble-move" type="text" value="${escapeHtml(state.stumbleMove)}">` : ''}
        ${step.id === 'trigger' ? `<label for="stumble-trigger">Write the trigger</label>
          <textarea id="stumble-trigger">${escapeHtml(stumbleDraft.trigger)}</textarea>` : ''}
        ${step.id === 'trade' ? `<p class="muted">A checkpoint you already earned stays earned.</p>` : ''}
      </section>
      <div class="row">
        <button type="button" class="btn secondary" data-action="stumble-back">Back</button>
        <button type="button" class="btn primary" data-action="${last ? 'stumble-finish' : 'stumble-next'}">${last ? 'I made the trade' : 'Next'}</button>
      </div>
    </main>`;
  }

  function moreScreen() {
    return `<main class="shell">
      ${topbar('More', 'Private tools')}
      <section class="card">
        <button type="button" class="btn secondary full" data-go="stumble">I stumbled</button>
        <div style="height:8px"></div>
        <button type="button" class="btn secondary full" data-go="urge-card">Urge card</button>
        <div style="height:8px"></div>
        <button type="button" class="btn secondary full" data-go="sunday">Sunday Check-In</button>
        <div style="height:8px"></div>
        <button type="button" class="btn secondary full" data-go="day14">Day 14 Reflection</button>
        <div style="height:8px"></div>
        <button type="button" class="btn secondary full" data-go="about">About</button>
      </section>
      <section class="card">
        <h2>PIN</h2>
        <p class="muted">${state.pinEnabled ? 'A 4-digit PIN is on for this phone.' : 'Optional. The PIN stays on this phone only.'}</p>
        ${state.pinEnabled
          ? '<button type="button" class="btn secondary full" data-action="pin-off">Turn PIN off</button>'
          : '<button type="button" class="btn secondary full" data-action="pin-on">Set a 4-digit PIN</button>'}
      </section>
      <section class="card">
        <h2>Reset all data</h2>
        <p class="muted">This clears the challenge, notes, checkpoints, and PIN from this phone.</p>
        <button type="button" class="btn danger full" data-action="reset">Reset all data</button>
      </section>
      ${navHtml('more')}
    </main>`;
  }

  function aboutScreen() {
    const note = content.TROY_NOTE;
    const cover = content.COVER;
    return `<main class="shell">
      ${topbar('About', cover.site)}
      <section class="card gold-edge">
        <p class="eyebrow">${escapeHtml(cover.eyebrow)}</p>
        <h1>Elite Mindset</h1>
        <p>${escapeHtml(cover.book)}</p>
        <p><a href="${cover.siteUrl}" rel="noreferrer">${escapeHtml(cover.site)}</a></p>
      </section>
      <section class="card">
        <h2>${escapeHtml(note.heading)}</h2>
        ${note.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        <p class="muted">${escapeHtml(note.signoff)}</p>
      </section>
      <p class="muted">All notes stay on this phone. No account. No Life OS data.</p>
      <button type="button" class="btn secondary full" data-go="more">Back</button>
      ${navHtml('more')}
    </main>`;
  }

  function urgeCardScreen() {
    const card = content.URGE_CARD;
    return `<main class="shell">
      ${topbar('Urge card', card.motto)}
      <section class="card navy">
        <p class="eyebrow">${escapeHtml(card.kicker)}</p>
        <h1>${escapeHtml(card.title)}</h1>
        <ol>${card.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
        <p>${escapeHtml(card.tradesLine)}</p>
      </section>
      <section class="card gold-edge">
        <p class="eyebrow">${escapeHtml(card.whyLabel)}</p>
        <h2>${escapeHtml(state.why || '')}</h2>
        <p class="section-label">${escapeHtml(card.neverMiss)}</p>
        <p>${escapeHtml(card.slipTitle)}</p>
        <ol>${card.slipSteps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
        <p>${escapeHtml(card.close)}</p>
      </section>
      <button type="button" class="btn secondary full" data-go="more">Back</button>
      ${navHtml('more')}
    </main>`;
  }

  function day14Screen() {
    const copy = content.DAY14_REFLECTION;
    return `<main class="shell">
      ${topbar('Day 14', 'Who am I becoming?')}
      <h1>${escapeHtml(copy.heading)}</h1>
      ${copy.questions.map((q, i) => `<section class="card">
        <label for="d14-${i}">${i + 1}. ${escapeHtml(q)}</label>
        <textarea id="d14-${i}" data-d14="${i}">${escapeHtml(state.day14Reflection[i])}</textarea>
      </section>`).join('')}
      <button type="button" class="btn secondary full" data-go="more">Back</button>
      ${navHtml('more')}
    </main>`;
  }

  function render() {
    clockNow = Date.now();
    if (!unlocked && state.pinEnabled) {
      pinMode = 'unlock';
      app.innerHTML = pinScreen('Enter your PIN', 'This challenge stays locked on this phone.');
      return;
    }
    if (pinMode === 'set' || pinMode === 'confirm' || pinMode === 'off') {
      const titles = { set: 'Choose a 4-digit PIN', confirm: 'Enter the PIN again', off: 'Enter your PIN to turn it off' };
      app.innerHTML = pinScreen(titles[pinMode], 'Four digits. Stored only on this phone.');
      return;
    }
    if (!state.onboarded) {
      app.innerHTML = onboardStep === 0 && !draft ? welcomeScreen() : onboardScreen();
      return;
    }
    if (state.urgeTimer && model.remainingMs(state.urgeTimer, clockNow) <= 0) {
      if (!state.urgeTimer.chimed) {
        state.urgeTimer.chimed = true;
        persist();
        playAlert();
      }
      view = 'urge-done';
    } else if (state.urgeTimer && view !== 'urge' && view !== 'urge-done') {
      view = 'urge';
    }
    const screens = {
      today: todayScreen,
      urge: urgeScreen,
      'urge-done': urgeDoneScreen,
      checkpoints: checkpointsScreen,
      tracker: trackerScreen,
      sunday: sundayScreen,
      stumble: stumbleScreen,
      more: moreScreen,
      about: aboutScreen,
      'urge-card': urgeCardScreen,
      day14: day14Screen
    };
    app.innerHTML = (screens[view] || todayScreen)();
    const timerOn = Boolean(state.urgeTimer) && view !== 'urge-done';
    syncWakeLock(timerOn);
    if (timerOn) startTicker();
    else stopTicker();
  }

  function readOnboardFields() {
    if (!draft) return;
    const name = document.getElementById('first-name');
    const why = document.getElementById('why');
    const danger = document.getElementById('danger-hours');
    const custom = document.getElementById('custom-trade');
    const start = document.getElementById('start-date');
    if (name) draft.firstName = name.value;
    if (why) draft.why = why.value;
    if (danger) draft.dangerHours = danger.value;
    if (custom) draft.customTrade = custom.value;
    if (start) draft.startDate = start.value;
    document.querySelectorAll('[data-trigger]').forEach((input) => {
      const i = Number(input.getAttribute('data-trigger'));
      const field = input.getAttribute('data-field');
      if (draft.triggers[i] && field) draft.triggers[i][field] = input.value;
    });
  }

  function go(next) {
    view = next;
    if (next === 'today') browseDay = todayDay();
    if (next === 'stumble') {
      stumbleStep = 0;
      stumbleDraft = { trigger: '', toldSomeone: false, tradeMade: false };
    }
    render();
  }

  async function finishPin() {
    const pin = pinBuffer;
    pinBuffer = '';
    if (!model.validPin(pin)) {
      render();
      const status = document.getElementById('pin-status');
      if (status) status.textContent = 'Use 4 digits.';
      return;
    }
    if (pinMode === 'unlock') {
      const hash = await model.hashPin(pin, state.pinSalt);
      if (hash !== state.pinHash) {
        render();
        const status = document.getElementById('pin-status');
        if (status) status.textContent = 'That PIN did not match.';
        return;
      }
      unlocked = true;
      pinMode = '';
      render();
      return;
    }
    if (pinMode === 'set') {
      pinDraft = pin;
      pinMode = 'confirm';
      render();
      return;
    }
    if (pinMode === 'confirm') {
      if (pin !== pinDraft) {
        pinMode = 'set';
        pinDraft = '';
        render();
        const status = document.getElementById('pin-status');
        if (status) status.textContent = 'The two PINs did not match.';
        return;
      }
      const salt = model.randomSalt();
      state.pinSalt = salt;
      state.pinHash = await model.hashPin(pin, salt);
      state.pinEnabled = true;
      persist();
      pinMode = '';
      pinDraft = '';
      unlocked = true;
      render();
      return;
    }
    if (pinMode === 'off') {
      const hash = await model.hashPin(pin, state.pinSalt);
      if (hash !== state.pinHash) {
        render();
        const status = document.getElementById('pin-status');
        if (status) status.textContent = 'That PIN did not match.';
        return;
      }
      state.pinEnabled = false;
      state.pinSalt = '';
      state.pinHash = '';
      persist();
      pinMode = '';
      render();
    }
  }

  function onClick(event) {
    const pinBtn = event.target.closest('[data-pin]');
    if (pinBtn) {
      const key = pinBtn.getAttribute('data-pin');
      if (key === 'del') pinBuffer = pinBuffer.slice(0, -1);
      else if (pinBuffer.length < 4) pinBuffer += key;
      render();
      if (pinBuffer.length === 4) finishPin();
      return;
    }
    const goBtn = event.target.closest('[data-go]');
    if (goBtn) {
      const next = goBtn.getAttribute('data-go');
      if (next === 'urge') {
        primeAudio();
        if (!state.urgeTimer) {
          const trades = model.favoriteTrades(state);
          state.urgeTimer = {
            startedAt: Date.now(),
            deadline: Date.now() + URGE_MS,
            durationMs: URGE_MS,
            chimed: false,
            tradeId: trades[0]?.id || ''
          };
          persist();
        }
      }
      go(next);
      return;
    }
    const tradeBtn = event.target.closest('[data-trade]');
    if (tradeBtn && draft) {
      readOnboardFields();
      const id = tradeBtn.getAttribute('data-trade');
      if (draft.favoriteTradeIds.includes(id)) draft.favoriteTradeIds = draft.favoriteTradeIds.filter((row) => row !== id);
      else draft.favoriteTradeIds.push(id);
      render();
      return;
    }
    const urgeTrade = event.target.closest('[data-urge-trade]');
    if (urgeTrade) {
      primeAudio();
      if (!state.urgeTimer) {
        state.urgeTimer = {
          startedAt: Date.now(),
          deadline: Date.now() + URGE_MS,
          durationMs: URGE_MS,
          chimed: false,
          tradeId: urgeTrade.getAttribute('data-urge-trade')
        };
      } else {
        state.urgeTimer.tradeId = urgeTrade.getAttribute('data-urge-trade');
      }
      persist();
      view = 'urge';
      render();
      return;
    }
    const check = event.target.closest('[data-check]');
    if (check) {
      const day = Number(check.getAttribute('data-day'));
      const field = check.getAttribute('data-check');
      const nextVal = !state.days[day][field];
      state = model.setDayField(state, day, field, nextVal);
      persist();
      render();
      return;
    }
    const claim = event.target.closest('[data-claim]');
    if (claim) {
      const day = Number(claim.getAttribute('data-claim'));
      const input = document.getElementById(`reward-${day}`);
      if (input) state = model.setCheckpointReward(state, day, input.value);
      state = model.earnCheckpoint(state, day);
      persist();
      render();
      return;
    }
    const week = event.target.closest('[data-week]');
    if (week) {
      sundayWeek = week.getAttribute('data-week');
      render();
      return;
    }
    const action = event.target.closest('[data-action]')?.getAttribute('data-action');
    if (!action) return;
    if (action === 'onboard-start') {
      onboardStep = 0;
      draft = null;
      app.innerHTML = onboardScreen();
      return;
    }
    if (action === 'onboard-back') {
      readOnboardFields();
      if (onboardStep === 0) {
        draft = null;
        render();
        return;
      }
      onboardStep -= 1;
      render();
      return;
    }
    if (action === 'onboard-next') {
      readOnboardFields();
      onboardStep += 1;
      render();
      return;
    }
    if (action === 'onboard-finish') {
      readOnboardFields();
      if (!model.onboardingReady(draft)) {
        const status = document.getElementById('onboard-status');
        if (status) status.textContent = 'Add your name, why, start date, one trigger, and one trade.';
        return;
      }
      state = model.completeOnboarding(state, draft);
      persist();
      draft = null;
      browseDay = todayDay();
      view = 'today';
      render();
      return;
    }
    if (action === 'day-prev') { browseDay = model.clampDay(browseDay - 1); render(); return; }
    if (action === 'day-next') { browseDay = model.clampDay(browseDay + 1); render(); return; }
    if (action === 'day-today') { browseDay = todayDay(); render(); return; }
    if (action === 'urge-start') {
      primeAudio();
      const trades = model.favoriteTrades(state);
      state.urgeTimer = {
        startedAt: Date.now(),
        deadline: Date.now() + URGE_MS,
        durationMs: URGE_MS,
        chimed: false,
        tradeId: trades[0]?.id || ''
      };
      persist();
      view = 'urge';
      render();
      return;
    }
    if (action === 'urge-cancel') {
      state.urgeTimer = null;
      persist();
      view = 'today';
      render();
      return;
    }
    if (action === 'urge-yes' || action === 'urge-no') {
      const trades = model.favoriteTrades(state);
      const picked = trades.find((row) => row.id === state.urgeTimer?.tradeId) || trades[0];
      state = model.recordUrge(state, {
        madeTrade: action === 'urge-yes',
        tradeId: picked?.id || '',
        tradeName: picked?.name || ''
      });
      if (action === 'urge-yes') {
        const day = todayDay();
        state = model.setDayField(state, day, 'tradeMade', true);
      }
      persist();
      view = 'today';
      render();
      return;
    }
    if (action === 'stumble-next') {
      const person = document.getElementById('stumble-person');
      const move = document.getElementById('stumble-move');
      const trigger = document.getElementById('stumble-trigger');
      if (person) state.stumblePerson = person.value;
      if (move) state.stumbleMove = move.value;
      if (trigger) stumbleDraft.trigger = trigger.value;
      if (stumbleStep === 2) stumbleDraft.toldSomeone = true;
      persist();
      stumbleStep += 1;
      render();
      return;
    }
    if (action === 'stumble-back') {
      stumbleStep = Math.max(0, stumbleStep - 1);
      render();
      return;
    }
    if (action === 'stumble-finish') {
      stumbleDraft.tradeMade = true;
      state = model.recordStumble(state, stumbleDraft);
      const day = todayDay();
      state = model.setDayField(state, day, 'tradeMade', true);
      persist();
      view = 'today';
      render();
      return;
    }
    if (action === 'pin-on') { pinMode = 'set'; pinBuffer = ''; render(); return; }
    if (action === 'pin-off') { pinMode = 'off'; pinBuffer = ''; render(); return; }
    if (action === 'pin-cancel') { pinMode = ''; pinBuffer = ''; pinDraft = ''; render(); return; }
    if (action === 'reset') {
      if (!window.confirm('Reset all data on this phone?')) return;
      state = model.reset(storage);
      unlocked = true;
      draft = null;
      onboardStep = 0;
      view = 'today';
      render();
    }
  }

  function onInput(event) {
    const reflection = event.target.closest('#reflection');
    if (reflection) {
      state = model.setDayField(state, Number(reflection.getAttribute('data-day')), 'reflection', reflection.value);
      persist();
      return;
    }
    const note = event.target.closest('[data-note]');
    if (note) {
      state = model.setDayField(state, Number(note.getAttribute('data-note')), 'reflection', note.value);
      persist();
      return;
    }
    const reward = event.target.closest('[data-reward]');
    if (reward) {
      state = model.setCheckpointReward(state, Number(reward.getAttribute('data-reward')), reward.value);
      persist();
      return;
    }
    const sunday = event.target.closest('[data-sunday]');
    if (sunday) {
      state.sunday[sundayWeek][sunday.getAttribute('data-sunday')] = sunday.value;
      persist();
      return;
    }
    const d14 = event.target.closest('[data-d14]');
    if (d14) {
      state.day14Reflection[Number(d14.getAttribute('data-d14'))] = d14.value;
      persist();
    }
  }

  function start() {
    registerWorker();
    browseDay = state.onboarded ? todayDay() : 1;
    if (state.urgeTimer) view = model.remainingMs(state.urgeTimer) <= 0 ? 'urge-done' : 'urge';
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('visibilitychange', () => {
      syncWakeLock(Boolean(state.urgeTimer) && view !== 'urge-done');
    });
    window.addEventListener('pageshow', () => {
      clockNow = Date.now();
      render();
    });
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.Elite14App = { VERSION, getState: () => state, render };
})();
