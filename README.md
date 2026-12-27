# Troy Dircks OS

Private static dashboard. Finances stay the default view. Calendar, Books, Physical Progress, and Workouts are additional tabs. Each tab reads `family_api` only after an approved sign-in. This repository is public: do not commit weights, measurements, meal contents, workout logs, calendar entries, outreach rows, or other personal records. Those values load at runtime.

## Tabs

Tabs are one list in `app.js`:

```js
const TABS = [
  { id: 'finances', label: 'Finances', load: loadFinances, clear: clearFinances },
  { id: 'calendar', label: 'Calendar', load: loadCalendarTab, clear: clearCalendarTab },
  { id: 'book', label: 'Books', load: loadBookTab, clear: clearBookTab },
  { id: 'physical', label: 'Physical Progress', load: loadPhysicalTab, clear: clearPhysicalTab },
  { id: 'workouts', label: 'Workouts', load: loadWorkoutTab, clear: clearWorkoutTab }
];
```

Each entry owns exactly one panel:

```html
<section id="panel-calendar" data-tab-panel="calendar" role="tabpanel" hidden></section>
```

The tab bar is built from `TABS`. Switching uses the `id` only (`data-tab` on the button, `data-tab-panel` on the section). Arrow keys, Home, and End move the selection. The selected tab id is stored in `localStorage` under `family-os-tab`. Do not store dashboard data there.

`load` runs the first time that tab is opened. `clear` runs on sign-out and must remove every personal value from the panel and from memory. A thrown `load` is caught for that tab, so one section cannot take down another. Finances still load first on sign-in.

### Add a tab

1. Add one object to `TABS` in `app.js` (`id`, `label`, optional `load`, optional `clear`).
2. Add one `<section data-tab-panel="that-id">` in `index.html` and `404.html`.
3. Put the render body in its own file and lazy-load it from `load`, the same way `loadPhysicalTab` loads `health-model.js` and `physical.js`. Render only inside that panel.
4. Catch section errors inside the panel. Do not write to `#data-error` or the finance nodes.
5. Implement `clear` so sign-out wipes the new panel. Bump `ASSET_VERSION` in `app.js` when a lazy script changes.

Plan language for Physical Progress uses `family-os-plan-lang` (`pt` or `en`, default `en`). Portuguese plan strings are shown as stored. English display converts metric units to US units. Weights, lengths, and volumes stay metric in the database. Protein grams, calories, and skinfold millimeters stay as stored.

## Health data contract

`supabase/011_health.sql` is the schema already applied to the private database. Do not run it again from the app. It has no personal rows.

Authenticated reads use the existing supabase-js client and `client.schema('family_api')`:

| View | Access | Notes |
| --- | --- | --- |
| `health_weighins` | select, insert, delete | Insert `measured_on`, `weight_kg`, and optional `time_of_day` (`morning`, `evening`, `other`). Delete by `id`. No update grant. |
| `health_assessments` | select | `method` is `skinfold`, `bioimpedance`, or `smart_scale`. `is_reference` marks the reference reading. `summary`, `measurements`, and `results` are jsonb. Result rows may omit recommendation and status. |
| `health_plans` | select | `data` jsonb holds the plan: author, objective, target, frequency, macros, hydration, supplements, `next_assessment`, tips, and meals. Meal options include `items` (`food_pt`, `food_en`, `amount`, optional `group_pt`) and `notes_pt` / `notes_en`, which may be empty. A cut plan (`kind` of `cut_plan`) may also include `starts_on`, `ends_on`, `targets`, `day_types`, `calendar`, `checkins`, `adjust_rules_en` / `adjust_rules_pt`, `christmas_*`, `sample_day_*`, `daily_habits_*`, `grocery`, and `swaps_us`. Missing keys stay empty so an older plan still renders. |

Physical Progress compares nutritionist visits in the browser. A visit is `skinfold` or `bioimpedance`. The table has one column per date and uses the `is_reference` row when that date has more than one. A date with only a non-reference visit still gets a column, so a later check is not required to be the reference. Smart scale rows stay off that table. The trend charts can include them with the home scale control. New dates show up on the next load. No extra table is required.

Portuguese plan text is rendered verbatim.

## Workouts

`supabase/016_workouts.sql` is already applied on the private database. Do not run it again from the site. It creates the workout tables, owner-only RLS, and `family_api` views, and it seeded the first 6 day program. It does not insert body weight, calories, or logged workouts.

