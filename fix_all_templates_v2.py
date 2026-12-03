#!/usr/bin/env python3
"""
Comprehensive fix: Find ALL broken template literals (= ``) in modified file
and restore their content from the original file.

A template literal is broken when it appears as `= ``\n` followed by content
that should be inside the backtick string.
"""

import re

ORIG = '/Users/melindazilole/Desktop/Website/baltic-hustle/index.html'
MOD  = '/Users/melindazilole/Desktop/Website/zimbabwe-hustle/index.html'

with open(ORIG, encoding='utf-8') as f:
    orig = f.read()
with open(MOD, encoding='utf-8') as f:
    mod = f.read()

print(f'Original size: {len(orig):,}')
print(f'Modified size: {len(mod):,}')

# ── STEP 1: Extract ALL template literals from the original ────────────────
# A template literal is a backtick-delimited string that may span multiple lines
# We'll find them by scanning character by character to handle nesting properly

def extract_all_template_lits(text):
    """
    Scan text and find all template literal assignments.
    Returns list of (start_idx, full_literal_text) tuples.
    """
    results = []
    i = 0
    while i < len(text):
        # Look for backtick that starts a template literal
        # Must be preceded by '= ' or similar assignment context
        if text[i] == '`':
            start = i
            i += 1
            depth = 1
            while i < len(text) and depth > 0:
                if text[i] == '`':
                    depth -= 1
                    i += 1
                elif text[i] == '\\':
                    i += 2  # skip escaped char
                elif text[i:i+2] == '${':
                    # Template expression — skip until matching }
                    i += 2
                    brace_depth = 1
                    while i < len(text) and brace_depth > 0:
                        if text[i] == '{': brace_depth += 1
                        elif text[i] == '}': brace_depth -= 1
                        elif text[i] == '`':
                            # nested template literal
                            i += 1
                            while i < len(text) and text[i] != '`':
                                if text[i] == '\\': i += 1
                                i += 1
                        i += 1
                else:
                    i += 1
            literal = text[start:i]
            if '\n' in literal:  # only care about multiline ones
                results.append((start, literal))
        else:
            i += 1
    return results

# ── STEP 2: Find broken template literals in modified file ─────────────────
# Pattern: = ``\n (assignment to empty template literal, content is on next line)
broken_positions = [(m.start(), m.end()) for m in re.finditer(r'= ``\n', mod)]
print(f'\nBroken template literals found: {len(broken_positions)}')

if not broken_positions:
    print('Nothing to fix!')
    exit(0)

# ── STEP 3: For each broken position, find context in ORIGINAL ────────────
# Strategy: take 60 chars of context BEFORE the `= \`\`` in modified,
# find same context in original, then extract the full template literal from original

fixes = []  # list of (broken_start, broken_end, orig_literal)

