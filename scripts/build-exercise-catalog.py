#!/usr/bin/env python3
"""Build the public exercise catalog from licensed sources.

Text records come from yuhonas/free-exercise-db (Unlicense). That project's
photos are not imported: the maintainer says their copyright is unknown.

Movement demos come from wger.de (CC-BY-SA 4.0, CC-BY-SA 3.0, CC-BY 4.0, or
CC0). Thumbnails are saved in this repo. Video files stay on wger and are
linked. Barbell back squat stays hidden.
"""
from __future__ import annotations

import json
import re
import ssl
import urllib.request
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / 'assets' / 'exercises' / 'catalog'
CATALOG_PATH = ROOT / 'assets' / 'exercises' / 'catalog.json'
CREDITS_PATH = ROOT / 'assets' / 'exercises' / 'catalog-credits.json'
INDEX_PATH = ROOT / 'assets' / 'exercises' / 'index.json'
SOURCES_PATH = ROOT / 'assets' / 'exercises' / 'sources.json'
SQL_PATH = ROOT / 'supabase' / '019_exercise_library.sql'

FEDB_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'
WGER = 'https://wger.de/api/v2'

MUSCLE = {
    'abdominals': 'core',
    'abductors': 'glutes',
    'adductors': 'quads',
    'biceps': 'biceps',
    'calves': 'calves',
    'chest': 'chest',
    'forearms': 'biceps',
    'glutes': 'glutes',
    'hamstrings': 'hamstrings',
    'lats': 'upper_back',
    'lower back': 'lower_back',
    'middle back': 'upper_back',
    'neck': 'shoulders',
    'quadriceps': 'quads',
    'shoulders': 'shoulders',
    'traps': 'upper_back',
    'triceps': 'triceps',
    'abs': 'core',
    'quads': 'quads',
}
WGER_MUSCLE_ID = {
    2: 'shoulders', 1: 'biceps', 11: 'hamstrings', 13: 'biceps', 7: 'calves',
    8: 'glutes', 12: 'upper_back', 14: 'core', 4: 'chest', 10: 'quads',
    6: 'core', 3: 'chest', 15: 'calves', 9: 'upper_back', 5: 'triceps',
}
WGER_EQUIP_ID = {
    1: 'barbell', 2: 'barbell', 3: 'dumbbell', 4: 'bodyweight', 5: 'other',
    6: 'bodyweight', 7: 'bodyweight', 8: 'other', 9: 'other', 10: 'other',
    11: 'other', 12: 'cable',
}
WGER_CATEGORY = {
    10: 'core', 8: 'biceps', 12: 'upper_back', 14: 'calves', 15: 'cardio',
    11: 'chest', 9: 'quads', 13: 'shoulders',
}
WGER_MUSCLE = {
    'abs': 'core',
    'biceps': 'biceps',
    'hamstrings': 'hamstrings',
    'glutes': 'glutes',
    'quads': 'quads',
    'calves': 'calves',
    'chest': 'chest',
    'shoulders': 'shoulders',
    'triceps': 'triceps',
    'lats': 'upper_back',
    'traps': 'upper_back',
    'forearms': 'biceps',
    'obliques': 'core',
    'soleus': 'calves',
}
EQUIP = {
    'barbell': 'barbell',
    'dumbbell': 'dumbbell',
    'cable': 'cable',
    'machine': 'machine',
    'body only': 'bodyweight',
    'bodyweight': 'bodyweight',
    'none': 'bodyweight',
    'e-z curl bar': 'barbell',
    'ez-bar': 'barbell',
    'kettlebell': 'other',
    'kettlebells': 'other',
    'bands': 'other',
    'band': 'other',
    'medicine ball': 'other',
    'exercise ball': 'other',
    'foam roll': 'other',
    'other': 'other',
    'smith machine': 'machine',
}
LICENSE = {
    1: 'CC-BY-SA 3.0',
    2: 'CC-BY-SA 4.0',
    3: 'CC0 1.0',
    4: 'CC-BY 4.0',
}
HIDDEN_NAMES = {
    'barbell full squat',
    'barbell back squat',
    'barbell squat',
    'full squat',
    'squat',
}


