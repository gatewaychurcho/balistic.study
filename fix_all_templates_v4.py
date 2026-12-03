#!/usr/bin/env python3
"""Fix all remaining broken template literals by scanning for ANY `` pattern
(not just = ``) followed by content that should be inside the backtick string."""

import re

ORIG = '/Users/melindazilole/Desktop/Website/baltic-hustle/index.html'
MOD  = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'

with open(ORIG, encoding='utf-8') as f:
    orig = f.read()
with open(MOD, encoding='utf-8') as f:
    mod = f.read()

def find_template_end_in_orig(text, pos):
    """Find end of template literal starting at pos (opening backtick)."""
    assert text[pos] == '`'
    i = pos + 1
    while i < len(text):
        if text[i] == '`':
            return i + 1
        elif text[i] == '\\':
            i += 2
        elif text[i:i+2] == '${':
            i += 2
            depth = 1
            while i < len(text) and depth > 0:
                if text[i] == '{': depth += 1
                elif text[i] == '}': depth -= 1
                i += 1
        else:
            i += 1
    return len(text)

# Find ALL `` patterns in modified (two consecutive backticks followed by newline + content)
# This catches = ``, + ``, textContent = ``, etc.
all_broken = [(m.start(), m.end()) for m in re.finditer(r'``\n(?!`)', mod)]
print(f'Found {len(all_broken)} broken template literal patterns')

fixes = []

for tick_pos, content_start in all_broken:
    # tick_pos = position of first backtick in ``
    # content_start = position right after ``\n (start of orphaned content)
    
    # Find the orphaned closing backtick
    i = content_start
    while i < len(mod) and mod[i] != '`':
        i += 1
    orphan_close = i
    
    if orphan_close >= len(mod):
        print(f"  WARN: No closing backtick for broken at {tick_pos}")
        continue
    
    orphaned_content = mod[content_start:orphan_close]
    
    # After orphaned close: could be ;\n or \n
    after = mod[orphan_close:orphan_close+3]
    if after.startswith(';\n') or after.startswith(';\r'):
        broken_end = orphan_close + 2
    else:
        broken_end = orphan_close + 1
    
    # Find this content in original
    # Try chunks of varying length until we find a unique match
    found = False
    for chunk_start, chunk_len in [(1, 60), (1, 40), (1, 30), (5, 50), (0, 60)]:
        search_chunk = orphaned_content[chunk_start:chunk_start+chunk_len].strip()
        if len(search_chunk) < 15:
            continue
        orig_pos = orig.find(search_chunk)
        if orig_pos == -1:
            continue
        if orig.find(search_chunk, orig_pos + 1) != -1:
            continue  # not unique
        
        # Walk back to find the opening backtick
        orig_tick = orig_pos - 1
        # The content might not start immediately after the backtick
        # Walk back until we find backtick
        while orig_tick > 0 and orig[orig_tick] != '`':
            orig_tick -= 1
        
        if orig[orig_tick] != '`':
            continue
        
        orig_end = find_template_end_in_orig(orig, orig_tick)
        orig_literal = orig[orig_tick:orig_end]
        
        # Sanity check: orig_literal should contain our search chunk
        if search_chunk not in orig_literal:
            continue
        
        fixes.append({
            'tick_pos': tick_pos,
            'broken_end': broken_end,
            'replacement': orig_literal,
            'preview': repr(orphaned_content[:40]),
        })
        print(f"  Fix: pos={tick_pos}, orig_lit={len(orig_literal)} chars, {repr(orphaned_content[:40])}")
        found = True
        break
    
    if not found:
        print(f"  WARN: Can't find original for broken at {tick_pos}")
        print(f"    Content: {repr(orphaned_content[:80])}")

print(f"\nApplying {len(fixes)} fixes...")
fixes.sort(key=lambda x: x['tick_pos'], reverse=True)

for fix in fixes:
    s = fix['tick_pos']
    e = fix['broken_end']
    r = fix['replacement']
    mod = mod[:s] + r + mod[e:]
    print(f"  Applied: pos={s}, replaced {e-s} chars -> {len(r)} chars")

with open(MOD, 'w', encoding='utf-8') as f:
    f.write(mod)

print(f'\nFinal file size: {len(mod):,}')

remaining = list(re.finditer(r'``\n(?!`)', mod))
print(f'Remaining broken literals: {len(remaining)}')