`supabase/017_eos_murray_plan.sql` is not applied by this site. Apply it in the Supabase SQL editor after review. It is safe to run again. It points the seeded plan at the machines at EOS Fitness Murray (Smith squat, 45-degree leg press, Booty Builder, assisted pull-up and dip tower, Hammer Strength row and shoulder press, 45-degree back extensions). It does not delete logged sessions or sets. Free barbell squats, front squats, and goblet squats stay hidden from the picker and are not in the plan. The plate-loaded Cybex hack squat at EOS Murray can appear in search and swap when that exercise row is not archived.

`supabase/018_workout_pause.sql` is not applied by this site. Apply it in the Supabase SQL editor after review. It is safe to run again. It adds `paused_at` and `paused_seconds` on `workout_sessions` so a paused workout keeps its clock across a reload. It does not delete logged sessions or sets. Until that file is applied, pause still works on this phone and other workout saves continue.

`supabase/019_workout_swap_photos.sql` is not applied by this site. Apply it in the Supabase SQL editor after review. It is safe to run again. It adds `photo_path`, `cue_en`, `cue_pt`, and `setup_note` on exercises, and it creates a private Storage bucket named `workout-photos`. Only the signed-in family owner can read or write those files. The site loads them with signed URLs. It does not delete logged sessions or sets, and it does not put photos in this repository.

`supabase/020_workout_phone_tools.sql` is not applied by this site. Apply it in the Supabase SQL editor after review. It is safe to run again. It adds `bar_kg` on exercises for the plate calculator, and `superset_key` on plan items and session exercises. It does not delete logged sessions or sets. Until it is applied, plates still use the default bar or sled weight on this phone, and a superset stays on this phone only.

`supabase/021_workout_tracking_types.sql` is not applied by this site. Apply it in the Supabase SQL editor after review. It is safe to run again. It adds `tracking_type` on exercises and `duration_seconds`, `speed_kph`, `incline_pct`, and `level` on sets. Incline walk logs time, speed, and incline. The stair climber logs time and level. Planks log hold seconds. Bodyweight moves keep reps with optional added weight. Assisted dips and pull-ups label the weight as assistance. Speed is stored as kilometers per hour. English shows mph. Portuguese shows km/h. Existing completed sessions stay in place. Until that file is applied, the logger still picks the matching fields from the exercise slug.

The gym logger is its own app at `/workouts/` (`https://tpdircks.github.io/dircks-family-os/workouts/`). It has its own manifest, icon, and service worker, so it can sit on the iPhone home screen next to Life OS without sharing that app's scope. It signs in with the same Life OS account and writes the same `family_api` workout tables. There is no second database and no sync job. The Life OS Workouts tab is a short summary of finished workouts (latest saved session, streak, this week's count and volume, recent records). A session is saved only when End workout is pressed. The tab links into the Workouts app.

The Workouts home screen uses a Day 1 through Day N cycle for the active plan. It opens on the rolling queue's next workout, so a rest day or a missed calendar date never skips a session. Any day can be previewed and started in any order. During an active session the logger shows one exercise at a time. The top bar opens the exercise list, live Time, Volume, and Reps stay on screen, and Previous or Next moves through the session. Supersets stay grouped in that list.

The current working set shows a smart next-set target from the last completed session and from sets already finished today. Weighted lifts bump by one gym step after a set hits the top of the rep range, and they hold or drop one step after a set falls below the bottom of the range. Assisted moves invert that direction, so less assistance is the harder target. Bodyweight sets add one rep, holds add 5 seconds, and cardio matches the last duration, speed, incline, or level. With no history, the target is the planned rep range and no weight is invented. Use target fills empty or untouched inputs and leaves values the user already typed. English shows lb and mph. Portuguese shows kg and km/h. Stored values stay metric.