def fetch_json(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'dircks-family-os-catalog'})
    with urllib.request.urlopen(request, timeout=90, context=ssl.create_default_context()) as response:
        return json.loads(response.read().decode('utf-8'))


def pages(url):
    rows = []
    while url:
        data = fetch_json(url)
        rows.extend(data.get('results') or [])
        url = data.get('next')
    return rows


def norm(value):
    return re.sub(r'[^a-z0-9]+', ' ', str(value or '').lower()).strip()


def slugify(value):
    slug = re.sub(r'[^a-z0-9]+', '-', norm(value)).strip('-')
    return slug[:70].strip('-') or 'exercise'


def plain(value):
    text = re.sub(r'<[^>]+>', ' ', str(value or ''))
    text = text.replace('\u2014', ', ').replace('\u2013', ', ').replace('\u00a0', ' ')
    text = re.sub(r'\s+', ' ', text).strip()
    return text[:1600]


def hidden_name(name, equipment):
    key = norm(name)
    if key in {'barbell full squat', 'barbell back squat', 'barbell squat'}:
        return True
    if key == 'squat' and equipment == 'barbell':
        return True
    if key == 'full squat' and equipment == 'barbell':
        return True
    return False


def save_webp(raw, dest):
    image = Image.open(BytesIO(raw)).convert('RGB')
    image.thumbnail((480, 480))
    dest.parent.mkdir(parents=True, exist_ok=True)
    image.save(dest, 'WEBP', quality=68, method=4)


def download(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'dircks-family-os-catalog'})
    with urllib.request.urlopen(request, timeout=60, context=ssl.create_default_context()) as response:
        return response.read()


def sql_quote(value):
    if value is None:
        return 'null'
    return "'" + str(value).replace("'", "''") + "'"


