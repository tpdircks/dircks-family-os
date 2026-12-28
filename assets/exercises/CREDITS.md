# Exercise photos

The main gym photo (`eos.webp`) is an original image made for this project. It is not from a third-party library. That includes the 45-degree back extension and the Hammer Strength chest-supported row. The hip thrust photo is a barbell hip thrust on a flat bench. The lying leg curl photo is a plate-loaded machine. The Matrix abdominal crunch, Matrix rotary torso, and Matrix treadmill photos are gym machine shots made for this project. The dumbbell reverse lunge, Hammer Strength iso-lateral high row, leg extension, machine chest press, dumbbell lateral raise, barbell hip thrust, EZ-bar skull crusher, and leg press calf raise heroes are gym shots made for this project. The Cybex hack squat, Hammer Strength kneeling leg curl, hip abductor machine, Matrix seated back extension, Matrix Glute Trainer, and Matrix seated lateral raise heroes are gym shots made for this project. The FreeMotion Genesis DS wide lat pulldown and inner high row heroes are gym shots made for this project.

The start and end photos (`0.webp` and `1.webp`) come from [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db). That collection is released under the [Unlicense](https://unlicense.org/), which is public domain. The logger shows those two frames only after Form steps is turned on.

Each seeded exercise uses the closest matching photo pair (`0.jpg` and `1.jpg` in the source). The files here are resized WebP copies, about 640 pixels wide, so the site can keep them without hotlinking. `sources.json` records which source exercise each slug uses.

EOS Fitness Murray additions, and the closest source photo when the machine itself is not in that set:

| Exercise | Source photo | Note |
| --- | --- | --- |
| Smith machine squat | Smith Machine Squat | Same movement. |
| 45-degree leg press | Leg Press | Same family of machine. |
| Booty Builder hip thrust | Barbell Hip Thrust | Closest hip thrust for the start and end frames. The main gym photo is a barbell hip thrust on a flat bench. |
| Hammer Strength chest-supported row | Lying T-Bar Row | Closest chest-supported pull. |
| Hammer Strength shoulder press | Leverage Shoulder Press | Closest seated machine press. |
| Assisted pull-up | Band Assisted Pull-Up | Closest assisted pull-up. The gym tower uses a counterweight. |
| Assisted dip | Dip Machine | Closest supported dip. |

The muscle-group drawings in `fallback/` are original icons for this app. Custom exercises, and any exercise without a photo, use those drawings instead of a broken image.

Custom exercise photos are not uploaded. Adding a private photo would need Supabase Storage and another migration, so that stays out of this change.