Rest time defaults to 1:30. The Rest button on the Workouts header, and the rest clock on an active session, open presets, 15 second steps, and a seconds field from 15 to 600. The choice stays on this phone in `localStorage` (`family-os-rest-seconds` and `family-os-rest-mode`). My default uses that time for every lifting set. Exercise default keeps the plan rest for that lift. Cardio does not start the lifting rest timer. Opening the app, scrolling, and logging sets keep the iPhone audio session ambient so background music can continue. When rest hits zero, or when a workout is finished, one urgent BEEP-BEEP-BEEP alert plays on the ambient audio session so background music keeps going. The phone vibrates where that is supported. Rest end also shows a full screen Rest over, go banner until it is tapped or the next set is touched. The rest bar then says rest is done and offers Next set. Mute never opens an audio session. While a workout or rest timer is running, the logger asks for a screen wake lock and asks again when the tab is visible. Unsupported browsers skip that request. Checking a set plays a short confirmation beep on the ambient audio session so background music keeps playing. If notification permission is already granted, the rest alert names the next exercise and its smart target so it can be read on the lock screen, and the system notification can play its alert sound when the app is in the background. The Rest sheet shows whether those alerts are on, blocked, or ready to enable with one tap.

The Workouts tab uses the same `family-os-plan-lang` key as Physical Progress (`en` by default). English shows pounds and mph. Portuguese shows kilograms, km/h, and the Portuguese exercise names. Stored weight is always kilograms. Stored cardio speed is always km/h. Changing the language on one tab updates the other if it is already open.

Logged sets, custom exercises, routines, and the daily abs check are written by the signed-in browser through `family_api`. Each change is saved in `localStorage` immediately (`family-os-workout-outbox` and `family-os-workout-mirror`) and sent when the phone is online. Sign-out tries to sync for a few seconds, then `clear` deletes both keys. Do not put real logs in this repository. `sw.js` caches the app shell only, not workout rows.

Dates use the America/Denver civil day, the same zone as the calendar. A session that starts late still counts on that Denver day. The week is Monday through Sunday. The streak stays alive across one rest day, which matches a 6 day week. Abs use a strict day streak.

The coach uses double progression. Warmup sets are ignored. When every working set at the heaviest load hits the top of the rep range, the next target adds 5 lb in English, or 2.5 kg in Portuguese (2 kg for dumbbells), and starts again at the bottom of the range. Otherwise it keeps the load and adds one rep. Estimated 1RM uses the Epley formula. A set gets a PR badge when that estimate, or the rep count on a bodyweight exercise, beats every earlier working set.

| View | Access | Notes |
| --- | --- | --- |
| `workout_programs` | select | The active plan, including the optional cardio note. |
| `workout_exercises` | select, insert, update, delete | Library. Custom rows have `is_custom`. Hide one by setting `is_archived`. `photo_path` points at a private Storage object. `setup_note` is seat, pad, or pin. `tracking_type` is `cardio_incline`, `cardio_stairs`, `timed_hold`, `bodyweight_reps`, `assisted_reps`, or `weighted_reps`. |
| `workout_routines` | select, insert, update, delete | `kind` is `plan`, `custom`, or `finisher`. Plan days use `day_index` 0 through 6. |
| `workout_routine_items` | select, insert, update, delete | Sets, rep range, rest, and `count_unit` (`reps`, `seconds`, or `minutes`). |
| `workout_sessions` | select, insert, update, delete | `status` is `active` or `completed`. `performed_on` is the Denver day. `did_cardio` marks the easy walk or stair climber. `paused_at` is set while the clock is stopped. `paused_seconds` is the time already spent paused. |
| `workout_session_exercises` | select, insert, update, delete | One block inside a session. Deleting a session cascades. |
| `workout_sets` | select, insert, update, delete | `weight_kg`, `reps`, optional `rpe`, `is_warmup`, `is_done`. Cardio and holds also use `duration_seconds`, `speed_kph`, `incline_pct`, and `level`. |
| `workout_abs_checks` | select, insert, update, delete | One row per `checked_on`. |

CSV export is built in the browser. The file stays on the phone.

Exercise photos are local files under `assets/exercises/`, mapped by the exercise slug. See `assets/exercises/CREDITS.md`. They come from the public-domain free-exercise-db project and are cached with the app shell for the gym. A custom exercise has no slug, so it shows the muscle-group drawing. Attaching a personal photo would need storage rules, so that is not included.

## Calendar and books

`supabase/012_calendar_book.sql` is the schema already applied to the private database. Do not run it again from the app. It has no personal rows. The browser reads `family_api` with the signed-in supabase-js client and does not insert. Bots write with the service role, or with SQL as the table owner. Never put the service role key in this repo or in the browser.

`supabase/013_book_titles.sql` is not applied by this site. Apply it in the private database after review. It adds `book` on `book_outreach`, sets existing rows to `elite_mindset`, and accepts `signal_over_noise`. Until that column exists, the Books tab still loads. Rows with no book value stay on Elite Mindset. Signal Over Noise outreach stays empty until the column exists.

