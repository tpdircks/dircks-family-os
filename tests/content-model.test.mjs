import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const content = createRequire(import.meta.url)('../content-model.js');

const summaries = [
  {
    platform: 'youtube',
    handle: '@example.channel',
    baseline_date: '2026-01-01',
    baseline_followers: 100,
    baseline_posts_count: 4,
    baseline_lifetime_views: 1000,
    latest_date: '2026-01-15',
    latest_followers: 140,
    latest_posts_count: 7,
    latest_lifetime_views: 1800,
    views_28d: 500,
    watch_hours_28d: 12.5,
    followers_growth: 40,
    lifetime_views_growth: 800,
    posts_growth: 3,
    captured_at: '2026-01-15T18:00:00Z'
  },
  {
    platform: 'instagram',
    handle: '@example.ig',
    baseline_date: '2026-01-01',
    baseline_followers: 200,
    baseline_posts_count: 8,
    baseline_lifetime_views: 3000,
    latest_date: '2026-01-15',
    latest_followers: 260,
    latest_posts_count: 11,
    latest_lifetime_views: 4200,
    views_28d: 900,
    reach_30d: 1500,
    interactions_30d: 220,
    followers_growth: 60,
    lifetime_views_growth: 1200,
    posts_growth: 3,
    captured_at: '2026-01-15T18:05:00Z'
  }
];

const snapshots = [
  { snapshot_date: '2026-01-01', platform: 'youtube', followers: 100, lifetime_views: 1000, is_baseline: true },
  { snapshot_date: '2026-01-08', platform: 'youtube', followers: 120, lifetime_views: 1400, is_baseline: false },
  { snapshot_date: '2026-01-15', platform: 'youtube', followers: 140, lifetime_views: 1800, is_baseline: false },
  { snapshot_date: '2026-01-01', platform: 'instagram', followers: 200, lifetime_views: 3000, is_baseline: true },
  { snapshot_date: '2026-01-15', platform: 'instagram', followers: 260, lifetime_views: 4200, is_baseline: false }
];

const posts = [
  {
    post_key: 'yt-1',
    platform: 'youtube',
    url: 'https://example.com/demo-short',
    content_type: 'short',
    book: 'elite_mindset',
    title: 'Demo short one',
    published_at: '2026-01-10',
    is_owned: true,
    views: 800,
    likes: 40,
    comments: 5,
    views_delta: 50,
    avg_pct_viewed: 62.5
  },
  {
    post_key: 'ig-1',
    platform: 'instagram',
    url: 'https://example.com/demo-reel',
    content_type: 'reel',
    book: 'signal_over_noise',
    title: 'Demo reel one',
    audio_name: 'Demo audio',
    style_tag: 'talking head',
    published_at: '2026-01-12',
    is_owned: true,
    views: 1200,
    likes: 90,
    comments: 8,
    shares: 4,
    saves: 11
  },
  {
    post_key: 'yt-guest',
    platform: 'youtube',
    url: 'https://example.com/demo-guest',
    content_type: 'video',
    book: 'brand',
    title: 'Demo guest feature',
    published_at: '2026-01-04',
    is_owned: false,
    views: 300,
    likes: 12,
    comments: 2
  },
  {
    post_key: 'ig-brand',
    platform: 'instagram',
    url: 'https://example.com/demo-brand',
    content_type: 'post',
    book: 'incompletely_incredible',
    title: 'Demo brand post',
    published_at: '2026-01-14',
    is_owned: true,
    views: 150,
    likes: 20,
    comments: 1
  }
];

const goals = [
  {
    goal_id: 'g1',
    platform: 'youtube',
    metric: 'followers',
    label: 'YouTube subscribers',
    baseline_value: 100,
    target_value: 200,
    baseline_date: '2026-01-01',
    target_date: '2026-06-01'
  },
  {
    goal_id: 'g2',
    platform: 'all',
    metric: 'lifetime_views',
    label: 'Lifetime views',
    baseline_value: 4000,
    target_value: 10000
  }
];

