# Exercise photos

The main gym photo (`eos.webp`) is an original image made for this project. It is not from a third-party library. That includes the 45-degree back extension and the Hammer Strength chest-supported row. The hip thrust photo is a barbell hip thrust on a flat bench. The lying leg curl photo is a plate-loaded machine.

The start and end photos (`0.webp` and `1.webp`) already in the named exercise folders were copied earlier from [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db). The exercise text in that project is public domain under the [Unlicense](https://unlicense.org/). The maintainer says the photos were inherited from an older scrape and should not be treated as public domain. This change does not copy any more of those photos.

New movement stills live under `catalog/`. They are thumbnails from [wger.de](https://wger.de), licensed CC-BY-SA 4.0, CC-BY-SA 3.0, CC-BY 4.0, or CC0. `catalog-credits.json` names the file, the license, and the author. Videos stay on wger and are only linked. The catalog text for the other exercises is the Unlicense JSON from free-exercise-db, without its images.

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