`supabase/014_book_sales.sql` and `supabase/015_book_editions_pt_es_ads_by_edition.sql` are already applied on the private database. Do not run them again from the site. 014 adds the KDP sales, campaign ads, royalty payment, and baseline tables, plus `family_api.book_sales_summary`. 015 records that the Portuguese and Spanish Elite Mindset listings are paperbacks, sets the journal ASIN, and adds `book_ads_edition_daily` for ad results by edition. Neither file inserts units, royalties, or ad spend. The 014 seed matches the catalog after 015, so a fresh install does not depend on the rename. Until `book_editions` has rows, the Books tab uses the same catalog from `book-model.js`. Rows returned by the table replace that list, including a later Kindle translation.

| Object | Who can write | Notes |
| --- | --- | --- |
| `family_api.calendar_events` | service role | Read-only for the signed-in dashboard. |
| `family_api.book_outreach` | service role | Same. `stage` is one of `found`, `drafted`, `pending_approval`, `sent`, `replied`, `booked`, `skipped`. After `013_book_titles.sql`, `book` is `elite_mindset` or `signal_over_noise`. |
| `family_api.calendar_conflicts(starts_at, ends_at, exclude_id)` | service role and the signed-in owner | Returns overlapping rows whose status is not `cancelled`. |
| `family_api.book_editions`, `book_sales_daily`, `book_ads_daily`, `book_ads_edition_daily`, `book_royalty_payments`, `book_sales_baselines` | service role | Read-only for the signed-in dashboard. `book_ads_edition_daily` is per advertised edition. Do not add it to `book_ads_daily`. |
| `family_api.book_sales_summary` | nobody writes it | Select only. Totals per book. |
| `family_api.content_summary`, `content_account_snapshots`, `content_posts_latest`, `content_goals` | service role | Read-only for the signed-in dashboard. Content traction for YouTube and Instagram. Goals may be empty. |

`ends_at` is exclusive. A block that ends at 10:00 does not overlap a block that starts at 10:00. Cancelled rows are ignored by the conflict check and hidden in the dashboard. Overlaps are still allowed so a bot can record them. The calendar tab marks every non-cancelled overlap.

### Time zones

`starts_at` and `ends_at` are absolute instants. `tz` is the IANA name the event was scheduled in, such as `America/Belem` or `America/Denver`. The Calendar tab ignores that column and the device time zone when it draws a clock. Every timed event is formatted with `timeZone: 'America/Denver'` and a small MT label, so MST and MDT follow the zone automatically. The month grid, upcoming day groups, and the highlighted today use Denver midnights as well.

All-day events stay on the civil dates stored in `tz`. They use local midnights: `all_day = true`, `starts_at` at the first day's midnight, `ends_at` at the midnight after the last day. A one-day event on December 1 in Belem ends at December 2 00:00 in Belem, not at 23:59, and the calendar still shows December 1 rather than the previous Denver evening.

The dashboard does not insert events. `eventFromDenverFields` is how a naive date or time entry is read: the wall time is America/Denver, and the resulting row sets `tz` to `America/Denver`. Do not pass that helper a value that already has a `Z` or a numeric offset.

The countdown helper still uses `troyZone`: `America/Belem` until 2026-12-14 00:00 in Belem (`2026-12-14T03:00:00Z`), then `America/Denver`. Signal Over Noise no longer shows that countdown. It launched on 2026-12-11. Booked appearance times use the same Mountain Time formatting as the calendar. KDP month-to-date and last-7-day windows use the America/Los_Angeles calendar date.

Build an instant in a zone with `timestamp at time zone`:

```sql
select '2026-12-01 09:00:00'::timestamp at time zone 'America/Belem';
```

### Add an event

Check first, then insert. This sample is fake and is not seeded by the migration.

```sql
select *
from family_api.calendar_conflicts(
  '2026-12-01 09:00:00'::timestamp at time zone 'America/Belem',
  '2026-12-01 10:00:00'::timestamp at time zone 'America/Belem',
  null
);

insert into family_private.calendar_events
  (title, starts_at, ends_at, tz, all_day, category, source, status)
values (
  'Example planning block',
  '2026-12-01 09:00:00'::timestamp at time zone 'America/Belem',
  '2026-12-01 10:00:00'::timestamp at time zone 'America/Belem',
  'America/Belem',
  false,
  'planning',
  'example-bot',
  'tentative'
);
```

