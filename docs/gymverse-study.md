# Gymverse workout flow

Study for the Troy Dircks OS workout logger. Sources are public pages and reviews, read on 16 December 2026. Gymverse is published by Fitness22. The iOS app id is `1048454034`. The Android package is `com.fitness22.workout`. The marketing site is [gymverse.app](https://gymverse.app/).

Sources:

- [gymverse.app](https://gymverse.app/) and [gymverse.app/llm-info](https://gymverse.app/llm-info)
- [App Store listing](https://apps.apple.com/us/app/gymverse-gym-workout-planner/id1048454034), including reviews from jaymst (15 Apr 2026), R3BLOX (23 Feb 2025), and Danil3007ua (8 Mar 2024)
- [Google Play listing](https://play.google.com/store/apps/details?id=com.fitness22.workout)
- Fitness22 help article [Navigating Gymverse](https://fitness22apps.uservoice.com/knowledgebase/articles/2024084-navigating-gymverse)
- ScreensDesign walkthrough of the iOS app, 81 screens, chapters timed from the onboarding video ([showcase](https://screensdesign.com/showcase/gymverse-gym-workout-planner), [app page](https://screensdesign.com/apps/gymverse-gym-workout-planner/))
- Reddit: [rest is 1:30 unless you edit it](https://www.reddit.com/r/GymverseByFitness22/comments/1hzwxfv/is_the_rest_timer_always_the_same/), [shorter rest](https://www.reddit.com/r/GymverseByFitness22/comments/1jh6mk1/shorter_break/), [duration vs reps](https://www.reddit.com/r/Gymverseapp/comments/1h0n038/time_instead_of_reps/)
- YouTube overview: [Gymverse app, how to use](https://www.youtube.com/watch?v=eqP6MgbZigs) (Apr 2025). The ScreensDesign recording is the screen-by-screen source used below.

This note describes the product. It does not include anyone's workouts, weights, or account data.

## What the app is

Gymverse builds a multi-week strength plan from a goal, equipment, schedule, and experience, then walks through each session. It logs weight and reps, suggests the next load, and keeps history, personal records, and a finish summary. A free trial unlocks the paid plan. Subscriptions are monthly, yearly, or lifetime.

The app has five areas:

1. **Workout.** Today's plan, custom workouts, and the player you use in the gym.
2. **Exercises.** Library grouped by muscle, search, and a star that marks Recommend more, Do not recommend, or Decide for me.
3. **Library.** Premade programs by goal and by days per week.
4. **Progress.** History you can edit or delete, plus body measurements and progress photos.
5. **Settings.** Profile, experience, units, sounds, reminders, language, membership, help.

## Building a plan

Onboarding asks gender, age, height, weight, experience, goal, where you train, which equipment you have, and how often you train. Goals shown in the library are Get in Shape, Get Lean, Overall Fitness, Build Muscle, Lose Weight, and Build Strength. Get Lean adds cardio and supersets. Locations are a commercial gym, a small gym, a home gym, or bodyweight. Experience has four levels, or the app can choose. Workout length options run from 10 to 20 minutes up to 90 minutes. Plans support 1 to 7 training days.

The reveal is "Your Plan": an ordered week of workouts before the paywall. After that, My Plan shows the current week. A calendar opens other days and weeks. You can switch between the premade plan and Custom workouts.

Editing a workout (pencil, top right):

- Add or remove exercises.
- Add a superset or a cardio block.
- Reorder with the drag handle.
- Swap an exercise for another that hits the same muscle.
- Change sets, reps, and the rest for that exercise.
- The edit sits on a 5-week plan, so later weeks keep the structure.

You can also build a routine from scratch. Custom exercises are created from a muscle group: weight and reps, reps only, or duration (holds such as a plank). Some stock movements are duration-based. A normal crunch is not, unless you make a custom duration exercise.

Reviewers describe a "smart weight and reps" rule: after you hit a target (one review says the third set at a given weight), the next session raises the load. The rule is adjustable. The site also describes RIR (reps in reserve), deload weeks, and week-to-week load changes. Missing a day re-sequences the week instead of restarting the block.

## Starting a workout

The Workout tab opens on the session for today: exercise order, sets, reps, and a starting weight. Instructional video and setup cues sit on the exercise. You are not locked to the prescription. During the session you can change sets and reps (about 3:00 in the ScreensDesign recording), swap an exercise (about 3:08), and change the rest timer (about 3:20).

A workout timer runs for the whole session. A reviewer describes a lock-screen widget that still shows the exercise name, the set number, and the rest time left while the phone is locked. That widget is a native iOS feature. Apple Watch can log weight, sets, and reps without the phone.

## The exercise list

Inside the player the session is an ordered list. Each row is one exercise (or a superset pair, or a cardio block). The row shows the movement, how many sets are prescribed, and enough of the target to know what you are about to do. Tapping a row opens that exercise. You do not log every exercise on one long form.

Supersets are pairs you do back to back. They are added in the editor, and Get Lean plans include them. Cardio can be its own block in the same workout.

## Logging one exercise

Opening an exercise is the logging screen:

- The name, the target muscle, and a short video or form cue.
- The sets for that exercise, one row at a time.
- Weight and reps (or a duration for holds).
- A **Did It** control that checks the set off. The ScreensDesign notes call this the main in-workout action. Completing a set is a tap, not a separate save button.
- The next set stays on the same screen. You add a set if you did more than the plan, and you can remove one.
- Previous performance is part of the product story: the plan shows a starting weight, history keeps what you lifted, and the next session's suggestion comes from those logs. Public pages do not publish a pixel-level "previous column" spec. The behavior users describe is: you see what you did, and the following workout is prefilled from it.

Set types, from the public record:

- Warm-up, mobility, and stretching exist as their own blocks around the lifting, not as a tag on every working set.
- There is no help article that names drop sets or failure sets as set-type chips. Effort is described with RIR (stop 1 to 3 reps from failure) rather than a "failure" flag on the row.
- Custom exercises choose weight and reps, reps only, or duration.

This logger still offers Warmup, Drop, and Failure on the set row, because that is how Troy asked to log a set. Those three tags are documented here as a gap: Gymverse's public UI uses Did It, RIR, and a separate warm-up section. Strong and Hevy are the apps that put warmup, drop, and failure on the set itself.

Notes exist at the workout level in the editor. Gymverse does not document a pinned per-exercise note (seat height and so on) in the help article. This logger keeps a note on the session and a note on the exercise.

## Rest timer

Default rest on a new plan is often 1:30 for every exercise, including abs, for every week of that plan. A Fitness22 reply on Reddit says you change it by tapping the pencil on the timer, and the new value then applies to that exercise in that plan. Another reply says you can skip rest you do not want to take. Reviewers ask for a single default in Settings. One review says the timer cannot be switched between seconds and minutes on a custom exercise, or that the control is hard to find. Settings has a Sounds toggle. The lock-screen widget keeps the countdown visible.

What the public sources do **not** spell out: plus or minus 15 second buttons, a vibration API, or a promise that the countdown is driven by a wall clock. The native widget is what keeps the timer honest while the phone is locked.

What this logger does, because that is the gym behavior Troy asked for:

- Each exercise has its own rest. Changing it is remembered on that exercise and reused the next time the exercise appears.
- Checking a set starts the countdown.
- The bar stays fixed while the list scrolls.
- Minus 15 seconds, plus 15 seconds, and Skip.
- At zero it beeps and calls `navigator.vibrate`.
- Remaining time is `deadline - now`, not a count of timer ticks, so a locked screen does not drift. A website cannot draw the iOS lock-screen widget. If the browser freezes the page, the beep plays when the page is visible again and the deadline has passed.

## Finish, history, records

Finishing a workout produces a summary: how long it took, how much was lifted, and which lifts were personal records. The marketing site also mentions badges, a share card, and leaderboards. Progress photos and body measurements live in Progress, next to the workout history. History rows can be edited or deleted.

Per exercise, progress is the record of loads and reps over time, plus the estimated strength gain the plan highlights. The site shows "visual progress" and a full personal-record list. It does not publish the chart type. This logger draws a simple line for estimated 1RM and a line for volume.

## Exercise library and units

The library is described as 500 or more exercises: strength, cardio, mobility, stretching, and warm-up, with multi-angle video. Filter by muscle, equipment, or search. A body map is an alternate browser (about 4:14 in the walkthrough): tap a muscle, see those exercises. The star sets Recommend more, Do not recommend, or Decide for me, which changes what the plan generator picks.

Units are a Settings choice (pounds or kilograms). This logger keeps that choice on the same English or Portuguese switch as the rest of the dashboard: English shows pounds, Portuguese shows kilograms, and the database stores kilograms.

## What this logger copies, and what it leaves

Matched in the Workouts tab:

- Plan days plus custom routines.
- Start a workout, then a tappable exercise list.
- Open one exercise and log weight and reps, one set at a time, with a check to complete it.
- Previous session values on each set, and the next set prefilled from the last one.
- Add or remove sets and exercises.
- Supersets.
- Session notes and exercise notes.
- Rest countdown from a per-exercise time that is remembered, started by the check, with plus or minus 15 seconds, skip, beep, and vibration.
- Sticky elapsed-time bar.
- Finish summary with duration, volume, and personal records.
- History, per-exercise records, and a simple progress chart.
- Library by muscle group, custom exercises, and pound or kilogram display.
- Immediate save, with a phone copy if the gym has no signal.

Not matched, on purpose:

- A generated 5-week plan, deload weeks, RIR targets, and automatic "smart weight" beyond the double-progression coach already in this app.
- Exercise video, the body-map browser, Recommend more or Do not recommend, and the 500-exercise catalog.
- Apple Watch, the iOS lock-screen rest widget, share cards, badges, and leaderboards.
- Body measurements and progress photos (those stay on Physical Progress).
- Gymverse's pencil rest editor. This logger uses plus or minus 15 seconds, which Gymverse's help pages do not describe.
- Warmup, drop, and failure as set tags. Gymverse treats warm-up as its own block and does not document drop or failure tags. The tags are here because the logging screen needs them.

## Side-by-side checklist

A second pass on 16 December 2026 used the help article again, plus Reddit threads on swapping mid-workout, reordering, and building a workout while you train ([swap](https://www.reddit.com/r/GymverseByFitness22/comments/1pmj7nm/why_cant_you_swap_workouts_during_the_workout/), [order](https://www.reddit.com/r/GymverseByFitness22/comments/1mbdo3j/how_to_change_order_of_workout_exercises/), [add as you go](https://www.reddit.com/r/GymverseByFitness22/comments/1lg3fyr/is_there_a_way_to_create_a_workout_while_doing_it/)). In Gymverse you tap Exercises, then Customize, then drag to reorder or tap the swap arrows. You can also create an exercise with a name, equipment, and notes when the machine you want is not in the list.

| Gymverse behavior | This logger |
| --- | --- |
| Ordered exercise list, tap one to log it | Matched. Add exercise sits at the top of the list. |
| Weight and reps on the set, Did It / check | Matched. The two fields are the same width, with minus and plus under each. |
| Previous performance on the set | Matched. Each set shows the previous session's value. |
| Add or remove a set | Matched. Add set, Remove set, and swipe the row left. |
| Warm-up as its own block | Partial. A Warmup tag on the set, plus Drop and Failure. |
| Rest edited for that exercise and remembered | Matched. Plus or minus 15 on the exercise, and the same controls on the countdown. |
| Rest stays visible and finishes with sound | Matched, plus vibration. No iOS lock-screen widget. |
| Elapsed workout time | Matched on the sticky bar. |
| Finish summary with volume, time, and records | Matched. |
| Add an exercise during the workout | Matched. Search, muscle filter, equipment filter, recent and frequent first. |
| Pick more than one exercise | Matched. Select rows, then Add selected. |
| Create a custom exercise in that picker | Matched. Name, muscle, equipment, notes, https photo, https video, default rest. Saved to the account. |
| Replace an exercise without leaving the workout | Matched. Replace exercise opens the same picker. |
| Reorder exercises | Partial. Up and down buttons. Gymverse uses a drag handle. |
| History of one exercise while it is open | Matched. The This exercise tab lists past sets and the 1RM chart. |
| Movement demo | Partial. Two-frame loops where the licensed set has two stills, one still otherwise, and a wger video link when one exists. Not Gymverse's own multi-angle clips. |
| Library of hundreds of exercises | Matched from public-domain names and instructions, with wger demos where the license is known. |
| Muscle-group browser and search | Matched as chips, not a body map. |
| Supersets and notes | Matched. |
| Haptics | Partial. A short vibration on check, swipe-delete, and when rest ends. Gymverse's watch haptics are not here. |
| Apple Watch, lock-screen widget, share card, badges, generated multi-week plan, deload, RIR | Not matched. |