test('platform and book filters keep invented demo rows in scope', () => {
  assert.deepEqual(content.summariesFor(summaries, 'youtube').map((row) => row.platform), ['youtube']);
  assert.equal(content.summariesFor(summaries, 'all').length, 2);
  assert.deepEqual(content.postsFor(posts, 'instagram', 'all').map((row) => row.key), ['ig-1', 'ig-brand']);
  assert.deepEqual(content.postsFor(posts, 'all', 'elite_mindset').map((row) => row.key), ['yt-1']);
  assert.equal(content.postsFor(posts, 'youtube', 'brand')[0].owned, false);
});

test('sort posts by views, published, and likes', () => {
  const rows = content.postsFor(posts, 'all', 'all');
  assert.deepEqual(content.sortPosts(rows, 'views').map((row) => row.key), ['ig-1', 'yt-1', 'yt-guest', 'ig-brand']);
  assert.deepEqual(content.sortPosts(rows, 'published').map((row) => row.key), ['ig-brand', 'ig-1', 'yt-1', 'yt-guest']);
  assert.deepEqual(content.sortPosts(rows, 'likes').map((row) => row.key), ['ig-1', 'yt-1', 'ig-brand', 'yt-guest']);
});

test('one snapshot is a day one baseline, later snapshots make a trend', () => {
  const baseline = content.trendFor(snapshots.slice(0, 1), 'youtube');
  assert.equal(baseline.baselineOnly, true);
  assert.equal(baseline.series[0].points.length, 1);
  const growth = content.trendFor(snapshots, 'all');
  assert.equal(growth.baselineOnly, false);
  assert.deepEqual(growth.series.map((item) => item.platform), ['youtube', 'instagram']);
  assert.equal(growth.series.find((item) => item.platform === 'youtube').points.length, 3);
});

test('goals use current summary values and stay empty when none are saved', () => {
  const youtube = content.goalProgress(goals[0], summaries);
  assert.equal(youtube.current, 140);
  assert.equal(youtube.pctLabel, '40%');
  const allViews = content.goalProgress(goals[1], summaries);
  assert.equal(allViews.current, 6000);
  assert.equal(content.goalsFor([], 'all').length, 0);
  const dash = content.dashboard({
    summaries, summaryState: 'ok',
    snapshots, snapshotState: 'ok',
    posts, postState: 'ok',
    goals: [], goalState: 'ok'
  }, { platform: 'all', book: 'all', sort: 'views' });
  assert.equal(dash.goals.length, 0);
});

test('guest posts, unsafe urls, and missing growth stay usable', () => {
  const guest = content.postView(posts[2]);
  assert.equal(guest.owned, false);
  assert.equal(content.safeHttpUrl('javascript:alert(1)'), '');
  assert.equal(content.safeHttpUrl('https://example.com/demo-short'), 'https://example.com/demo-short');
  const grown = content.summaryView({
    platform: 'youtube',
    baseline_followers: 10,
    latest_followers: 16
  });
  assert.equal(grown.followersGrowth, 6);
  assert.equal(content.formatDelta(6), '+6');
  assert.equal(content.formatDelta(-2), '-2');
  assert.equal(content.formatDateOnly('2026-01-01'), 'Jan 1, 2026');
});

test('dashboard empty and error states stay distinct', () => {
  const empty = content.dashboard({
    summaries: [], summaryState: 'ok',
    snapshots: [], snapshotState: 'ok',
    posts: [], postState: 'ok',
    goals: [], goalState: 'ok'
  }, {});
  assert.equal(empty.empty, true);
  const failed = content.dashboard({
    summaries: [], summaryState: 'error',
    snapshots: [], snapshotState: 'missing',
    posts: [], postState: 'error',
    goals: [], goalState: 'missing'
  }, { platform: 'instagram' });
  assert.equal(failed.empty, false);
  assert.equal(failed.summaryState, 'error');
  assert.equal(failed.snapshotState, 'missing');
});
