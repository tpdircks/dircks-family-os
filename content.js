/* Content traction view inside the Books tab.
 * Reads family_api content views only. Never writes. Clears on sign-out. */
(() => {
  'use strict';

  const model = window.FamilyOSContentModel;
  const $ = (id) => document.getElementById(id);

  function text(value) {
    return String(value == null ? '' : value);
  }

  function el(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = text(content);
    return node;
  }

  function svgEl(name, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs || {})) node.setAttribute(key, String(value));
    return node;
  }

  function empty(host, message) {
    if (!host) return;
    host.replaceChildren(el('p', 'empty-copy', message));
  }

  function chartMessage(title, copy) {
    const box = el('div', 'empty-history');
    box.append(el('div', 'empty-icon', 'C'), el('h3', '', title), el('p', '', copy));
    return box;
  }

  function setHidden(id, hidden) {
    const node = $(id);
    if (!node) return;
    node.hidden = hidden;
    node.classList.toggle('is-hidden', hidden);
  }

  function paintPills(host, items, selected, attr) {
    if (!host) return;
    const existing = [...host.querySelectorAll(`[${attr}]`)];
    const same = existing.length === items.length
      && existing.every((node, index) => node.getAttribute(attr) === items[index].id);
    if (!same) {
      host.replaceChildren();
      for (const item of items) {
        const button = el('button', '', item.label);
        button.type = 'button';
        button.setAttribute(attr, item.id);
        host.append(button);
      }
    }
    for (const button of host.querySelectorAll(`[${attr}]`)) {
      const on = button.getAttribute(attr) === selected;
      button.classList.toggle('selected', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function metricLine(label, baseline, current, growth, formatter) {
    const row = el('div', 'content-metric');
    row.append(el('span', 'content-metric-label', label));
    const values = el('div', 'content-metric-values');
    values.append(el('span', 'content-from', formatter(baseline)));
    values.append(el('span', 'content-arrow', 'to'));
    values.append(el('strong', '', formatter(current)));
    const delta = model.formatDelta(growth);
    if (delta) {
      const tone = Number(growth) > 0 ? 'is-up' : Number(growth) < 0 ? 'is-down' : '';
      values.append(el('span', `content-delta ${tone}`.trim(), delta));
    }
    row.append(values);
    return row;
  }

  function optionalTile(label, value, formatter) {
    if (value == null) return null;
    const node = el('div', 'stage-tile book-kpi');
    node.append(el('span', '', label), el('strong', '', formatter(value)));
    return node;
  }

  function paintOverview(dashboard) {
    const host = $('content-overview');
    if (!host) return;
    host.replaceChildren();
    if (dashboard.summaryState === 'missing') {
      empty(host, 'Content totals will show here after the account snapshots are ready.');
      return;
    }
    if (dashboard.summaryState === 'error') {
      empty(host, 'Content totals could not be loaded. The rest of this page is unaffected.');
      return;
    }
    if (!dashboard.summaries.length) {
      empty(host, 'No YouTube or Instagram baseline is logged yet.');
      return;
    }
    const grid = el('div', 'content-platform-grid');
    for (const row of dashboard.summaries) {
      const card = el('article', 'content-platform-card');
      const head = el('div', 'content-platform-head');
      head.append(el('p', 'eyebrow', model.platformLabel(row.platform)));
      if (row.handle) head.append(el('p', 'small muted', row.handle));
      card.append(head);
      card.append(metricLine(
        model.followerNoun(row.platform),
        row.baselineFollowers,
        row.latestFollowers,
        row.followersGrowth,
        (value) => value == null ? 'n/a' : model.formatCount(value)
      ));
      card.append(metricLine(
        'Lifetime views',
        row.baselineViews,
        row.latestViews,
        row.viewsGrowth,
        (value) => value == null ? 'n/a' : model.formatCount(value)
      ));
      card.append(metricLine(
        'Posts',
        row.baselinePosts,
        row.latestPosts,
        row.postsGrowth,
        (value) => value == null ? 'n/a' : model.formatCount(value)
      ));
      const extras = el('div', 'stage-grid book-kpis content-extra-kpis');
      const tiles = [
        optionalTile('Views, 28 days', row.views28d, model.formatCount),
        optionalTile('Reach, 30 days', row.reach30d, model.formatCount),
        optionalTile('Interactions, 30 days', row.interactions30d, model.formatCount),
        optionalTile('Watch hours, 28 days', row.watchHours28d, model.formatHours),
        optionalTile('Followers, 28 days', row.followersDelta28d, (value) => model.formatDelta(value) || model.formatCount(value))
      ].filter(Boolean);
      for (const tile of tiles) extras.append(tile);
      if (tiles.length) card.append(extras);
      const started = model.formatDateOnly(row.baselineDate);
      const latest = model.formatDateOnly(row.latestDate);
      const bits = [];
      if (started) bits.push(`Baseline ${started}`);
      if (latest) bits.push(`Latest ${latest}`);
      if (bits.length) card.append(el('p', 'small muted content-card-foot', bits.join('. ') + '.'));
      grid.append(card);
    }
    host.append(grid);
  }

  function seriesColor(platform) {
    return platform === 'instagram' ? 'var(--chart-5)' : 'var(--chart-1)';
  }

  function buildTrendChart(seriesItem, metric) {
    const width = 640;
    const height = 220;
    const left = 48;
    const right = 16;
    const top = 18;
    const bottom = 28;
    const plotW = width - left - right;
    const plotH = height - top - bottom;
    const points = seriesItem.points.filter((point) => point[metric] != null);
    const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img' });
    const metricLabel = metric === 'views' ? 'lifetime views' : model.followerNoun(seriesItem.platform).toLowerCase();
    svg.setAttribute('aria-label', `${seriesItem.label} ${metricLabel} across snapshots.`);
    if (!points.length) return svg;
    let min = Math.min(...points.map((point) => point[metric]));
    let max = Math.max(...points.map((point) => point[metric]));
    if (min === max) {
      min = Math.max(0, min - 1);
      max += 1;
    }
    const pad = Math.max((max - min) * 0.12, 1);
    min = Math.max(0, min - pad);
    max += pad;
    const t0 = points[0].date;
    const t1 = points[points.length - 1].date;
    const start = Date.parse(`${t0}T12:00:00Z`);
    const end = Date.parse(`${t1}T12:00:00Z`);
    const x = (day) => {
      if (start === end) return left + plotW / 2;
      const at = Date.parse(`${day}T12:00:00Z`);
      return left + ((at - start) / (end - start)) * plotW;
    };
    const y = (value) => top + ((max - value) / (max - min || 1)) * plotH;
    svg.append(svgEl('line', {
      x1: left, y1: top + plotH, x2: width - right, y2: top + plotH, class: 'book-chart-axis'
    }));
    const color = seriesColor(seriesItem.platform);
    if (points.length > 1) {
      const coords = points.map((point) => `${x(point.date).toFixed(2)},${y(point[metric]).toFixed(2)}`).join(' ');
      const line = svgEl('polyline', { points: coords, class: 'content-trend-line' });
      line.setAttribute('stroke', color);
      svg.append(line);
    }
    for (const point of points) {
      const circle = svgEl('circle', {
        cx: x(point.date).toFixed(2),
        cy: y(point[metric]).toFixed(2),
        r: '4.5',
        class: 'content-trend-point'
      });
      circle.setAttribute('stroke', color);
      const title = svgEl('title');
      title.textContent = `${model.formatDateOnly(point.date)}: ${model.formatCount(point[metric])}`;
      circle.append(title);
      svg.append(circle);
    }
    const maxLabel = svgEl('text', { x: 2, y: 12, class: 'book-chart-label' });
    maxLabel.textContent = model.formatCount(max);
    const first = svgEl('text', {
      x: t0 === t1 ? left + plotW / 2 : left,
      y: height - 8,
      'text-anchor': t0 === t1 ? 'middle' : 'start',
      class: 'book-chart-label'
    });
    first.textContent = model.shortDayLabel(t0);
    svg.append(maxLabel, first);
    if (t0 !== t1) {
      const last = svgEl('text', { x: width - right, y: height - 8, 'text-anchor': 'end', class: 'book-chart-label' });
      last.textContent = model.shortDayLabel(t1);
      svg.append(last);
    }
    return svg;
  }

  function paintTrend(dashboard) {
    const host = $('content-trend');
    const note = $('content-trend-note');
    if (!host) return;
    host.replaceChildren();
    if (note) note.textContent = '';
    if (dashboard.snapshotState === 'missing') {
      host.append(chartMessage('Trend waiting', 'Follower and view snapshots will chart here after content storage is ready.'));
      return;
    }
    if (dashboard.snapshotState === 'error') {
      host.append(chartMessage('Trend unavailable', 'Snapshots could not be loaded. The rest of this page is unaffected.'));
      return;
    }
    if (!dashboard.trend || dashboard.trend.empty) {
      host.append(chartMessage('No snapshots yet', 'The first account snapshot will land here as the day one baseline.'));
      return;
    }
    if (dashboard.trend.baselineOnly && note) {
      note.textContent = 'Day 1 baseline logged. The trend line starts after the next snapshot.';
    }
    const stack = el('div', 'content-trend-stack');
    for (const series of dashboard.trend.series) {
      const block = el('article', 'content-trend-card');
      block.append(el('h3', '', series.label));
      const charts = el('div', 'content-trend-charts');
      const followers = el('div', 'history-chart content-trend-chart');
      followers.append(el('p', 'small muted', model.followerNoun(series.platform)));
      followers.append(buildTrendChart(series, 'followers'));
      const views = el('div', 'history-chart content-trend-chart');
      views.append(el('p', 'small muted', 'Lifetime views'));
      views.append(buildTrendChart(series, 'views'));
      charts.append(followers, views);
      block.append(charts);
      if (series.baselineOnly) {
        block.append(el('p', 'small muted', 'Day 1 baseline logged.'));
      }
      stack.append(block);
    }
    host.append(stack);
  }

  function paintGoals(dashboard) {
    const host = $('content-goals');
    if (!host) return;
    host.replaceChildren();
    if (dashboard.goalState === 'missing') {
      empty(host, 'Goals will show here after content goal storage is ready.');
      return;
    }
    if (dashboard.goalState === 'error') {
      empty(host, 'Goals could not be loaded. The rest of this page is unaffected.');
      return;
    }
    if (!dashboard.goals.length) {
      empty(host, 'No content goals saved yet. Progress bars will show here once a target is added.');
      return;
    }
    for (const goal of dashboard.goals) {
      const row = el('article', 'content-goal');
      const top = el('div', 'content-goal-top');
      top.append(el('h3', '', goal.label));
      const platform = goal.platform === 'all' ? 'All platforms' : model.platformLabel(goal.platform);
      top.append(el('span', 'pill', platform));
      row.append(top);
      const track = el('div', 'progress-track content-goal-track');
      const fill = el('div', 'content-goal-fill');
      fill.style.width = `${Math.round((goal.ratio || 0) * 100)}%`;
      track.append(fill);
      row.append(track);
      const bits = [];
      bits.push(`Started ${goal.baseline == null ? 'n/a' : model.formatCount(goal.baseline)}`);
      bits.push(`Now ${goal.current == null ? 'n/a' : model.formatCount(goal.current)}`);
      bits.push(`Target ${goal.target == null ? 'n/a' : model.formatCount(goal.target)}`);
      if (goal.pctLabel) bits.push(goal.pctLabel);
      row.append(el('p', 'small muted', bits.join('. ') + '.'));
      if (goal.targetDate) {
        row.append(el('p', 'small muted', `Target date ${model.formatDateOnly(goal.targetDate)}.`));
      }
      host.append(row);
    }
  }

  function paintSort(selected) {
    paintPills($('content-sort'), model.SORTS, selected, 'data-content-sort');
  }

  function paintPosts(dashboard) {
    const body = $('content-post-rows');
    const note = $('content-post-note');
    if (!body) return;
    body.replaceChildren();
    paintSort(dashboard.sort);
    if (dashboard.postState === 'missing') {
      if (note) note.textContent = 'Post storage is not ready yet.';
      return;
    }
    if (dashboard.postState === 'error') {
      if (note) note.textContent = 'Posts could not be loaded.';
      return;
    }
    if (!dashboard.posts.length) {
      if (note) note.textContent = 'No posts match this filter yet.';
      return;
    }
    if (note) {
      note.textContent = dashboard.posts.length === 1
        ? '1 post.'
        : `${dashboard.posts.length} posts.`;
    }
    for (const row of dashboard.posts) {
      const tr = document.createElement('tr');
      if (!row.owned) tr.classList.add('is-guest');
      const addCell = (label, node) => {
        const td = document.createElement('td');
        td.dataset.label = label;
        if (typeof node === 'string') td.textContent = node;
        else td.append(node);
        tr.append(td);
      };
      addCell('Platform', model.platformLabel(row.platform));
      const type = el('span', 'content-type');
      type.append(el('span', '', row.typeLabel));
      if (!row.owned) type.append(el('span', 'pill content-guest-pill', 'Guest feature'));
      addCell('Type', type);
      const title = document.createElement('span');
      if (row.url) {
        const link = el('a', 'book-place', row.title);
        link.href = row.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        title.append(link);
      } else {
        title.textContent = row.title;
      }
      addCell('Title', title);
      addCell('Book', row.bookLabel || '');
      addCell('Audio', row.audioName || '');
      addCell('Style', row.styleTag || '');
      addCell('Published', model.formatDateOnly(row.publishedAt) || '');
      const views = el('span', 'content-stat');
      views.append(document.createTextNode(row.views == null ? 'n/a' : model.formatCount(row.views)));
      const viewsDelta = model.formatDelta(row.viewsDelta);
      if (viewsDelta) views.append(el('span', `content-delta ${Number(row.viewsDelta) > 0 ? 'is-up' : ''}`.trim(), viewsDelta));
      addCell('Views', views);
      addCell('Likes', row.likes == null ? 'n/a' : model.formatCount(row.likes));
      addCell('Comments', row.comments == null ? 'n/a' : model.formatCount(row.comments));
      addCell('Shares', row.shares == null ? '' : model.formatCount(row.shares));
      addCell('Saves', row.saves == null ? '' : model.formatCount(row.saves));
      addCell('Viewed', model.formatPct(row.avgPctViewed));
      body.append(tr);
    }
  }

  function paintAsOf(dashboard, zone) {
    const node = $('content-asof');
    if (!node) return;
    if (!dashboard.lastCapturedAt) {
      node.textContent = dashboard.empty
        ? 'No content snapshots yet. Day one numbers will show here after the first capture.'
        : '';
      return;
    }
    const when = model.formatCapturedAt(dashboard.lastCapturedAt, zone);
    node.textContent = when ? `As of ${when}.` : 'As of the latest capture.';
  }

  function paint(source, filters, zone) {
    if (!model) return;
    const dashboard = model.dashboard(source, filters);
    paintPills($('content-platform-filter'), model.PLATFORMS, dashboard.platform, 'data-content-platform');
    paintPills($('content-book-filter'), model.BOOKS, dashboard.book, 'data-content-book');
    paintAsOf(dashboard, zone);
    paintOverview(dashboard);
    paintTrend(dashboard);
    paintGoals(dashboard);
    paintPosts(dashboard);
    setHidden('book-content', false);
  }

  function clear() {
    $('content-overview')?.replaceChildren();
    $('content-trend')?.replaceChildren();
    $('content-goals')?.replaceChildren();
    $('content-post-rows')?.replaceChildren();
    const asOf = $('content-asof');
    const trendNote = $('content-trend-note');
    const postNote = $('content-post-note');
    if (asOf) asOf.textContent = '';
    if (trendNote) trendNote.textContent = '';
    if (postNote) postNote.textContent = '';
    setHidden('book-content', true);
  }

  window.FamilyOSContent = { paint, clear };
})();