From a bot using the service role:

```js
const start = '2026-12-01T12:00:00.000Z';
const end = '2026-12-01T13:00:00.000Z';
const { data: conflicts, error: conflictError } = await supabase
  .schema('family_api')
  .rpc('calendar_conflicts', { starts_at: start, ends_at: end, exclude_id: null });

const { error } = await supabase.schema('family_api').from('calendar_events').insert({
  title: 'Example planning block',
  starts_at: start,
  ends_at: end,
  tz: 'America/Belem',
  all_day: false,
  category: 'planning',
  source: 'example-bot',
  status: 'tentative'
});
```

`category` is stored lowercase. `podcast` and `interview` are what the Elite Mindset view lists as booked appearances. `source` is the bot or person that added the row. `status` is `tentative`, `confirmed`, or `cancelled`. `link` must start with `https://`.

Pass the row id as `exclude_id` when you are moving an existing event and do not want it to conflict with itself.

Read events the same way the dashboard does:

```js
const { data, error } = await supabase
  .schema('family_api')
  .from('calendar_events')
  .select('id,title,starts_at,ends_at,tz,all_day,category,source,location,link,notes,status,created_at,updated_at')
  .order('starts_at', { ascending: true });
```

### Books

The Books tab switches between two published titles. Both show KDP sales and ads, editions, and outreach. Elite Mindset also keeps podcast guest notes and booked podcasts and interviews. Signal Over Noise launched on 2026-12-11. `launchOn` in `book-model.js` is that release date. `mode: 'published'` hides the countdown.

| Id | What the tab shows |
| --- | --- |
| `elite_mindset` | Published book. KDP sales, ads, editions, guest notes, podcast and interview events, outreach. |
| `signal_over_noise` | Published on 2026-12-11. KDP sales, ads, editions, and outreach. |
| Content | Sibling view inside Books. YouTube and Instagram traction from `family_api` content views. |

Signal Over Noise is about telling signal from noise in life. Signal raises the level you live at, and noise holds you below it.

The Books tab also has a Content view. It reads `family_api.content_summary`, `content_account_snapshots`, `content_posts_latest`, and `content_goals`. It shows the day one baseline, the latest totals, growth, a snapshot trend, optional goals, and post performance. Guest podcast appearances stay marked so they are not mixed with owned posts. Empty goals and a single baseline snapshot both render a clear empty or day one state. The browser does not write these views. Do not commit real handles, follower counts, or post URLs.

Open daily KDP numbers goes to `https://kdpreports.amazon.com` on both books. Recent KDP figures are preliminary, especially paperback orders, which can take a few days to settle.

Milestones stay in `book-model.js` on the Signal Over Noise entry, not in the database. Manuscript final is 2026-12-05 and launch is 2026-12-11. They are hidden while the book is published. Append `{ id, label, on: 'YYYY-MM-DD' }` and set `mode` to `prelaunch` to show a countdown again. The countdown uses Troy's current time zone, the same zone the calendar uses.

### KDP sales

`family_api.book_sales_summary` is one row per book: lifetime units, month to date, last 7 days, KENP pages, royalties, ad spend, ad sales, orders, net (royalties minus ad spend), ACOS when ad sales are above zero, royalty payments, rating, and the latest `captured_at`. The Books tab calculates the same figures in `book-model.js` from the daily views so the chart and the tiles share one pass.

Lifetime units add `book_sales_baselines.baseline_units` to the counted daily units. Month to date and the last 7 days do not. Do not create daily rows to represent that baseline. The migration does not set one.

`sale_date` is the marketplace order date. Upsert `(sale_date, edition_id, marketplace, kind)`. `kind` is `placed`, `processed`, or `preorder`. When a placed paperback order is processed, upsert `processed` for that same key and delete the placed row. A placed row is ignored when a processed row already exists for that key. Preorder rows stay in the total, so a fulfilled preorder has to move off `preorder` or it is counted twice. `is_preliminary` stays true while KDP may still revise the day.

Daily campaign rows upsert on `(book, ad_date, campaign_name)` in `book_ads_daily`. Per-edition ad rows upsert on `(book, ad_date, campaign_name, edition_id)` in `book_ads_edition_daily`. The editions table uses only the per-edition rows. The ads card and the book-level ad spend use only the campaign rows. Do not add the two tables together. Royalty payments upsert on `(book, paid_on, marketplace, reference)`. `reference` is required.

