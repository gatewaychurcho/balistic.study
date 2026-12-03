#!/usr/bin/env python3
"""
Wave 4: Fix the last remaining Estonian references in visible strings and
code-level regex patterns that match game data.
"""

import sys

INPUT  = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'
OUTPUT = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'

with open(INPUT, 'r', encoding='utf-8') as f:
    content = f.read()

# Exact substring replacements (order matters — longer first)
FIXES = [
    # --- Regex patterns in code that match game data (must reflect new names) ---
    # xVenueSign regex (line ~36068) — replace the whole regex content
    ("/ (Tallinn|Tartu|Pärnu|Rakvere|Viljandi|Kuressaare|Haapsalu|Paide|Jõhvi|Rapla|Keila)$/",
     "/ (Harare|Mutare|Bulawayo|Masvingo|Gweru|Victoria Falls|Chinhoyi|Bindura|Chipinge|Chegutu|Norton)$/"),

    # Mud/spa regex patterns (lines ~42935, ~42956)
    ("/Mud|Haapsalu|Pärnu|Kuressaare/", "/Mud|Chinhoyi|Bulawayo|Victoria Falls/"),

    # Tartu test in code (line ~5495, ~47057) — these test game data city names
    ("/Tartu/", "/Mutare/"),

    # Beach name test (line ~6839)
    ("/Pärnu|Pirita|Stroomi|Haabneeme/", "/Bulawayo|Mount Pleasant|Borrowdale|Ruwa/"),

    # --- Visible string literals ---
    # Lore text with 'Baltic' still in strings
    ("'a Baltic picture'", "'a Zimbabwean picture'"),
    ("'Baltic ' + ", "'Zimbabwe ' + "),
    ("'The whole Baltic'", "'The whole country'"),
    ("'Baltic winter'", "'Dry season'"),
    ("'Baltic Trader'", "'Zimbabwe Trader'"),
    ("The Baltic is too fresh", "Lake Kariba is too fresh"),
    ("The Baltic is brackish and cold", "Lake Kariba is vast and deep"),

    # Loading screen messages key (line ~103563)
    ("  Tartu:", "  Mutare:"),

    # Notification regex (line ~110580) — must match new NPC name
    ("📞 Kaspar", "📞 Tatenda"),
    # Also the currency emoji in the regex
    ("💶", "💵"),

    # Comment-trailing references that are in code context
    # (the Kaspar in a /* comment */ is OK, but the regex literal needs update)
]

for old, new in FIXES:
    count = content.count(old)
    if count > 0:
        content = content.replace(old, new)
        print(f"  Replaced '{old[:60]}...' → '{new[:60]}...' ({count}x)")
    else:
        print(f"  NOT FOUND: '{old[:60]}...'")

with open(OUTPUT, 'w', encoding='utf-8') as f:
    f.write(content)

print("\nWave 4 done.")
