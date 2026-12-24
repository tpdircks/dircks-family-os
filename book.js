/* Books tab. Loaded only when that tab is first opened.
 * Both books show KDP sales, ads, and editions, then outreach.
 * Elite Mindset also keeps booked appearances and guest notes.
 * Renders into #panel-book and never touches the finance panel. */
(() => {
  'use strict';

  const book = window.FamilyOSBookModel;
  const calendar = window.FamilyOSCalendarModel;
  const $ = (id) => document.getElementById(id);
  const contentApi = () => window.FamilyOSContent;
  const contentModel = () => window.FamilyOSContentModel;

  const OUTREACH_COLUMNS = 'id,date_found,place,url,language,stage,raw_status,posted_date,notes,updated_at';
  let token = 0;
  let client = null;
  let wired = false;
  let selectedBook = book ? book.DEFAULT_BOOK_ID : 'elite_mindset';
  let selectedView = 'library';
  let contentPlatform = 'all';
  let contentBook = 'all';
  let contentSort = 'views';
  let cache = emptyCache();

  function emptySlice() {
    return { rows: [], state: 'ok' };
  }

  function emptyCache() {
    return {
      events: { rows: [], state: 'ok' },
      outreach: { rows: [], state: 'ok', bookColumn: true },
      editions: emptySlice(),
      sales: emptySlice(),
      ads: emptySlice(),
      editionAds: emptySlice(),
      baselines: emptySlice(),
      payments: emptySlice(),
      contentSummary: emptySlice(),
      contentSnapshots: emptySlice(),
      contentPosts: emptySlice(),
      contentGoals: emptySlice()
    };
  }

  function formatUnits(value) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(value) || 0));
  }

  function formatUsd(value) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);
  }

  function formatAcos(ratio) {
    if (ratio == null || !Number.isFinite(Number(ratio))) return 'n/a';
    return new Intl.NumberFormat('en-US', {
      style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1
    }).format(ratio);
  }

  function formatMaybe(value, formatter) {
    if (value == null) return 'n/a';
    return formatter(value);
  }

  function text(value) {
    return String(value == null ? '' : value);
  }

  function el(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = text(content);
    return node;
  }

  function setStatus(message) {
    const node = $('book-status');
    if (node) node.textContent = message || '';
  }

  function showError(message) {
    const node = $('book-error');
    if (!node) return;
    if (!message) {
      node.classList.add('is-hidden');
      node.textContent = '';
      return;
    }
    node.textContent = message;
    node.classList.remove('is-hidden');
  }

  function empty(host, message) {
    if (!host) return;
    host.replaceChildren(el('p', 'empty-copy', message));
  }

  function labelWords(value) {
    return text(value).replace(/_/g, ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  }

  function setHidden(id, hidden) {
    const node = $(id);
    if (!node) return;
    node.hidden = hidden;
    node.classList.toggle('is-hidden', hidden);
  }

  function paintViewSwitch() {
    const host = $('book-view-switch');
    if (!host) return;
    for (const button of host.querySelectorAll('[data-book-view]')) {
      const on = button.dataset.bookView === selectedView;
      button.classList.toggle('selected', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function paintSwitcher() {
    const host = $('book-switch');
    if (!host || !book) return;
    const existing = [...host.querySelectorAll('[data-book]')];
    const same = existing.length === book.BOOKS.length
      && existing.every((node, index) => node.dataset.book === book.BOOKS[index].id);
    if (!same) {
      host.replaceChildren();
      for (const entry of book.BOOKS) {
        const button = el('button', '', entry.label);
        button.type = 'button';
        button.dataset.book = entry.id;
        host.append(button);
      }
    }
    for (const button of host.querySelectorAll('[data-book]')) {
      const on = button.dataset.book === selectedBook;
      button.classList.toggle('selected', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function paintChrome(view) {
    const title = $('book-title');
    const lead = $('book-lead');
    if (title) title.textContent = view.heading;
    if (lead) lead.textContent = view.lead;
    const notes = $('book-notes-link');
    if (notes && view.showNotes && view.notesUrl) {
      notes.href = view.notesUrl;
      notes.target = '_blank';
      notes.rel = 'noopener noreferrer';
    }
    setHidden('book-notes-link', selectedView !== 'library' || !view.showNotes);
    setHidden('book-prelaunch', selectedView !== 'library' || !view.prelaunch);
    setHidden('book-appearances-card', selectedView !== 'library' || !view.showAppearances);
    setHidden('book-switch', selectedView !== 'library');
    setHidden('book-library', selectedView !== 'library');
    setHidden('book-content', selectedView !== 'content');
    const kdp = $('book-kdp-link');
    if (kdp) {
      kdp.href = book.KDP_REPORTS_URL;
      kdp.target = '_blank';
      kdp.rel = 'noopener noreferrer';
    }
    const heading = $('book-outreach-heading');
    if (heading) heading.textContent = view.outreachHeading;
    paintSwitcher();
    paintViewSwitch();
  }

  function paintAppearances(rows, state) {
    const host = $('book-appearances');
    if (!host) return;
    host.replaceChildren();
    if (state === 'missing') {
      empty(host, 'Booked podcasts and interviews will show here once the calendar is ready.');
      return;
    }
    if (state === 'error') {
      empty(host, 'Booked appearances could not be loaded. The rest of this page is unaffected.');
      return;
    }
    const list = book.bookedAppearances(rows);
    if (!list.length) {
      empty(host, 'No podcasts or interviews are booked yet.');
      return;
    }
    const now = new Date();
    const upcoming = list.filter((event) => new Date(event.ends_at) >= now);
    const earlier = list.filter((event) => new Date(event.ends_at) < now).slice(-10);
    const paintGroup = (title, events) => {
      if (!events.length) return;
      host.append(el('h3', 'cal-day-label', title));
      for (const event of events) {
        const described = calendar.describeEvent(event, now);
        const card = el('article', 'cal-event');
        card.append(el('h3', '', event.title || 'Untitled'));
        const when = el('p', 'cal-when');
        when.append(document.createTextNode(described.primary));
        if (described.timeLabel) when.append(el('span', 'tz-label', described.timeLabel));
        card.append(when);
        if (described.secondary) card.append(el('p', 'cal-when-alt', described.secondary));
        const bits = [labelWords(event.category), labelWords(event.status)];
        if (event.location) bits.push(event.location);
        card.append(el('p', 'small muted', bits.filter(Boolean).join(' · ')));
        if (event.notes) card.append(el('p', 'cal-notes', event.notes));
        host.append(card);
      }
    };
    paintGroup('Coming up', upcoming);
    paintGroup('Earlier', earlier);
  }

  function paintStages(rows) {
    const host = $('book-stages');
    if (!host) return;
    host.replaceChildren();
    for (const tile of book.stageCounts(rows).tiles) {
      const node = el('div', 'stage-tile');
      node.append(el('span', '', tile.label), el('strong', '', String(tile.count)));
      host.append(node);
    }
  }

  function paintTable(rows, state, view, bookColumn) {
    const body = $('book-rows');
    const note = $('book-table-note');
    if (!body) return;
    body.replaceChildren();
    if (state === 'missing') {
      if (note) note.textContent = 'Outreach storage is not ready yet.';
      return;
    }
    if (state === 'error') {
      if (note) note.textContent = 'The outreach list could not be loaded.';
      return;
    }
    if (view.prelaunch && !bookColumn) {
      if (note) note.textContent = 'Presale and marketing outreach will show here after the book column is added.';
      return;
    }
    const recent = book.recentOutreach(book.rowsForBook(rows, view.id), 15);
    if (!recent.length) {
      if (note) {
        note.textContent = view.prelaunch
          ? 'No presale or marketing entries yet. They will appear here after the next load.'
          : 'No outreach entries yet. They will appear here after the next load.';
      }
      return;
    }
    if (note) note.textContent = recent.length === 1 ? '1 most recent entry.' : `${recent.length} most recent entries.`;
    for (const row of recent) {
      const tr = document.createElement('tr');
      const addCell = (label, node) => {
        const td = document.createElement('td');
        td.dataset.label = label;
        if (typeof node === 'string') td.textContent = node;
        else td.append(node);
        tr.append(td);
      };
      addCell('Found', book.formatDateOnly(row.date_found) || 'Date not set');
      const place = document.createElement('span');
      const href = book.safeHttpUrl(row.url);
      if (href) {
        const link = el('a', 'book-place', row.place || 'Open');
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        place.append(link);
      } else {
        place.textContent = row.place || '';
      }
      addCell('Place', place);
      addCell('Language', row.language || '');
      const stage = document.createElement('span');
      stage.append(el('strong', 'stage-name', book.stageLabel(row.stage)));
      if (row.raw_status) stage.append(el('span', 'stage-raw', row.raw_status));
      addCell('Stage', stage);
      addCell('Posted', book.formatDateOnly(row.posted_date));
      const notes = el('span', 'book-note', row.notes || '');
      addCell('Notes', notes);
      body.append(tr);
    }
  }

  function paintCountdown(view, now, zone) {
    const number = $('book-countdown');
    const note = $('book-countdown-note');
    const when = $('book-launch-date');
    const countdown = book.launchCountdown(view.id, now, zone);
    if (!countdown) {
      if (number) {
        number.textContent = '';
        number.removeAttribute('aria-label');
      }
      if (note) note.textContent = 'Launch date is not available.';
      if (when) when.textContent = '';
      return;
    }
    if (when) when.textContent = countdown.launchLabel;
    if (number) {
      number.textContent = countdown.number;
      number.setAttribute('aria-label', countdown.spoken);
    }
    if (note) note.textContent = countdown.note;
  }

  function paintMilestones(view, now, zone) {
    const host = $('book-milestones');
    if (!host) return;
    host.replaceChildren();
    const items = book.milestonePlan(view.id, now, zone);
    if (!items.length) {
      empty(host, 'Milestones will show here when they are added.');
      return;
    }
    for (const item of items) {
      const row = el('article', `milestone is-${item.tone}`);
      const date = el('div', 'milestone-date');
      date.append(el('span', '', item.month), el('strong', '', item.day));
      const copy = el('div', 'milestone-copy');
      copy.append(el('h3', '', item.label), el('p', '', item.dateLabel));
      const pillClass = item.tone === 'today' ? 'pill accent' : 'pill';
      row.append(date, copy, el('span', pillClass, item.status));
      host.append(row);
    }
  }

  function clearPrelaunch() {
    const number = $('book-countdown');
    const note = $('book-countdown-note');
    const when = $('book-launch-date');
    if (number) {
      number.textContent = '';
      number.removeAttribute('aria-label');
    }
    if (note) note.textContent = '';
    if (when) when.textContent = '';
    $('book-milestones')?.replaceChildren();
  }

  function storageNote(state) {
    if (state === 'missing') return 'Storage is not ready';
    if (state === 'error') return 'Could not be loaded';
    return '';
  }

  function kpiTile(label, value, note, extraClass) {
    const node = el('div', extraClass ? `stage-tile book-kpi ${extraClass}` : 'stage-tile book-kpi');
    node.append(el('span', '', label), el('strong', '', value));
    if (note) node.append(el('small', '', note));
    return node;
  }

  function paintKpis(dashboard) {
    const host = $('book-sales-kpis');
    if (!host) return;
    host.replaceChildren();
    const salesKnown = dashboard.salesState === 'ok';
    const lifetimeNote = dashboard.lifetimeUnits == null
      ? storageNote(dashboard.salesState)
      : dashboard.baselineUnits > 0
        ? `Includes ${formatUnits(dashboard.baselineUnits)} from before daily tracking`
        : dashboard.trackedUnits === 0
          ? 'No daily rows yet'
          : 'Tracked daily';
    host.append(kpiTile('Lifetime units', formatMaybe(dashboard.lifetimeUnits, formatUnits), lifetimeNote));
    host.append(kpiTile(
      'Month to date',
      formatMaybe(dashboard.monthUnits, formatUnits),
      salesKnown ? 'This month' : storageNote(dashboard.salesState)
    ));
    host.append(kpiTile(
      'Last 7 days',
      formatMaybe(dashboard.last7Units, formatUnits),
      salesKnown ? 'Through today' : storageNote(dashboard.salesState)
    ));
    host.append(kpiTile(
      'KENP pages',
      formatMaybe(dashboard.kenpPages, formatUnits),
      salesKnown ? 'Pages read' : storageNote(dashboard.salesState)
    ));
    const royaltyNote = dashboard.royaltiesUsd == null
      ? storageNote(dashboard.salesState)
      : dashboard.paymentsUsd > 0
        ? `Paid ${formatUsd(dashboard.paymentsUsd)}`
        : dashboard.royaltiesUsd === 0 ? 'No royalties yet' : 'Estimated';
    host.append(kpiTile('Royalties', formatMaybe(dashboard.royaltiesUsd, formatUsd), royaltyNote));
    const adNote = dashboard.adSpendUsd == null
      ? storageNote(dashboard.adsState)
      : dashboard.ads.empty ? 'No ad rows yet' : 'Amazon Ads';
    host.append(kpiTile('Ad spend', formatMaybe(dashboard.adSpendUsd, formatUsd), adNote));
    const netClass = dashboard.netUsd != null && dashboard.netUsd < 0 ? 'is-negative' : '';
    host.append(kpiTile(
      'Net',
      formatMaybe(dashboard.netUsd, formatUsd),
      dashboard.netUsd == null ? 'Not available yet' : 'Royalties minus ad spend',
      netClass
    ));
    if (dashboard.rating != null) {
      const count = dashboard.ratingCount == null
        ? 'Amazon rating'
        : `${formatUnits(dashboard.ratingCount)} ratings`;
      host.append(kpiTile('Rating', Number(dashboard.rating).toFixed(1), count));
    }
  }

  function paintAsOf(dashboard, zone) {
    const node = $('book-sales-asof');
    if (!node) return;
    if (!dashboard.lastCapturedAt) {
      node.textContent = dashboard.salesState === 'error' || dashboard.adsState === 'error'
        ? 'KDP totals could not be loaded. The rest of this page is unaffected.'
        : 'No KDP import yet. Daily totals will show here after the first load.';
      return;
    }
    const when = book.formatCapturedAt(dashboard.lastCapturedAt, zone);
    node.textContent = when ? `As of ${when}.` : 'As of the latest import.';
  }

  function chartMessage(title, copy) {
    const box = el('div', 'empty-history');
    box.append(el('div', 'empty-icon', 'K'), el('h3', '', title), el('p', '', copy));
    return box;
  }

  function svgEl(name, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs || {})) node.setAttribute(key, String(value));
    return node;
  }

  function buildSalesChart(chart) {
    const width = 640;
    const height = 220;
    const left = 44;
    const right = 52;
    const top = 18;
    const bottom = 28;
    const plotW = width - left - right;
    const plotH = height - top - bottom;
    const days = chart.days;
    const maxUnits = Math.max(1, ...days.map((day) => Math.max(0, day.units)));
    const maxSpend = Math.max(0, ...days.map((day) => day.adSpend));
    const totalUnits = days.reduce((sum, day) => sum + day.units, 0);
    const totalSpend = days.reduce((sum, day) => sum + day.adSpend, 0);
    const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img' });
    svg.setAttribute('aria-label', `Last 30 days by format, ${formatUnits(totalUnits)} units, ad spend ${formatUsd(totalSpend)}.`);
    svg.append(svgEl('line', {
      x1: left, y1: top + plotH, x2: width - right, y2: top + plotH, class: 'book-chart-axis'
    }));
    const slot = plotW / days.length;
    const barW = Math.max(2, slot * 0.62);
    days.forEach((day, index) => {
      const x = left + index * slot + (slot - barW) / 2;
      let stacked = 0;
      for (const key of ['kindle', 'paperback', 'journal', 'other']) {
        const value = Math.max(0, day[key]);
        if (!value) continue;
        const barHeight = (value / maxUnits) * plotH;
        const rect = svgEl('rect', {
          x: x.toFixed(2),
          y: (top + plotH - stacked - barHeight).toFixed(2),
          width: barW.toFixed(2),
          height: Math.max(0, barHeight).toFixed(2),
          rx: '1.5',
          class: `book-bar book-bar-${key}`
        });
        const title = svgEl('title');
        title.textContent = `${book.shortDayLabel(day.date)}: ${formatUnits(day.units)} units`;
        rect.append(title);
        svg.append(rect);
        stacked += barHeight;
      }
    });
    if (maxSpend > 0) {
      const points = days.map((day, index) => {
        const x = left + index * slot + slot / 2;
        const y = top + plotH - (day.adSpend / maxSpend) * plotH;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      }).join(' ');
      svg.append(svgEl('polyline', { points, class: 'book-spend-line' }));
      const spendLabel = svgEl('text', { x: width - 6, y: 12, 'text-anchor': 'end', class: 'book-chart-label' });
      spendLabel.textContent = formatUsd(maxSpend);
      svg.append(spendLabel);
    }
    const unitLabel = svgEl('text', { x: 2, y: 12, class: 'book-chart-label' });
    unitLabel.textContent = formatUnits(maxUnits);
    const first = svgEl('text', { x: left, y: height - 8, class: 'book-chart-label' });
    first.textContent = book.shortDayLabel(days[0].date);
    const last = svgEl('text', { x: width - right, y: height - 8, 'text-anchor': 'end', class: 'book-chart-label' });
    last.textContent = book.shortDayLabel(days[days.length - 1].date);
    svg.append(unitLabel, first, last);
    return svg;
  }

  function paintChart(chart, salesState) {
    const host = $('book-sales-chart');
    const legend = $('book-sales-legend');
    if (!host) return;
    host.replaceChildren();
    if (legend) legend.replaceChildren();
    if (salesState === 'error') {
      host.append(chartMessage('Daily chart unavailable', 'The last 30 days could not be loaded. The rest of this page is unaffected.'));
      return;
    }
    if (salesState === 'missing') {
      host.append(chartMessage('Daily chart waiting', 'Units by format and ad spend will chart here after KDP storage is ready.'));
      return;
    }
    if (!chart || chart.empty || !chart.days.length) {
      host.append(chartMessage(
        'No daily KDP rows yet',
        'Units by format and ad spend for the last 30 days will show here after the first import. Paperback orders can take a few days to settle.'
      ));
      return;
    }
    host.append(buildSalesChart(chart));
    if (!legend) return;
    const labels = { kindle: 'Kindle', paperback: 'Paperback', journal: 'Journal', other: 'Other' };
    for (const key of chart.formats) {
      const item = el('span', 'chart-legend-item');
      item.append(el('span', `book-legend-swatch swatch-${key}`), document.createTextNode(labels[key] || key));
      legend.append(item);
    }
    if (chart.days.some((day) => day.adSpend > 0)) {
      const item = el('span', 'chart-legend-item');
      item.append(el('span', 'book-legend-swatch swatch-spend'), document.createTextNode('Ad spend'));
      legend.append(item);
    }
  }

  function campaignRange(first, last, compact) {
    const start = book.formatDateOnly(first);
    const end = book.formatDateOnly(last);
    if (!start && !end) return '';
    if (!end || start === end) return compact ? start : `Campaigns on ${start}.`;
    return compact ? `${start} to ${end}` : `Campaigns from ${start} to ${end}.`;
  }

  function paintAds(dashboard) {
    const host = $('book-ads');
    if (!host) return;
    host.replaceChildren();
    if (dashboard.adsState === 'missing') {
      empty(host, 'Amazon Ads will show here after ad storage is ready. Spend, orders, ACOS, and campaign dates stay on this card.');
      return;
    }
    if (dashboard.adsState === 'error') {
      empty(host, 'Amazon Ads could not be loaded. The sales totals above are unaffected.');
      return;
    }
    if (!dashboard.ads || dashboard.ads.empty) {
      empty(host, 'No Amazon Ads rows yet. Spend, orders, ACOS, and campaign dates will show here after the first import.');
      return;
    }
    const grid = el('div', 'ads-stats');
    const stat = (label, value) => {
      const node = el('div', 'stage-tile book-kpi');
      node.append(el('span', '', label), el('strong', '', value));
      return node;
    };
    grid.append(
      stat('Spend', formatUsd(dashboard.ads.spendUsd)),
      stat('Orders', formatUnits(dashboard.ads.orders)),
      stat('ACOS', formatAcos(dashboard.ads.acos))
    );
    host.append(grid);
    const range = campaignRange(dashboard.ads.firstDate, dashboard.ads.lastDate);
    if (range) host.append(el('p', 'small muted book-ads-range', range));
    if (!dashboard.ads.campaigns.length) return;
    const wrap = el('div', 'table-wrap');
    const table = document.createElement('table');
    const headRow = document.createElement('tr');
    for (const label of ['Campaign', 'Dates', 'Spend', 'Orders', 'ACOS']) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = label;
      headRow.append(th);
    }
    const thead = document.createElement('thead');
    thead.append(headRow);
    const body = document.createElement('tbody');
    for (const campaign of dashboard.ads.campaigns) {
      const tr = document.createElement('tr');
      const cells = [
        ['Campaign', campaign.name],
        ['Dates', campaignRange(campaign.firstDate, campaign.lastDate, true)],
        ['Spend', formatUsd(campaign.spendUsd)],
        ['Orders', formatUnits(campaign.orders)],
        ['ACOS', formatAcos(campaign.acos)]
      ];
      for (const [label, value] of cells) {
        const td = document.createElement('td');
        td.dataset.label = label;
        td.textContent = value;
        tr.append(td);
      }
      body.append(tr);
    }
    table.append(thead, body);
    wrap.append(table);
    host.append(wrap);
  }

  function formatStatUnits(value) {
    if (value == null) return 'n/a';
    return formatUnits(value);
  }

  function formatStatMoney(value) {
    if (value == null) return 'n/a';
    return formatUsd(value);
  }

  function paintEditions(editions) {
    const body = $('book-edition-rows');
    if (!body) return;
    body.replaceChildren();
    if (!editions || !editions.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 14;
      td.dataset.label = 'Editions';
      td.textContent = 'Editions will show here when they are added.';
      tr.append(td);
      body.append(tr);
      return;
    }
    for (const edition of editions) {
      const tr = document.createElement('tr');
      const add = (label, node) => {
        const td = document.createElement('td');
        td.dataset.label = label;
        if (typeof node === 'string') td.textContent = node;
        else td.append(node);
        tr.append(td);
      };
      const stats = edition.stats || {};
      add('Format', book.formatLabel(edition.format));
      add('Language', book.languageLabel(edition.language));
      add('ASIN', edition.asin || 'Not confirmed yet');
      add('Price', edition.listPrice == null ? 'n/a' : formatUsd(edition.listPrice));
      add('KU', edition.kuEnrolled ? 'Yes' : 'No');
      add('Released', book.formatDateOnly(edition.releaseDate) || 'n/a');
      if (edition.amazonUrl) {
        const link = el('a', 'book-place', 'View');
        link.href = edition.amazonUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        add('Amazon', link);
      } else {
        add('Amazon', 'Not confirmed yet');
      }
      add('Lifetime', formatStatUnits(stats.lifetimeUnits));
      add('Last 7', formatStatUnits(stats.last7Units));
      add('KENP', edition.format === 'kindle' ? formatStatUnits(stats.kenpPages) : 'n/a');
      add('Royalties', formatStatMoney(stats.royaltiesUsd));
      add('Ad spend', formatStatMoney(stats.adSpendUsd));
      add('Orders', formatStatUnits(stats.adOrders));
      add('ACOS', stats.acos == null ? 'n/a' : formatAcos(stats.acos));
      body.append(tr);
    }
  }

  function paintKdp(zone) {
    const dashboard = book.bookDashboard(selectedBook, {
      editions: cache.editions.rows,
      editionState: cache.editions.state,
      sales: cache.sales.rows,
      salesState: cache.sales.state,
      ads: cache.ads.rows,
      adsState: cache.ads.state,
      editionAds: cache.editionAds.rows,
      editionAdsState: cache.editionAds.state,
      baselines: cache.baselines.rows,
      baselineState: cache.baselines.state,
      payments: cache.payments.rows,
      paymentState: cache.payments.state
    }, book.dayKeyInZone(new Date(), book.KDP_ZONE));
    paintAsOf(dashboard, zone);
    paintKpis(dashboard);
    paintChart(dashboard.chart, dashboard.salesState);
    paintAds(dashboard);
    paintEditions(dashboard.editions);
  }

  function clearKdp() {
    const asOf = $('book-sales-asof');
    if (asOf) asOf.textContent = '';
    $('book-sales-kpis')?.replaceChildren();
    $('book-sales-chart')?.replaceChildren();
    $('book-sales-legend')?.replaceChildren();
    $('book-ads')?.replaceChildren();
    $('book-edition-rows')?.replaceChildren();
  }

  function contentSource(bundle) {
    return {
      summaries: bundle.contentSummary.rows,
      summaryState: bundle.contentSummary.state,
      snapshots: bundle.contentSnapshots.rows,
      snapshotState: bundle.contentSnapshots.state,
      posts: bundle.contentPosts.rows,
      postState: bundle.contentPosts.state,
      goals: bundle.contentGoals.rows,
      goalState: bundle.contentGoals.state
    };
  }

  function paintContent(bundle, zone) {
    const title = $('book-title');
    const lead = $('book-lead');
    if (title) title.textContent = 'Content.';
    if (lead) lead.textContent = 'YouTube and Instagram traction from the day one baseline to today, plus where the goals stand.';
    setHidden('book-notes-link', true);
    setHidden('book-prelaunch', true);
    setHidden('book-appearances-card', true);
    setHidden('book-switch', true);
    setHidden('book-library', true);
    setHidden('book-content', false);
    paintViewSwitch();
    const content = contentApi();
    if (content && content.paint) {
      content.paint(contentSource(bundle), {
        platform: contentPlatform,
        book: contentBook,
        sort: contentSort
      }, zone);
    }
  }

  function paint(bundle) {
    const view = book.viewFor(selectedBook);
    const now = new Date();
    const zone = calendar.troyZone(now);
    const today = $('book-today');
    if (today) {
      today.textContent = new Intl.DateTimeFormat('en-US', {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: zone
      }).format(now).toUpperCase();
    }
    if (selectedView === 'content') {
      paintContent(bundle, zone);
      setStatus('');
      return;
    }
    paintChrome(view);
    paintKdp(zone);
    if (view.showAppearances) paintAppearances(bundle.events.rows, bundle.events.state);
    else $('book-appearances')?.replaceChildren();
    if (view.prelaunch) {
      paintCountdown(view, now, zone);
      paintMilestones(view, now, zone);
    } else {
      clearPrelaunch();
    }
    const outreachRows = bundle.outreach.state === 'ok' ? book.rowsForBook(bundle.outreach.rows, view.id) : [];
    paintStages(outreachRows);
    paintTable(bundle.outreach.rows, bundle.outreach.state, view, bundle.outreach.bookColumn);
    if (view.prelaunch && bundle.outreach.state === 'ok' && !bundle.outreach.bookColumn) {
      setStatus('Presale outreach stays empty until the book column exists. Elite Mindset is unchanged.');
    } else {
      setStatus('');
    }
  }

  function wire() {
    if (wired) return;
    wired = true;
    paintSwitcher();
    paintViewSwitch();
    $('book-view-switch')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-book-view]');
      if (!button) return;
      const next = button.dataset.bookView === 'content' ? 'content' : 'library';
      if (next === selectedView) return;
      selectedView = next;
      paint(cache);
    });
    $('book-switch')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-book]');
      if (!button || !book.bookById(button.dataset.book)) return;
      if (button.dataset.book === selectedBook) return;
      selectedBook = button.dataset.book;
      paint(cache);
    });
    $('book-content')?.addEventListener('click', (event) => {
      const model = contentModel();
      const platform = event.target.closest('[data-content-platform]');
      if (platform && model) {
        const next = model.normalizePlatform(platform.dataset.contentPlatform) || 'all';
        if (next !== contentPlatform) {
          contentPlatform = next;
          paint(cache);
        }
        return;
      }
      const bookFilter = event.target.closest('[data-content-book]');
      if (bookFilter && model) {
        const next = model.normalizeBook(bookFilter.dataset.contentBook) || 'all';
        if (next !== contentBook) {
          contentBook = next;
          paint(cache);
        }
        return;
      }
      const sort = event.target.closest('[data-content-sort]');
      if (sort && model) {
        const next = model.normalizeSort(sort.dataset.contentSort);
        if (next !== contentSort) {
          contentSort = next;
          paint(cache);
        }
      }
    });
    $('book-refresh')?.addEventListener('click', () => {
      const button = $('book-refresh');
      button.disabled = true;
      load({ client }).finally(() => { button.disabled = false; });
    });
  }

  async function readRows(api, name, columns) {
    const { data, error } = await api.from(name).select(columns).limit(1000);
    if (error) return { rows: [], state: book.isMissingRelation(error) ? 'missing' : 'error', error };
    return { rows: data || [], state: 'ok', error: null };
  }

  async function readOutreach(api) {
    const withBook = await readRows(api, 'book_outreach', `${OUTREACH_COLUMNS},book`);
    if (withBook.state !== 'error' || !book.isMissingColumn(withBook.error, 'book')) {
      return {
        rows: withBook.rows,
        state: withBook.state,
        error: withBook.error,
        bookColumn: withBook.state === 'ok'
      };
    }
    const plain = await readRows(api, 'book_outreach', OUTREACH_COLUMNS);
    return { rows: plain.rows, state: plain.state, error: plain.error, bookColumn: false };
  }

  async function readAll(api, name, columns, order) {
    const pageSize = 1000;
    const rows = [];
    for (let from = 0; from < 20000; from += pageSize) {
      let query = api.from(name).select(columns);
      for (const column of order) query = query.order(column, { ascending: true });
      const { data, error } = await query.range(from, from + pageSize - 1);
      if (error) return { rows: [], state: book.isMissingRelation(error) ? 'missing' : 'error', error };
      const page = data || [];
      rows.push(...page);
      if (page.length < pageSize) return { rows, state: 'ok', error: null };
    }
    return { rows, state: 'ok', error: null };
  }

  async function load(context) {
    const current = ++token;
    client = context?.client || client;
    if (!book || !calendar) throw new Error('Books helpers did not load.');
    wire();
    setStatus('Loading books.');
    showError('');
    if (!client) {
      setStatus('');
      showError('Books are not connected yet. The rest of your dashboard is unaffected.');
      cache = {
        events: { rows: [], state: 'missing' },
        outreach: { rows: [], state: 'missing', bookColumn: false },
        editions: { rows: [], state: 'missing' },
        sales: { rows: [], state: 'missing' },
        ads: { rows: [], state: 'missing' },
        editionAds: { rows: [], state: 'missing' },
        baselines: { rows: [], state: 'missing' },
        payments: { rows: [], state: 'missing' },
        contentSummary: { rows: [], state: 'missing' },
        contentSnapshots: { rows: [], state: 'missing' },
        contentPosts: { rows: [], state: 'missing' },
        contentGoals: { rows: [], state: 'missing' }
      };
      paint(cache);
      return;
    }
    const api = client.schema('family_api');
    let events;
    let outreachRows;
    let editions;
    let sales;
    let ads;
    let editionAds;
    let baselines;
    let payments;
    let contentSummary;
    let contentSnapshots;
    let contentPosts;
    let contentGoals;
    try {
      [events, outreachRows, editions, sales, ads, editionAds, baselines, payments, contentSummary, contentSnapshots, contentPosts, contentGoals] = await Promise.all([
        readRows(api, 'calendar_events', 'id,title,starts_at,ends_at,tz,all_day,category,source,location,link,notes,status'),
        readOutreach(api),
        readAll(api, 'book_editions', 'edition_id,book,format,language,asin,list_price,release_date,ku_enrolled,amazon_url', ['edition_id']),
        readAll(api, 'book_sales_daily', 'sale_date,edition_id,marketplace,kind,units,kenp_pages,royalty_usd,is_preliminary,captured_at', ['sale_date', 'edition_id', 'marketplace', 'kind']),
        readAll(api, 'book_ads_daily', 'ad_date,book,campaign_name,impressions,clicks,spend_usd,ad_sales_usd,ad_orders,captured_at', ['book', 'ad_date', 'campaign_name']),
        readAll(api, 'book_ads_edition_daily', 'ad_date,book,campaign_name,edition_id,impressions,clicks,spend_usd,ad_sales_usd,ad_orders,captured_at', ['book', 'ad_date', 'campaign_name', 'edition_id']),
        readAll(api, 'book_sales_baselines', 'book,baseline_units,rating,rating_count,updated_at', ['book']),
        readAll(api, 'book_royalty_payments', 'book,paid_on,marketplace,amount,currency,amount_usd,reference,captured_at', ['book', 'paid_on', 'marketplace', 'reference']),
        readAll(api, 'content_summary', 'platform,handle,baseline_date,baseline_followers,baseline_posts_count,baseline_lifetime_views,latest_date,latest_followers,latest_following,latest_posts_count,latest_lifetime_views,views_28d,reach_30d,interactions_30d,watch_hours_28d,followers_delta_28d,followers_growth,lifetime_views_growth,posts_growth,owned_posts,owned_post_views,owned_post_likes,owned_post_comments,owned_post_shares,owned_post_saves,captured_at', ['platform']),
        readAll(api, 'content_account_snapshots', 'snapshot_date,platform,handle,followers,following,posts_count,lifetime_views,views_28d,reach_30d,interactions_30d,watch_hours_28d,followers_delta_28d,is_baseline,notes,captured_at', ['snapshot_date', 'platform']),
        readAll(api, 'content_posts_latest', 'post_key,platform,external_id,url,content_type,book,title,style_tag,audio_name,published_at,duration_sec,is_owned,notes,latest_snapshot_date,views,likes,comments,shares,saves,avg_pct_viewed,avg_view_sec,watch_hours,views_delta,likes_delta,captured_at', ['platform', 'post_key']),
        readAll(api, 'content_goals', 'goal_id,platform,metric,label,baseline_value,target_value,baseline_date,target_date,notes,updated_at', ['platform', 'goal_id'])
      ]);
    } catch (error) {
      if (current !== token) return;
      console.error('Books request failed.', error);
      setStatus('');
      showError('Books could not be loaded. The rest of your dashboard is unaffected.');
      return;
    }
    if (current !== token) return;
    if (events.state === 'error' && outreachRows.state === 'error') {
      showError('Books could not be loaded. The rest of your dashboard is unaffected.');
    } else if (events.state === 'missing' && outreachRows.state === 'missing') {
      showError('Book storage is not ready yet. The rest of your dashboard is unaffected.');
    } else {
      showError('');
    }
    setStatus('');
    cache = {
      events,
      outreach: outreachRows,
      editions,
      sales,
      ads,
      editionAds,
      baselines,
      payments,
      contentSummary,
      contentSnapshots,
      contentPosts,
      contentGoals
    };
    paint(cache);
  }

  function clear() {
    token += 1;
    client = null;
    selectedBook = book ? book.DEFAULT_BOOK_ID : 'elite_mindset';
    selectedView = 'library';
    contentPlatform = 'all';
    contentBook = 'all';
    contentSort = 'views';
    cache = emptyCache();
    showError('');
    setStatus('');
    const today = $('book-today');
    const note = $('book-table-note');
    if (today) today.textContent = '';
    if (note) note.textContent = '';
    $('book-appearances')?.replaceChildren();
    $('book-stages')?.replaceChildren();
    $('book-rows')?.replaceChildren();
    clearPrelaunch();
    clearKdp();
    const content = contentApi();
    if (content && content.clear) content.clear();
    setHidden('book-library', false);
    setHidden('book-content', true);
    setHidden('book-switch', false);
    if (book) paintChrome(book.viewFor(selectedBook));
  }

  window.FamilyOSBook = { load, clear };
})();