This sample is fake and is not seeded by the migration:

```sql
insert into family_private.book_sales_daily
  (sale_date, edition_id, marketplace, kind, units, kenp_pages, royalty_usd, is_preliminary, source)
values
  ('2026-01-01', 'em-kindle', 'Amazon.com', 'processed', 0, 0, 0, true, 'example-bot')
on conflict (sale_date, edition_id, marketplace, kind) do update
set units = excluded.units,
    kenp_pages = excluded.kenp_pages,
    royalty_usd = excluded.royalty_usd,
    is_preliminary = excluded.is_preliminary,
    source = excluded.source;
```

`captured_at` is set by the database on insert and update. The browser reads `family_api` and does not write these tables.

Editions in the migration and in `book-model.js`:

| Edition | Book | ASIN | List price | Notes |
| --- | --- | --- | --- | --- |
| Kindle | Elite Mindset | `B0GYWWKXCB` | $6.99 | KDP Select. Released 2026-04-29. `em-kindle`. |
| Paperback | Elite Mindset | `B0H2RWRQGP` | $14.99 | `em-paperback`. |
| Paperback, Portuguese | Elite Mindset | `B0HQFZZ677` | $14.99 | `em-paperback-pt`. Not a Kindle edition. |
| Paperback, Spanish | Elite Mindset | `B0HQR3Q34W` | $14.99 | `em-paperback-es`. Released 2026-11-06. |
| Journal | Elite Mindset | `B0H2YDC8K1` | $14.99 | `em-journal`. |
| Kindle | Signal Over Noise | `B0HTT6VKPW` | $6.99 | Kindle Unlimited. Released 2026-12-11. |
| Paperback | Signal Over Noise | `B0HV8Y528G` | $14.99 | Released 2026-12-11. |

A later Kindle translation is a new `book_editions` row, such as `em-kindle-pt` or `em-kindle-es`. The editions table renders whatever the view returns. Each row shows lifetime units, the last 7 days, KENP for Kindle only, royalties, and that edition's ad spend, ad orders, and ACOS. A dash means there are no rows for that figure.

### Outreach rows

Ids look like `EM-2026-11-15-01` for Elite Mindset. After `013_book_titles.sql`, Signal Over Noise ids look like `SON-2026-12-01-01` and the `book` column must match the prefix. The loader that fills this table is separate. Do not commit real rows. A blank `book` counts as Elite Mindset, which is also the database default.

```sql
insert into family_private.book_outreach
  (id, date_found, place, url, language, stage, raw_status, posted_date, notes)
values (
  'EM-2026-11-15-01',
  '2026-11-15',
  'Example Studio',
  'https://example.com/demo-show',
  'English',
  'found',
  'new lead',
  null,
  'Example only. Not a real pitch.'
);
```

Omitting `book` stores `elite_mindset` once `013_book_titles.sql` has been applied. A Signal Over Noise example, still fake:

```sql
insert into family_private.book_outreach
  (id, book, date_found, place, url, language, stage, raw_status, posted_date, notes)
values (
  'SON-2026-12-01-01',
  'signal_over_noise',
  '2026-12-01',
  'Example Newsletter',
  'https://example.com/demo-list',
  'English',
  'found',
  'new lead',
  null,
  'Example only. Not a real pitch.'
);
```

`stage` is normalized on write (`Pending Approval` becomes `pending_approval`). `raw_status` keeps the original words. `updated_at` is set by the database on insert and update. `book` is normalized the same way (`Signal Over Noise` becomes `signal_over_noise`).

## Checks

```bash
node --check app.js
node --check health-model.js
node --check physical.js
node --check calendar-model.js
node --check calendar.js
node --check book-model.js
node --check book.js
node --check content-model.js
node --check content.js
node --check workout-model.js
node --check workout.js
node --test tests/health-model.test.mjs tests/calendar-model.test.mjs tests/book-model.test.mjs tests/content-model.test.mjs tests/workout-model.test.mjs tests/workout-train-dom.test.mjs tests/workout-focus-dom.test.mjs tests/workout-nav-dom.test.mjs tests/workout-tracking-dom.test.mjs tests/workout-rest-dom.test.mjs tests/workout-stale-dom.test.mjs
```

The unit tests use invented demo numbers only.
