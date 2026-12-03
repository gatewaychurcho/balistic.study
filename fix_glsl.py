#!/usr/bin/env python3
"""Fix the broken GLW_LIT GLSL shader block in index.html"""

ORIG = '/Users/melindazilole/Desktop/Website/baltic-hustle/index.html'
MOD  = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'

import re

with open(ORIG, encoding='utf-8') as f:
    orig = f.read()
with open(MOD, encoding='utf-8') as f:
    mod = f.read()

# Extract correct block from original (uses backtick char \x60)
orig_match = re.search(r'const GLW_LIT = \x60[^\x60]*\x60;', orig, re.DOTALL)
orig_block = orig_match.group(0)
print(f'Original block length: {len(orig_block)}')
print(f'Original block ends: {repr(orig_block[-15:])}')

# Find the broken block in modified file
broken_start = mod.find('const GLW_LIT = \x60\x60')
print(f'Broken block start index: {broken_start}')

# The broken text starts with const GLW_LIT = `` (two backticks)
# followed by the GLSL code, then \n`;\n
# We need to find the closing `; after the GLSL content
after_broken = mod[broken_start:]

# Skip the two opening backticks (pos 17-18 in "const GLW_LIT = ``")
# Find the next `; which is the orphaned closing of the template literal
close_pos = after_broken.find('\x60;\n', 18)  # start searching after the two opening backticks
print(f'Close position in substring: {close_pos}')
print(f'Text around close: {repr(after_broken[close_pos-5:close_pos+5])}')

broken_end_abs = broken_start + close_pos + 3  # +3 for `;\n
broken_text = mod[broken_start:broken_end_abs]
print(f'Broken block length: {len(broken_text)}')
print(f'Broken block start: {repr(broken_text[:50])}')
print(f'Broken block end: {repr(broken_text[-20:])}')

# Perform the replacement
new_mod = mod[:broken_start] + orig_block + mod[broken_end_abs:]
print(f'New file size: {len(new_mod)} (was {len(mod)})')

with open(MOD, 'w', encoding='utf-8') as f:
    f.write(new_mod)

print('DONE')
