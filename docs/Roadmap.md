# House description assistant

## Available in Preview 3

**Describe your house** takes one English description. It works offline and uses the active library. A useful starting point is “My ancestors sailed the northern seas. A silver ship under a gold star on a navy field. No swords.”

Select a style before suggesting designs. **House sigil** emphasises the main silhouette. **Traditional** favours chevrons, diagonal divisions and figures that switch colours across a split field. **Ornate** favours decorative fields, bands and roundels. **Minimal** keeps the number of figures low. Instructions in the story can change the style. Explicit motifs, locks and the active catalogue affect the options.

Try “A stag rising over a crescent”, “A coastline guarded by a silver tower above waves” or “Three dragons in a wheel”. Each result includes a small map-size preview. Select **More designs** to explore other compositions if available. **Previous** restores your selection.

Choose a preview, try a short change such as “Remove the star and add a crown” or “Make the background red”, then select **Use this design**. The result opens as a new editable project. Each refinement starts with the selected option's motifs and palette. **Undo refinement** steps back through recent choices. Lock individual layers in the editor before opening the assistant. **Keep current background** preserves the field. A locked item can take priority over a conflicting instruction.

The assistant uses deterministic English rules. It recognises common symbols, named colours, short exclusions, contrast and complexity cues, and themes including seafaring, winter, woodland, travel, scholarship, ancestry and warfare. It proposes associations for inspiration. A symbol has no universal historical meaning. Complex sentences, grammatical scope, parent genealogy and historical blazonry are only partly understood. Check the interpreted motifs and previews. Add a personal tag to an asset if the name you use is missing.

## Data flow

1. The local interpreter converts the description to a brief, using the shared brief builder. Explicit motifs take priority over inferred themes. The description stays in the current dialog.
2. Retrieval tokenises active catalogue names, filenames and personal labels. The plan stores catalogue identifiers. A recognised missing motif produces feedback. The generator checks each identifier again and skips failed images.
3. The planner tries combinations of up to three motif types with story-based palettes. It fits each figure to its visible bounds, works around locked elements and scores contrast, overlap, style and story cues. It skips compositions that require unavailable assets. The normal validator checks each document and its script.
4. For each candidate the editor draws a 40 × 40 shield, a square version and the field alone. Differences in brightness reveal the silhouettes and how much the shield shape cuts away. Faint and clipped figures lose priority. The editor favours different silhouettes, composition families and field colours within each set. Full-size textures are checked before the user accepts a design.
5. The provider interface separates interpretation and generation. The current provider is localDesigner in src/suggest.mjs. The existing cadet generator remains independent.

## Next development

* Add a larger test corpus of campaign stories, explicit numbers, compositional terms, exceptions and multiple languages. Include user-defined associations, stronger ancestry matching and combining chosen candidates.
* Compare the small-size scores with player preferences and improve the treatment of intricate, low-contrast and textured emblems. Review real CK3 screenshots by game version, frame and playset with the owner's permission.
* A future optional model could return a structured plan selected from a short list of available IDs. Validate its output before creating any layers. Keep offline rules available, require explicit opt-in for any external provider, and never forward saves, textures or private projects automatically. No external provider is configured in this build.