for bp_start, bp_end in broken_positions:
    # Context: 80 chars before the '= ``'
    context_start = max(0, bp_start - 80)
    # Find the '= ``' in modified
    before_broken = mod[context_start:bp_start]  # context before the '='
    
    # In the original, same context should be there but with '= `\n' (single backtick + newline)
    # Try different context lengths to find a unique match
    for ctx_len in [60, 40, 30, 20]:
        ctx = mod[max(0, bp_start - ctx_len):bp_start]
        # Find this context in original
        orig_pos = orig.find(ctx)
        if orig_pos == -1:
            continue
        # Verify it's unique
        if orig.find(ctx, orig_pos + 1) != -1:
            continue  # not unique, try longer context
        
        # Found unique context in original
        # The original should have '= `\n' at orig_pos + len(ctx)
        orig_eq_pos = orig_pos + len(ctx)
        if not orig[orig_eq_pos:orig_eq_pos+3].startswith('= `'):
            # Context found but followed by different char
            continue
        
        # Extract the template literal from original starting at orig_eq_pos + 2 (the backtick)
        orig_tick_pos = orig_eq_pos + 2  # skip '= '
        # orig[orig_tick_pos] should be '`'
        if orig[orig_tick_pos] != '`':
            continue
        
        # Find the end of this template literal in original
        j = orig_tick_pos + 1
        depth = 1
        while j < len(orig) and depth > 0:
            if orig[j] == '`':
                depth -= 1
                j += 1
            elif orig[j] == '\\':
                j += 2
            elif orig[j:j+2] == '${':
                j += 2
                bd = 1
                while j < len(orig) and bd > 0:
                    if orig[j] == '{': bd += 1
                    elif orig[j] == '}': bd -= 1
                    j += 1
            else:
                j += 1
        
        orig_literal = orig[orig_tick_pos:j]  # the full `...` from original
        
        # Now find the end of the broken literal in modified
        # The broken literal is `\`\`` followed by content on next lines, closing with `\`;\n` or `\`\n`
        # Find the closing backtick in modified (which is the orphaned one)
        # It should be right at bp_end (after '= ``\n') we scan for the closing
        # Actually the broken pattern is: at bp_start we have '= ``\n'
        # The '``' means: open backtick + immediately close backtick + content is outside
        # The orphaned closing backtick is later in the file
        
        # The content that should be inside the template is between bp_end and the orphaned closing `
        # Find the orphaned closing `;` or `;\n` after the content
        # Look for ` or `; or `;\n starting from bp_end
        # The original template ends with `orig_literal[-1]` = '`'
        # In modified, the same content is between bp_end and an orphaned backtick
        
        # Simpler approach: the broken block in modified = '= ``\n' + orig_content_without_backticks + '`;\n'
        # i.e., from bp_start: '= ``\n...content...`;\n'
        # We need to find where the orphaned closing backtick is
        
        # The original literal content (without outer backticks) is orig_literal[1:-1]
        orig_content = orig_literal[1:-1]  # strip outer backticks
        
        # Find this content in modified starting from bp_end
        content_in_mod = mod.find(orig_content, bp_end - 2)
        if content_in_mod == -1:
            # Content might have slight differences due to replacements
            # Try finding just the first 50 chars of content
            first50 = orig_content[:50]
            content_in_mod = mod.find(first50, bp_end - 2)
        
        if content_in_mod != -1:
            # The broken block ends after the closing backtick that follows the content
            end_of_content = content_in_mod + len(orig_content)
            # There should be a backtick right here (or nearby)
            if mod[end_of_content] == '`':
                broken_end_abs = end_of_content + 1
                # Check for optional ;\n
                if mod[broken_end_abs:broken_end_abs+2] == ';\n':
                    # We want to keep the ;\n, just fix the template
                    pass
            else:
                # Try nearby
                broken_end_abs = end_of_content
        else:
            # Fallback: find closing backtick after a reasonable distance
            # The template content length in original gives us a hint
            search_from = bp_end
            search_to = bp_end + len(orig_content) + 100
            close_tick = mod.find('`;\n', search_from, search_to)
            if close_tick == -1:
                close_tick = mod.find('`\n', search_from, search_to)
                broken_end_abs = close_tick + 2 if close_tick != -1 else -1
            else:
                broken_end_abs = close_tick + 3
        
        # Store the fix: replace mod[bp_start:broken_end_abs] with '= ' + orig_literal + (';' if applicable)
        # We need to figure out if the original has '; after the template
        after_orig = orig[j:j+2]
        orig_suffix = ';' if orig[j] == ';' else ''
        
        broken_text = mod[bp_start:broken_end_abs] if broken_end_abs > 0 else None
        
        fixes.append({
            'bp_start': bp_start,
            'broken_end': broken_end_abs,
            'replacement': '= ' + orig_literal,
            'ctx': ctx[:30],
            'orig_literal_len': len(orig_literal),
        })
        print(f'  Fix {len(fixes)}: pos={bp_start}, ctx={repr(ctx[-20:])}, orig_lit_len={len(orig_literal)}')
        break
    else:
        print(f'  WARN: Could not find unique context for broken literal at pos={bp_start}')

# ── STEP 4: Apply fixes in reverse order (to preserve positions) ──────────
fixes.sort(key=lambda x: x['bp_start'], reverse=True)
for fix in fixes:
    start = fix['bp_start']
    end = fix['broken_end']
    repl = fix['replacement']
    if end and end > start:
        mod = mod[:start] + repl + mod[end:]
        print(f'  Applied fix at {start}: replaced {end-start} chars with {len(repl)} chars')

with open(MOD, 'w', encoding='utf-8') as f:
    f.write(mod)

print(f'\nFinal file size: {len(mod):,}')

# ── STEP 5: Verify no more broken literals ────────────────────────────────
remaining = [(m.start(), m.end()) for m in re.finditer(r'= ``\n', mod)]
print(f'Remaining broken literals: {len(remaining)}')
