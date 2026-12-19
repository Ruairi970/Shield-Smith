# Future house description assistant

ShieldSmith currently provides local, deterministic cadet variations. No free-text interpreter or online provider is enabled. The starting interface is the brief builder and deterministic.generate(request, db) in src/create.mjs. Each candidate has a title and a normal editable design. The generator must use the active catalogue, preserve locked elements and reject candidates that fail validation.

## Next steps

1. Add provider-neutral interpretation of a single optional description. Capture a player's preferred palette, parent houses, history, geography, culture, faith, values, words, motifs, exclusions, style and desired complexity. Keep explicit exclusions and locks separate from suggestions.
2. Add local retrieval against asset labels, tags, synonyms, user dictionaries and playset provenance. An optional local embedding or image label index could improve recall. Return opaque catalogue identifiers. For a missing motif, describe the gap or propose a visible alternative for user approval.
3. Give a deterministic, local model or optional cloud provider only the minimum text and permitted identifiers. Require explicit opt-in before any remote request. Never send saves, game files, mod textures or private project data automatically. Keep offline editing fully functional.
4. Require a structured plan containing field, palette, placements and existing asset IDs. Look up every reference again, enforce size limits, preserve locks, verify supported masks and depth, and reject invented filenames or unavailable sources. Convert accepted plans using the same creation and validation modules.
5. Generate four to six candidates and render both shield and small icon variants. Rank for motif fit, contrast, legibility, collision avoidance, simplicity, resemblance to parents and diversity. Show the symbolism beneath each preview as a suggestion.
6. Let players refine one candidate with short changes or combine candidates. Apply changes through the normal history system. A cancelled refinement should leave the original project intact.
7. Before adding an optional “Describe your house” entry point, test fabricated identifiers, missing mods, malicious metadata, offline provider failures, conflicting instructions, privacy boundaries and locked-element preservation. Use an opt-in collection of real CK3 screenshots for compatibility checks.
