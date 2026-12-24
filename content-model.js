/* Pure helpers for the Books Content view.
 * No network, no DOM, no personal data. Tests use invented demo numbers only. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FamilyOSContentModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const PLATFORMS = [
    { id: 'all', label: 'All' },
    { id: 'youtube', label: 'YouTube' },
    { id: 'instagram', label: 'Instagram' }
  ];
  const BOOKS = [
    { id: 'all', label: 'All' },
    { id: 'elite_mindset', label: 'Elite Mindset' },
    { id: 'signal_over_noise', label: 'Signal Over Noise' },
    { id: 'incompletely_incredible', label: 'Incompletely Incredible' },
    { id: 'brand', label: 'Brand' }
  ];
  const SORTS = [
    { id: 'views', label: 'Views' },
    { id: 'published', label: 'Published' },
    { id: 'likes', label: 'Likes' }
  ];
  const PLATFORM_IDS = new Set(['youtube', 'instagram']);
  const BOOK_IDS = new Set(BOOKS.map((entry) => entry.id).filter((id) => id !== 'all'));
  const SORT_IDS = new Set(SORTS.map((entry) => entry.id));
  const METRIC_FIELDS = {
    followers: 'latest_followers',
    subscribers: 'latest_followers',
    lifetime_views: 'latest_lifetime_views',
    views: 'latest_lifetime_views',
    posts: 'latest_posts_count',
    posts_count: 'latest_posts_count',
    views_28d: 'views_28d',
    reach_30d: 'reach_30d',
    interactions_30d: 'interactions_30d',
    watch_hours_28d: 'watch_hours_28d'
  };

  function text(value) {
    return String(value == null ? '' : value).trim();
  }

  function asNumber(value) {
    if (value == null || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function asCount(value) {
    const number = asNumber(value);
    return number == null ? null : Math.round(number);
  }

  function normalizePlatform(value) {
    const key = text(value).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (key === 'all' || key === '') return key === 'all' ? 'all' : '';
    if (key === 'yt' || key === 'you_tube') return 'youtube';
    if (key === 'ig' || key === 'insta') return 'instagram';
    return PLATFORM_IDS.has(key) ? key : '';
  }

  function normalizeBook(value) {
    const key = text(value).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (!key || key === 'all') return key === 'all' ? 'all' : '';
    if (key === 'em' || key === 'elite') return 'elite_mindset';
    if (key === 'son') return 'signal_over_noise';
    if (key === 'ii' || key === 'incompletely') return 'incompletely_incredible';
    return BOOK_IDS.has(key) ? key : '';
  }

  function normalizeSort(value) {
    const key = text(value).toLowerCase();
    return SORT_IDS.has(key) ? key : 'views';
  }

  function platformLabel(value) {
    const key = normalizePlatform(value);
    if (key === 'youtube') return 'YouTube';
    if (key === 'instagram') return 'Instagram';
    if (key === 'all') return 'All';
    return text(value) || 'Platform';
  }

  function bookLabel(value) {
    const key = normalizeBook(value);
    const match = BOOKS.find((entry) => entry.id === key);
    if (match) return match.label;
    return text(value) ? text(value).replace(/_/g, ' ') : '';
  }

  function contentTypeLabel(value) {
    const key = text(value).toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (key === 'short' || key === 'shorts' || key === 'youtube_short') return 'Short';
    if (key === 'reel' || key === 'reels') return 'Reel';
    if (key === 'video' || key === 'long' || key === 'longform') return 'Video';
    if (key === 'post' || key === 'feed') return 'Post';
    if (key === 'carousel') return 'Carousel';
    if (key === 'story') return 'Story';
    if (!key) return 'Post';
    return key.replace(/_/g, ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  }

  function followerNoun(platform) {
    return normalizePlatform(platform) === 'youtube' ? 'Subscribers' : 'Followers';
  }

  function formatCount(value) {
    const number = asNumber(value);
    if (number == null) return 'n/a';
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(number));
  }

  function formatHours(value) {
    const number = asNumber(value);
    if (number == null) return 'n/a';
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 0 }).format(number);
  }

  function formatPct(value) {
    const number = asNumber(value);
    if (number == null) return '';
    const pct = number > 0 && number <= 1 ? number * 100 : number;
    return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(pct)}%`;
  }

  function formatDelta(value) {
    const number = asNumber(value);
    if (number == null) return '';
    const rounded = Math.round(number);
    if (rounded > 0) return `+${formatCount(rounded)}`;
    return formatCount(rounded);
  }

  function formatDateOnly(value) {
    const day = text(value).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '';
    const [year, month, date] = day.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
    }).format(new Date(Date.UTC(year, month - 1, date, 12)));
  }

  function shortDayLabel(value) {
    const day = text(value).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '';
    const [year, month, date] = day.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', timeZone: 'UTC'
    }).format(new Date(Date.UTC(year, month - 1, date, 12)));
  }

  function formatCapturedAt(value, timeZone) {
    const instant = new Date(value);
    if (Number.isNaN(instant.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
        timeZone: timeZone || 'UTC'
      }).format(instant);
    } catch (error) {
      return '';
    }
  }

  function safeHttpUrl(value) {
    const url = text(value);
    if (!/^https?:\/\/\S+$/i.test(url)) return '';
    return url;
  }

  function isMissingRelation(error) {
    if (!error) return false;
    const code = String(error.code || '');
    const message = String(error.message || error.details || error.hint || '');
    const status = Number(error.status);
    if (code === '42703' || code === 'PGRST204') return false;
    if (/could not find the ['"]?[a-z0-9_]+['"]? column|column ['"]?[a-z0-9_]+['"]? (of .+ )?does not exist/i.test(message)) {
      return false;
    }
    return code === 'PGRST205' || code === '42P01' || code === 'PGRST116'
      || status === 404
      || /does not exist|schema cache|could not find the (table|relation)|not found/i.test(message);
  }

  function dayUtc(value) {
    const day = text(value).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
    const [year, month, date] = day.split('-').map(Number);
    if (month < 1 || month > 12 || date < 1 || date > 31) return null;
    return Date.UTC(year, month - 1, date);
  }

  function laterStamp(current, next) {
    const nextTime = Date.parse(next);
    if (!Number.isFinite(nextTime)) return current || '';
    const currentTime = Date.parse(current);
    if (!Number.isFinite(currentTime) || nextTime >= currentTime) return String(next);
    return current;
  }

  function growthOf(latest, baseline, stored) {
    const storedNumber = asNumber(stored);
    if (storedNumber != null) return storedNumber;
    const now = asNumber(latest);
    const start = asNumber(baseline);
    if (now == null || start == null) return null;
    return now - start;
  }

  function summaryView(row) {
    const source = row || {};
    const platform = normalizePlatform(source.platform);
    return {
      platform,
      handle: text(source.handle),
      baselineDate: text(source.baseline_date).slice(0, 10),
      baselineFollowers: asCount(source.baseline_followers),
      baselinePosts: asCount(source.baseline_posts_count),
      baselineViews: asCount(source.baseline_lifetime_views),
      latestDate: text(source.latest_date).slice(0, 10),
      latestFollowers: asCount(source.latest_followers),
      latestFollowing: asCount(source.latest_following),
      latestPosts: asCount(source.latest_posts_count),
      latestViews: asCount(source.latest_lifetime_views),
      views28d: asCount(source.views_28d),
      reach30d: asCount(source.reach_30d),
      interactions30d: asCount(source.interactions_30d),
      watchHours28d: asNumber(source.watch_hours_28d),
      followersDelta28d: asCount(source.followers_delta_28d),
      followersGrowth: growthOf(source.latest_followers, source.baseline_followers, source.followers_growth),
      viewsGrowth: growthOf(source.latest_lifetime_views, source.baseline_lifetime_views, source.lifetime_views_growth),
      postsGrowth: growthOf(source.latest_posts_count, source.baseline_posts_count, source.posts_growth),
      ownedPosts: asCount(source.owned_posts),
      capturedAt: text(source.captured_at)
    };
  }

  function snapshotView(row) {
    const source = row || {};
    return {
      date: text(source.snapshot_date).slice(0, 10),
      platform: normalizePlatform(source.platform),
      handle: text(source.handle),
      followers: asCount(source.followers),
      following: asCount(source.following),
      posts: asCount(source.posts_count),
      views: asCount(source.lifetime_views),
      views28d: asCount(source.views_28d),
      reach30d: asCount(source.reach_30d),
      isBaseline: source.is_baseline === true || String(source.is_baseline).toLowerCase() === 'true',
      capturedAt: text(source.captured_at)
    };
  }

  function postView(row) {
    const source = row || {};
    const owned = source.is_owned !== false && String(source.is_owned).toLowerCase() !== 'false';
    return {
      key: text(source.post_key) || text(source.external_id),
      platform: normalizePlatform(source.platform),
      url: safeHttpUrl(source.url),
      contentType: text(source.content_type),
      typeLabel: contentTypeLabel(source.content_type),
      book: normalizeBook(source.book),
      bookLabel: bookLabel(source.book),
      title: text(source.title) || 'Untitled',
      styleTag: text(source.style_tag),
      audioName: text(source.audio_name),
      publishedAt: text(source.published_at).slice(0, 10),
      durationSec: asCount(source.duration_sec),
      owned,
      views: asCount(source.views),
      likes: asCount(source.likes),
      comments: asCount(source.comments),
      shares: asCount(source.shares),
      saves: asCount(source.saves),
      avgPctViewed: asNumber(source.avg_pct_viewed),
      viewsDelta: asNumber(source.views_delta),
      likesDelta: asNumber(source.likes_delta),
      capturedAt: text(source.captured_at)
    };
  }

  function goalView(row) {
    const source = row || {};
    return {
      id: text(source.goal_id),
      platform: normalizePlatform(source.platform) || (text(source.platform).toLowerCase() === 'all' ? 'all' : ''),
      metric: text(source.metric).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''),
      label: text(source.label) || text(source.metric) || 'Goal',
      baseline: asNumber(source.baseline_value),
      target: asNumber(source.target_value),
      baselineDate: text(source.baseline_date).slice(0, 10),
      targetDate: text(source.target_date).slice(0, 10),
      notes: text(source.notes)
    };
  }

  function rowsForPlatform(rows, platform, mapper) {
    const wanted = normalizePlatform(platform) || 'all';
    return (rows || []).map(mapper).filter((row) => {
      if (!row.platform || row.platform === 'all') return wanted === 'all' || row.platform === 'all';
      return wanted === 'all' || row.platform === wanted;
    });
  }

  function summariesFor(rows, platform) {
    return rowsForPlatform(rows, platform, summaryView)
      .filter((row) => PLATFORM_IDS.has(row.platform))
      .sort((a, b) => a.platform.localeCompare(b.platform) * -1);
  }

  function snapshotsFor(rows, platform) {
    return rowsForPlatform(rows, platform, snapshotView)
      .filter((row) => PLATFORM_IDS.has(row.platform) && dayUtc(row.date))
      .sort((a, b) => a.date.localeCompare(b.date) || a.platform.localeCompare(b.platform));
  }

  function postsFor(rows, platform, bookId) {
    const wantedBook = normalizeBook(bookId) || 'all';
    return (rows || []).map(postView).filter((row) => {
      if (!PLATFORM_IDS.has(row.platform)) return false;
      const platformOk = !platform || platform === 'all' || row.platform === normalizePlatform(platform);
      if (!platformOk) return false;
      if (wantedBook === 'all') return true;
      return row.book === wantedBook;
    });
  }

  function goalsFor(rows, platform) {
    const wanted = normalizePlatform(platform) || 'all';
    return (rows || []).map(goalView).filter((row) => {
      if (!row.id && !row.label) return false;
      if (wanted === 'all') return true;
      return row.platform === 'all' || row.platform === wanted;
    });
  }

  function sortPosts(rows, sortId) {
    const sort = normalizeSort(sortId);
    return [...(rows || [])].sort((a, b) => {
      if (sort === 'published') {
        const published = String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
        if (published) return published;
      } else if (sort === 'likes') {
        const likes = (b.likes || 0) - (a.likes || 0);
        if (likes) return likes;
      } else {
        const views = (b.views || 0) - (a.views || 0);
        if (views) return views;
      }
      return String(a.title || '').localeCompare(String(b.title || ''))
        || String(a.key || '').localeCompare(String(b.key || ''));
    });
  }

  function metricField(metric) {
    return METRIC_FIELDS[text(metric).toLowerCase().replace(/[^a-z0-9]+/g, '_')] || '';
  }

  function currentForGoal(goal, summaries) {
    const field = metricField(goal && goal.metric);
    if (!field) return null;
    const platform = goal && goal.platform;
    const rows = summariesFor(summaries, platform === 'all' || !platform ? 'all' : platform);
    if (!rows.length) return null;
    if (platform === 'all' || !platform) {
      let total = 0;
      let seen = false;
      for (const row of rows) {
        const value = asNumber(row[camelField(field)]);
        if (value == null) continue;
        total += value;
        seen = true;
      }
      return seen ? total : null;
    }
    return asNumber(rows[0][camelField(field)]);
  }

  function camelField(field) {
    return {
      latest_followers: 'latestFollowers',
      latest_lifetime_views: 'latestViews',
      latest_posts_count: 'latestPosts',
      views_28d: 'views28d',
      reach_30d: 'reach30d',
      interactions_30d: 'interactions30d',
      watch_hours_28d: 'watchHours28d'
    }[field] || field;
  }

  function goalProgress(goal, summaries) {
    const view = goal && goal.baseline !== undefined && goal.target !== undefined
      ? goal
      : goalView(goal);
    const current = currentForGoal(view, summaries);
    const baseline = asNumber(view.baseline);
    const target = asNumber(view.target);
    let ratio = null;
    if (current != null && baseline != null && target != null) {
      if (target === baseline) ratio = current >= target ? 1 : 0;
      else ratio = (current - baseline) / (target - baseline);
    } else if (current != null && target != null && target !== 0) {
      ratio = current / target;
    }
    if (ratio != null) ratio = Math.max(0, Math.min(1, ratio));
    return {
      ...view,
      current,
      ratio,
      pctLabel: ratio == null ? '' : `${Math.round(ratio * 100)}%`
    };
  }

  function trendFor(snapshots, platform) {
    const rows = snapshotsFor(snapshots, platform);
    const byPlatform = new Map();
    for (const row of rows) {
      if (!byPlatform.has(row.platform)) byPlatform.set(row.platform, []);
      byPlatform.get(row.platform).push(row);
    }
    const order = { youtube: 0, instagram: 1 };
    const series = [...byPlatform.entries()]
      .sort((a, b) => (order[a[0]] ?? 9) - (order[b[0]] ?? 9))
      .map(([id, points]) => ({
        platform: id,
        label: platformLabel(id),
        points,
        baselineOnly: points.length === 1
      }));
    return {
      series,
      empty: series.length === 0,
      baselineOnly: series.length > 0 && series.every((item) => item.baselineOnly)
    };
  }

  function latestCaptured(source) {
    let captured = '';
    for (const list of [source.summaries, source.snapshots, source.posts, source.goals]) {
      for (const row of list || []) captured = laterStamp(captured, row && (row.captured_at || row.updated_at));
    }
    return captured;
  }

  function dashboard(source, filters) {
    const src = source || {};
    const platform = normalizePlatform(filters && filters.platform) || 'all';
    const bookId = normalizeBook(filters && filters.book) || 'all';
    const sort = normalizeSort(filters && filters.sort);
    const summaryState = src.summaryState || 'missing';
    const snapshotState = src.snapshotState || 'missing';
    const postState = src.postState || 'missing';
    const goalState = src.goalState || 'missing';
    const summaries = summaryState === 'ok' ? summariesFor(src.summaries, platform) : [];
    const snapshots = snapshotState === 'ok' ? snapshotsFor(src.snapshots, platform) : [];
    const posts = postState === 'ok' ? sortPosts(postsFor(src.posts, platform, bookId), sort) : [];
    const goals = goalState === 'ok'
      ? goalsFor(src.goals, platform).map((goal) => goalProgress(goal, src.summaries || []))
      : [];
    return {
      platform,
      book: bookId,
      sort,
      summaryState,
      snapshotState,
      postState,
      goalState,
      summaries,
      snapshots,
      posts,
      goals,
      trend: snapshotState === 'ok' ? trendFor(src.snapshots, platform) : { series: [], empty: true, baselineOnly: false },
      lastCapturedAt: latestCaptured({
        summaries: summaryState === 'ok' ? src.summaries : [],
        snapshots: snapshotState === 'ok' ? src.snapshots : [],
        posts: postState === 'ok' ? src.posts : [],
        goals: goalState === 'ok' ? src.goals : []
      }),
      empty: summaryState === 'ok' && snapshotState === 'ok' && postState === 'ok'
        && !(src.summaries || []).length && !(src.snapshots || []).length && !(src.posts || []).length
    };
  }

  return {
    PLATFORMS,
    BOOKS,
    SORTS,
    normalizePlatform,
    normalizeBook,
    normalizeSort,
    platformLabel,
    bookLabel,
    contentTypeLabel,
    followerNoun,
    formatCount,
    formatHours,
    formatPct,
    formatDelta,
    formatDateOnly,
    shortDayLabel,
    formatCapturedAt,
    safeHttpUrl,
    isMissingRelation,
    summaryView,
    snapshotView,
    postView,
    goalView,
    summariesFor,
    snapshotsFor,
    postsFor,
    goalsFor,
    sortPosts,
    currentForGoal,
    goalProgress,
    trendFor,
    dashboard
  };
});
