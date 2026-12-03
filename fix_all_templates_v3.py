#!/usr/bin/env python3
"""
Smart template literal restore:
For each broken '= ``\\n' in modified, find the matching template literal
in the original by scanning backwards in both files from the same relative area.

Since modified file has extra chars (from string replacements making strings longer),
we can't use absolute positions. Instead we'll search for unique surrounding code.
"""

import re

ORIG = '/Users/melindazilole/Desktop/Website/baltic-hustle/index.html'
MOD  = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'

with open(ORIG, encoding='utf-8') as f:
    orig = f.read()
with open(MOD, encoding='utf-8') as f:
    mod = f.read()

def find_template_end_in_orig(orig, pos):
    """Find end of template literal starting at pos (which points to opening backtick)."""
    assert orig[pos] == '`', f"Expected backtick at {pos}, got {repr(orig[pos])}"
    i = pos + 1
    while i < len(orig):
        if orig[i] == '`':
            return i + 1  # end is one past closing backtick
        elif orig[i] == '\\':
            i += 2
        elif orig[i:i+2] == '${':
            i += 2
            depth = 1
            while i < len(orig) and depth > 0:
                if orig[i] == '{': depth += 1
                elif orig[i] == '}': depth -= 1
                i += 1
        else:
            i += 1
    return len(orig)

def find_template_end_in_mod(mod, pos):
    """Find end of orphaned template content in modified.
    After '= ``\\n', the content continues until a bare backtick (the orphaned closer).
    """
    # The broken pattern: = ``\n CONTENT `; or `\n
    # 'pos' is right after '``\n', so we're at start of orphaned content
    # Find the orphaned closing backtick
    i = pos
    while i < len(mod):
        if mod[i] == '`':
            return i  # found orphaned closing backtick
        i += 1
    return len(mod)

# Find all broken template positions in modified
broken = [(m.start() + 2, m.end()) for m in re.finditer(r'= ``\n', mod)]
# bp[0] = position of first '`' in '``', bp[1] = after '\n'
print(f'Found {len(broken)} broken template literals')

# For each broken template, we need to find the original version
# Strategy: take code AFTER the template close (which shouldn't be modified much)
# and use that to anchor our search in the original

fixes = []

for broken_start, content_start in broken:
    # broken_start = position of first `` in modified (the first backtick of ``)
    # content_start = position right after '``\n' (start of orphaned content)
    
    # Find the orphaned closing backtick in modified
    orphan_close = find_template_end_in_mod(mod, content_start)
    if orphan_close >= len(mod):
        print(f"  WARN: Can't find orphaned close for broken at {broken_start}")
        continue
    
    # The orphaned content (between the two broken backticks)
    orphaned_content = mod[content_start:orphan_close]
    
    # After the orphaned close: could be ';\n' or '\n'
    after_close = mod[orphan_close:orphan_close+3]
    if after_close.startswith(';\n') or after_close.startswith(';\r'):
        broken_end = orphan_close + 2  # consume the `;` and `\n`
    elif after_close.startswith('\n') or after_close.startswith('\r'):
        broken_end = orphan_close + 1
    else:
        broken_end = orphan_close + 1
    
    # Now find this in original: the orphaned_content should appear inside a template literal
    # Try to find a unique 50-char chunk of the orphaned content in orig
    search_chunk = orphaned_content[:60].strip()
    if not search_chunk:
        search_chunk = orphaned_content[1:61].strip()
    
    orig_content_pos = orig.find(search_chunk)
    if orig_content_pos == -1:
        # Try smaller chunk
        search_chunk = orphaned_content[:30].strip()
        orig_content_pos = orig.find(search_chunk)
    
    if orig_content_pos == -1:
        print(f"  WARN: Can't find orphaned content in original for broken at {broken_start}")
        print(f"    Content starts: {repr(orphaned_content[:80])}")
        continue
    
    # Verify uniqueness
    if orig.find(search_chunk, orig_content_pos + 1) != -1:
        # Not unique — try longer
        search_chunk = orphaned_content[:80].strip()
        orig_content_pos = orig.find(search_chunk)
        if orig_content_pos == -1 or orig.find(search_chunk, orig_content_pos + 1) != -1:
            print(f"  WARN: Content not unique in original for broken at {broken_start}")
            print(f"    Content: {repr(orphaned_content[:60])}")
            continue
    
    # Walk backwards from orig_content_pos to find the opening backtick
    orig_tick_pos = orig_content_pos - 1
    if orig[orig_tick_pos] != '`':
        # It might not be immediately before - scan back
        while orig_tick_pos > 0 and orig[orig_tick_pos] != '`':
            orig_tick_pos -= 1
    
    # Find end of this template literal in original
    orig_end = find_template_end_in_orig(orig, orig_tick_pos)
    orig_literal = orig[orig_tick_pos:orig_end]
    
    fixes.append({
        'broken_start': broken_start,  # pos of first `` in '``'
        'broken_end': broken_end,
        'replacement': orig_literal,   # the full `...` from original
        'preview': repr(orphaned_content[:40]),
    })
    print(f"  Fix: pos={broken_start}, orig_lit={len(orig_literal)} chars, {repr(orphaned_content[:40])}")

print(f"\nApplying {len(fixes)} fixes...")

# Apply in reverse order
fixes.sort(key=lambda x: x['broken_start'], reverse=True)
for fix in fixes:
    s = fix['broken_start']
    e = fix['broken_end']
    r = fix['replacement']
    # In modified, at position s we have '``\n...content...`;\n'
    # Replace from s (the first backtick) to e (after the orphaned close + suffix)
    # with just the original template literal
    mod = mod[:s] + r + mod[e:]
    print(f"  Applied: pos={s}, replaced {e-s} chars -> {len(r)} chars")

with open(MOD, 'w', encoding='utf-8') as f:
    f.write(mod)

print(f'\nFinal file size: {len(mod):,}')

# Verify
remaining = list(re.finditer(r'= ``\n', mod))
print(f'Remaining broken literals: {len(remaining)}')
