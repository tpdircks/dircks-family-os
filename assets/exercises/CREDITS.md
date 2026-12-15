# Exercise photos

The start and end photos in this folder come from [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db). That collection is released under the [Unlicense](https://unlicense.org/), which is public domain.

Each seeded exercise uses the closest matching photo pair (`0.jpg` and `1.jpg` in the source). The files here are resized WebP copies, about 640 pixels wide, so the site can keep them without hotlinking. `sources.json` records which source exercise each slug uses.

The muscle-group drawings in `fallback/` are original icons for this app. Custom exercises, and any exercise without a photo, use those drawings instead of a broken image.

Custom exercise photos are not uploaded. Adding a private photo would need Supabase Storage and another migration, so that stays out of this change.
