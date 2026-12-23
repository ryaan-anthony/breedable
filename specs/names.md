# Names
Counts: Agreed. Style rules: Proposed, except NAM-007 and NAM-008. Usernames also follow PRV-006.

- NAM-001 Agreed: The library has exactly 50 genera.
- NAM-002 Agreed: Each genus has exactly 60 species (3,000 total). Species names are unique game-wide.
- NAM-003 Agreed: Username word lists yield millions of Adjective+Noun combinations.
- NAM-004 Proposed: Genus names are invented, pronounceable by children, 4–10 letters, unique, and neither real animal genus names nor franchise creature names.
- NAM-005 Proposed: Species names are kid-friendly, at most 14 letters, and related to their genus by a shared root, sound, or theme.
- NAM-006 Proposed: Each genus has a one-line theme covering habitat, body plan, or element to guide rendering.
- NAM-007 Agreed: Username adjectives and nouns are common, positive, and kid-safe. Nouns are nature, creatures, or objects. Lists exclude people's names, body parts, ages, years, violence, sexual, drug, political, religious, and brand words. They also exclude skin tone, body size, looks, and animals used as insults.
- NAM-008 Agreed: Offensive words and bad adjective+noun pairs are blocklisted. Concatenated AdjNoun is scanned for offensive substrings. When it generates a name, the server rejects any whose joined form contains a term in data/names/joined_terms.txt.
- NAM-009 Proposed: Display names follow PRV-006. The server picks them. A two-digit suffix is added only on collision and must never look like an age or birth year.
