#!/usr/bin/env python3
"""
Wave 3: Fix ALL remaining Estonian references in string literals, regex patterns,
and visible object keys in index.html.

Strategy:
  1. Process file line by line
  2. Skip pure comment lines (// ...)
  3. For each non-comment line, apply targeted replacements inside string literals
     AND in regex patterns that match game data
  4. Also fix specific object keys that appear as visible district names
"""

import re, sys

INPUT  = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'
OUTPUT = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'

# Read entire file
with open(INPUT, 'r', encoding='utf-8') as f:
    content = f.read()

# ── STRING-LITERAL-ONLY REPLACEMENTS ──────────────────────────────────────
# These only apply inside '...', "...", `...` strings
STR_REPLACEMENTS = {
    # Estonian greetings → Shona greetings
    'Tere tulemast!': 'Mauya!',
    'Tere-tere.': 'Mhoro-mhoro.',
    'Tere. How can I help?': 'Mhoro. How can I help?',
    'Tere. Careful round the tractor.': 'Mhoro. Careful round the tractor.',
    'Tere!': 'Mhoro!',
    'Mhoro tulemast!': 'Mauya!',  # already half-replaced, fix

    # Baltic → Zimbabwean equivalents in lore text
    'Baltic herring': 'Kapenta',
    'Baltic amber': 'Zimbabwean amber',
    'Baltic Folk Radio': 'Zimbabwe Folk Radio',
    'Baltic coastline': 'Zimbabwean coastline',
    'Baltic German': 'Rhodesian settler',
    'Baltic nobility': 'settler gentry',
    'Baltic states': 'Southern African states',
    'Baltic Way': 'Unity March',
    'the Baltic': 'Lake Kariba',
    'Baltic Fleet': 'colonial fleet',
    'on the Baltic': 'on Lake Kariba',
    'Baltic Station': 'Harare Station',
    'Baltic. When': 'Lake Kariba. When',
    'Baltic.': 'Lake Kariba.',
    'Russo-Baltic': 'Colonial-era',

    # Loading screen
    "Charting the Baltic coastline": "Charting the Zimbabwean landscape",

    # Kaspar → Tatenda (Zimbabwean name)
    '📞 Kaspar': '📞 Tatenda',
    'Kaspar': 'Tatenda',

    # Fix xVenueSign regex - this is in code but strips city suffix from venue names
    # Must update to match new city names
    'Tallinn|Tartu|Pärnu|Rakvere|Viljandi|Kuressaare|Haapsalu|Paide|Jõhvi|Rapla|Keila':
        'Harare|Mutare|Bulawayo|Masvingo|Gweru|Victoria Falls|Chinhoyi|Bindura|Chipinge|Chegutu|Norton',

    # Fix mud/spa regex patterns
    'Mud|Haapsalu|Pärnu|Kuressaare': 'Mud|Chinhoyi|Bulawayo|Victoria Falls',

    # Tallinn references in strings (the big city = Harare)
    'Tallinn': 'Harare',
    'Tartu': 'Mutare',
    'Pärnu': 'Bulawayo',

    # Remaining Estonian towns in strings
    'Viimsi': 'Ruwa',
    'Rakvere': 'Masvingo',
    'Viljandi': 'Gweru',
    'Kuressaare': 'Victoria Falls',
    'Haapsalu': 'Chinhoyi',
    'Paide': 'Bindura',
    'Rapla': 'Chegutu',
    'Keila': 'Norton',
    'Jõhvi': 'Chipinge',
    'Narva': 'Karoi',
    'Reval': 'Salisbury',  # historic name for Tallinn → historic name for Harare
    'Arensburg': 'Vic Falls Town',
    'Ösel-Wiek': 'Mashonaland',
    'Hanseatic': 'historic',
    'Suur Munamägi': 'Mount Nyangani',
    'Haanja': 'Nyanga',

    # Remaining Estonian district names in strings
    'Lasnamäe': 'Mbare',
    'Mustamäe': 'Glen Norah',
    'Annelinn': 'Sakubva',
    'Kopli': 'Mbare',
    'Noblessner': 'Borrowdale',
    'Pirita': 'Mount Pleasant',

    # Historical references
    'Song Festival': 'Music Festival',

    # Currency leftover
    '💶': '💵',

    # Fish
    'European flounder': 'Tilapia',
    'Garfish': 'Tiger Fish',
    'Sea trout': 'Vundu',
    'Atlantic salmon': 'Nile Perch',
    'Smelt': 'Squeaker',
    'Burbot': 'Cornish Jack',

    # Soviet → Colonial era adaptations in lore
    'Soviet-era': 'colonial-era',
    'Soviet': 'colonial',
    'Russian Empire': 'British Empire',
    'Russian troops': 'colonial troops',
    'Russian Baltic': 'colonial',
    'the Tsar': 'the Crown',

    # Places referenced in lore
    'Riga': 'Lusaka',
    'Vilnius': 'Maputo',

    # Misc
    'Zimbabwean Butter, Fresh from the Baltic': 'Zimbabwean Butter, Fresh from the Farm',
    'Vic Falls Town': 'Victoria Falls Town',
}

# ── LINE-LEVEL FIXES ─────────────────────────────────────────────────────
# These are exact line-fragment replacements for tricky cases
LINE_FIXES = {
    # The Tere regex replacement in code
    "/Tere/": "/Mhoro/",
    "/Tere tulemast!/g": "/Mauya!/g",
    "/\\bTere\\b/g": "/\\bMhoro\\b/g",
    "'Kalós írthate!'": "'Mauya!'",
    "'Yia sou'": "'Mhoro'",
    # Loading fun messages key
    "  Tallinn:": "  Harare:",
    "X48_FUN.Tallinn": "X48_FUN.Harare",
}

def replace_in_strings(line, replacements):
    """Replace text only inside string literals on a line."""
    # Build a pattern that matches string literals (', ", `)
    # We process the line in segments: string parts get replacements, non-string parts don't
    result = []
    i = 0
    while i < len(line):
        c = line[i]
        if c in ('"', "'", '`'):
            # Find end of string
            quote = c
            j = i + 1
            while j < len(line):
                if line[j] == '\\':
                    j += 2  # skip escaped char
                    continue
                if line[j] == quote:
                    j += 1
                    break
                j += 1
            # Extract string content (including quotes)
            s = line[i:j]
            # Apply replacements to the string content (between quotes)
            inner = s[1:-1] if len(s) >= 2 else s
            for old, new in replacements.items():
                inner = inner.replace(old, new)
            result.append(s[0] + inner + (s[-1] if len(s) >= 2 else ''))
            i = j
        else:
            result.append(c)
            i += 1
    return ''.join(result)

# ── PROCESS ───────────────────────────────────────────────────────────────
lines = content.split('\n')
out = []
changed = 0

# Sort string replacements by length (longest first) to avoid partial matches
sorted_str_replacements = dict(sorted(STR_REPLACEMENTS.items(), key=lambda x: -len(x[0])))

for line in lines:
    orig = line
    stripped = line.lstrip()

    # Skip pure comment lines
    if stripped.startswith('//'):
        out.append(line)
        continue

    # Apply LINE_FIXES first (these are exact substring replacements on the whole line)
    for old, new in LINE_FIXES.items():
        line = line.replace(old, new)

    # Apply string-literal replacements
    line = replace_in_strings(line, sorted_str_replacements)

    if line != orig:
        changed += 1
    out.append(line)

result = '\n'.join(out)

with open(OUTPUT, 'w', encoding='utf-8') as f:
    f.write(result)

print(f"Done. Modified {changed} lines.")
