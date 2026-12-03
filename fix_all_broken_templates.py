#!/usr/bin/env python3
"""Fix all broken template literal blocks (double-backtick issue) by restoring from original."""

import re

ORIG = '/Users/melindazilole/Desktop/Website/baltic-hustle/index.html'
MOD  = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'

with open(ORIG, encoding='utf-8') as f:
    orig = f.read()
with open(MOD, encoding='utf-8') as f:
    mod = f.read()

# Find all broken template literal constant names
broken_names = re.findall(r'const (\w+) = ``', mod)
print(f'Broken template literals: {broken_names}')

for name in broken_names:
    # Find the correct version in original
    orig_pattern = rf'const {name} = `[^`]*`;'
    orig_match = re.search(orig_pattern, orig, re.DOTALL)
    if not orig_match:
        print(f'  WARN: {name} not found in original')
        continue
    orig_block = orig_match.group(0)
    print(f'  Found original {name}: {len(orig_block)} chars')

    # Find the broken version in modified file
    broken_start_str = f'const {name} = ``'
    broken_start = mod.find(broken_start_str)
    if broken_start == -1:
        print(f'  WARN: {name} broken block not found in modified')
        continue

    # Find the closing backtick-semicolon after the broken start
    after = mod[broken_start:]
    skip = len(broken_start_str)  # skip past the const NAME = `` part
    close_pos = after.find('`;\n', skip)
    if close_pos == -1:
        close_pos = after.find('`;\r\n', skip)
        end_len = 4
    else:
        end_len = 3

    if close_pos == -1:
        print(f'  WARN: {name} close backtick not found')
        continue

    broken_end_abs = broken_start + close_pos + end_len
    broken_text = mod[broken_start:broken_end_abs]
    print(f'  Broken block: {len(broken_text)} chars, start: {repr(broken_text[:40])}')

    # Replace
    mod = mod[:broken_start] + orig_block + mod[broken_end_abs:]
    print(f'  Fixed {name}')

with open(MOD, 'w', encoding='utf-8') as f:
    f.write(mod)

print(f'\nAll done. Final file size: {len(mod)}')