def main():
    print('fetching sources')
    fedb = fetch_json(FEDB_URL)
    translations = pages(f'{WGER}/exercise-translation/?language=2&limit=100')
    images = pages(f'{WGER}/exerciseimage/?limit=100')
    videos = pages(f'{WGER}/video/?limit=100')
    bases = pages(f'{WGER}/exercise/?limit=100')
    print(f'fedb {len(fedb)} translations {len(translations)} images {len(images)} videos {len(videos)} bases {len(bases)}')

    sources = json.loads(SOURCES_PATH.read_text())
    fedb_to_slug = {}
    for slug, fedb_id in sources.items():
        fedb_to_slug.setdefault(fedb_id, slug)

    by_exercise = {}
    for row in translations:
        by_exercise[row['exercise']] = row
    base_by_id = {row['id']: row for row in bases}
    images_by = {}
    for row in images:
        images_by.setdefault(row['exercise'], []).append(row)
    videos_by = {}
    for row in videos:
        videos_by.setdefault(row['exercise'], []).append(row)

    wger_by_name = {}
    for exercise_id, row in by_exercise.items():
        wger_by_name.setdefault(norm(row.get('name')), exercise_id)

    used_slugs = set(sources)
    catalog = []
    downloads = []
    credits = []

    def add_entry(entry, frames):
        slug = entry['slug']
        if slug in {item['slug'] for item in catalog}:
            return
        used_slugs.add(slug)
        if frames:
            entry['demo'] = frames
        catalog.append(entry)

    for row in fedb:
        fedb_id = row.get('id') or ''
        name = (row.get('name') or '').strip()
        if not name:
            continue
        equipment = EQUIP.get(norm(row.get('equipment') or 'other'), 'other')
        muscles = [norm(item) for item in (row.get('primaryMuscles') or [])]
        secondary = [norm(item) for item in (row.get('secondaryMuscles') or [])]
        muscle = MUSCLE.get(muscles[0] if muscles else '', 'core')
        second = MUSCLE.get(secondary[0], None) if secondary else None
        if second == muscle:
            second = None
        slug = fedb_to_slug.get(fedb_id) or slugify(name)
        base = slug
        n = 2
        while slug in used_slugs and slug not in fedb_to_slug.values():
            slug = f'{base}-{n}'
            n += 1
        instructions = plain(' '.join(row.get('instructions') or []))
        wger_id = wger_by_name.get(norm(name))
        video_url = None
        credit = 'Text: free-exercise-db, public domain (Unlicense).'
        license_name = 'Unlicense'
        author = ''
        if wger_id and videos_by.get(wger_id):
            clip = sorted(videos_by[wger_id], key=lambda item: (not item.get('is_main'), item.get('id') or 0))[0]
            video_url = clip.get('video')
            license_name = LICENSE.get(clip.get('license'), 'CC-BY-SA 4.0')
            author = clip.get('license_author') or ''
            credit = f'Video: {license_name}, {author or "wger.de"}, https://wger.de. Text: free-exercise-db (Unlicense).'
        entry = {
            'slug': slug,
            'name_en': name[:80],
            'name_pt': name[:80],
            'muscle_group': muscle,
            'secondary_muscle': second,
            'equipment': equipment,
            'instructions_en': instructions,
            'video_url': video_url,
            'hidden': hidden_name(name, equipment) or slug == 'back-squat',
            'license': license_name,
            'credit': credit,
            'fedb_id': fedb_id,
        }
        local_demo = (ROOT / 'assets' / 'exercises' / slug / '0.webp').exists()
        if not local_demo and wger_id and images_by.get(wger_id):
            shots = sorted(images_by[wger_id], key=lambda item: (not item.get('is_main'), item.get('id') or 0))[:2]
            frames = []
            for index, shot in enumerate(shots):
                thumb = (shot.get('thumbnails') or {}).get('medium') or shot.get('image')
                if not thumb:
                    continue
                dest = OUT_DIR / slug / f'{index}.webp'
                frames.append(f'assets/exercises/catalog/{slug}/{index}.webp')
                downloads.append((thumb, dest, shot, name))
            if frames:
                entry['demo'] = frames
                shot = shots[0]
                pic_license = LICENSE.get(shot.get('license'), 'CC-BY-SA 4.0')
                entry['license'] = pic_license
                entry['credit'] = (
                    f'Images: {pic_license}, {(shot.get("license_author") or "wger.de")}, https://wger.de. '
                    'Text: free-exercise-db (Unlicense).'
                )
        add_entry(entry, entry.get('demo'))

    # wger movements that have a demo and are not already named in the catalog
    known = {norm(item['name_en']) for item in catalog}
    for exercise_id, row in by_exercise.items():
        name = (row.get('name') or '').strip()
        if not name or norm(name) in known:
            continue
        if exercise_id not in images_by and exercise_id not in videos_by:
            continue
        description = plain(row.get('description_source') or row.get('description') or '')
        slug = slugify(name)
        base_slug = slug
        n = 2
        while slug in used_slugs:
            slug = f'{base_slug}-{n}'
            n += 1
        base = base_by_id.get(exercise_id) or {}
        equipment = 'other'
        for equip_id in base.get('equipment') or []:
            equipment = WGER_EQUIP_ID.get(equip_id, equipment)
            if equipment in {'machine', 'dumbbell', 'cable', 'barbell'}:
                break
        if 'smith' in norm(name):
            equipment = 'machine'
        muscle = None
        for muscle_id in base.get('muscles') or []:
            muscle = WGER_MUSCLE_ID.get(muscle_id)
            if muscle:
                break
        muscle = muscle or WGER_CATEGORY.get(base.get('category'), 'core')
        video_url = None
        if videos_by.get(exercise_id):
            clip = videos_by[exercise_id][0]
            video_url = clip.get('video')
        entry = {
            'slug': slug,
            'name_en': name[:80],
            'name_pt': name[:80],
            'muscle_group': muscle,
            'secondary_muscle': None,
            'equipment': equipment,
            'instructions_en': description,
            'video_url': video_url,
            'hidden': hidden_name(name, equipment),
            'license': LICENSE.get(row.get('license') if isinstance(row.get('license'), int) else 2, 'CC-BY-SA 4.0'),
            'credit': f'Text and media: {LICENSE.get(2)}, {row.get("license_author") or "wger.de"}, https://wger.de.',
            'fedb_id': None,
        }
        if images_by.get(exercise_id):
            shots = sorted(images_by[exercise_id], key=lambda item: (not item.get('is_main'), item.get('id') or 0))[:2]
            frames = []
            for index, shot in enumerate(shots):
                thumb = (shot.get('thumbnails') or {}).get('medium') or shot.get('image')
                if not thumb:
                    continue
                dest = OUT_DIR / slug / f'{index}.webp'
                frames.append(f'assets/exercises/catalog/{slug}/{index}.webp')
                downloads.append((thumb, dest, shot, name))
            entry['demo'] = frames
            if shots:
                entry['license'] = LICENSE.get(shots[0].get('license'), entry['license'])
                entry['credit'] = (
                    f'Images: {entry["license"]}, {(shots[0].get("license_author") or row.get("license_author") or "wger.de")}, '
                    'https://wger.de.'
                )
        if entry.get('demo') or entry.get('video_url'):
            add_entry(entry, entry.get('demo'))
            known.add(norm(name))

    print(f'downloading {len(downloads)} thumbnails')
    ok = 0
    for url, dest, shot, name in downloads:
        if dest.exists() and dest.stat().st_size > 400:
            ok += 1
            credits.append({
                'file': str(dest.relative_to(ROOT)),
                'exercise': name,
                'license': LICENSE.get(shot.get('license'), 'CC-BY-SA 4.0'),
                'author': shot.get('license_author') or '',
                'source': url,
            })
            continue
        try:
            save_webp(download(url), dest)
            ok += 1
            credits.append({
                'file': str(dest.relative_to(ROOT)),
                'exercise': name,
                'license': LICENSE.get(shot.get('license'), 'CC-BY-SA 4.0'),
                'author': shot.get('license_author') or '',
                'source': 'https://wger.de',
            })
        except Exception as error:
            print('skip', name, error)
    print(f'thumbnails {ok}')

    # Drop demo paths whose file did not save.
    for entry in catalog:
        frames = []
        for frame in entry.get('demo') or []:
            if (ROOT / frame).exists():
                frames.append(frame)
        if frames:
            entry['demo'] = frames
        else:
            entry.pop('demo', None)

    catalog.sort(key=lambda item: (item['hidden'], item['equipment'] != 'machine', item['name_en'].lower()))
    CATALOG_PATH.write_text(json.dumps({
        'source_text': 'yuhonas/free-exercise-db Unlicense (JSON only, images not copied)',
        'source_media': 'wger.de CC-BY-SA 4.0, CC-BY-SA 3.0, CC-BY 4.0, or CC0. See catalog-credits.json.',
        'fetched': '2026-12-16',
        'exercises': catalog,
    }, ensure_ascii=True, indent=2) + '\n')
    CREDITS_PATH.write_text(json.dumps(credits, ensure_ascii=True, indent=2) + '\n')

    listed = json.loads(INDEX_PATH.read_text()) if INDEX_PATH.exists() else []
    have = set(listed)
    for entry in catalog:
        for frame in entry.get('demo') or []:
            rel = './' + frame
            if rel not in have:
                listed.append(rel)
                have.add(rel)
    INDEX_PATH.write_text(json.dumps(listed, indent=2) + '\n')

    lines = [
        '-- Exercise library columns and the open catalog. Apply in the Supabase',
        '-- SQL editor after 016_workouts.sql. Safe to run again. Does not delete',
        '-- sessions, sets, or exercises. Does not insert personal logs.',
        '--',
        '-- Text is public-domain free-exercise-db metadata. Demo stills copied',
        '-- into the site are from wger.de under CC-BY-SA or CC-BY or CC0.',
        '-- Barbell back squat stays hidden from the picker.',
        '',
        'alter table family_private.workout_exercises add column if not exists instructions_en text;',
        'alter table family_private.workout_exercises add column if not exists instructions_pt text;',
        'alter table family_private.workout_exercises add column if not exists video_url text;',
        'alter table family_private.workout_exercises add column if not exists image_url text;',
        'alter table family_private.workout_exercises add column if not exists default_rest_seconds integer;',
        '',
        'alter table family_private.workout_exercises drop constraint if exists workout_exercises_instructions_en_check;',
        'alter table family_private.workout_exercises add constraint workout_exercises_instructions_en_check check (instructions_en is null or char_length(instructions_en) <= 4000);',
        'alter table family_private.workout_exercises drop constraint if exists workout_exercises_instructions_pt_check;',
        'alter table family_private.workout_exercises add constraint workout_exercises_instructions_pt_check check (instructions_pt is null or char_length(instructions_pt) <= 4000);',
        'alter table family_private.workout_exercises drop constraint if exists workout_exercises_video_url_check;',
        "alter table family_private.workout_exercises add constraint workout_exercises_video_url_check check (video_url is null or video_url ~ '^https://');",
        'alter table family_private.workout_exercises drop constraint if exists workout_exercises_image_url_check;',
        "alter table family_private.workout_exercises add constraint workout_exercises_image_url_check check (image_url is null or image_url ~ '^https://');",
        'alter table family_private.workout_exercises drop constraint if exists workout_exercises_default_rest_seconds_check;',
        'alter table family_private.workout_exercises add constraint workout_exercises_default_rest_seconds_check check (default_rest_seconds is null or default_rest_seconds between 0 and 600);',
        '',
        'create or replace view family_api.workout_exercises with (security_invoker = true) as',
        '  select id, slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom, is_archived, created_at,',
        '         default_rest_seconds, instructions_en, instructions_pt, video_url, image_url',
        '  from family_private.workout_exercises;',
        '',
        'revoke all on family_api.workout_exercises from anon, public;',
        'grant select, insert, update, delete on family_api.workout_exercises to authenticated;',
        '',
    ]
    # Chunk inserts so the editor can run them.
    chunk = []
    def flush():
        if not chunk:
            return
        lines.append('insert into family_private.workout_exercises')
        lines.append('  (slug, name_en, name_pt, muscle_group, secondary_muscle, equipment, is_custom, is_archived, instructions_en, video_url)')
        lines.append('values')
        lines.append(',\n'.join(chunk))
        lines.append('on conflict (slug) do nothing;')
        lines.append('')
        chunk.clear()
    for entry in catalog:
        if entry['slug'] in sources and entry['slug'] != 'back-squat':
            continue
        values = ', '.join([
            sql_quote(entry['slug']),
            sql_quote(entry['name_en']),
            sql_quote(entry['name_pt']),
            sql_quote(entry['muscle_group']),
            sql_quote(entry['secondary_muscle']),
            sql_quote(entry['equipment']),
            'false',
            'true' if entry['hidden'] else 'false',
            sql_quote(entry['instructions_en'] or None),
            sql_quote(entry['video_url']),
        ])
        chunk.append(f'  ({values})')
        if len(chunk) == 40:
            flush()
    flush()
    lines.append("update family_private.workout_exercises set is_archived = true where slug = 'back-squat';")
    lines.append("update family_private.workout_exercises set is_archived = false where slug = 'hack-squat';")
    lines.append('')
    lines.append("notify pgrst, 'reload schema';")
    lines.append('')
    SQL_PATH.write_text('\n'.join(lines))
    demos = sum(1 for entry in catalog if entry.get('demo'))
    videos_n = sum(1 for entry in catalog if entry.get('video_url'))
    hidden = sum(1 for entry in catalog if entry['hidden'])
    print(f'catalog {len(catalog)} demos {demos} videos {videos_n} hidden {hidden}')


if __name__ == '__main__':
    main()
