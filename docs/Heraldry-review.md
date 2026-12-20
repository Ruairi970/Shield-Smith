# What makes a house recognisable?

**ShieldSmith · Preview 3 design review**

Start with what must survive a redraw. If the player asks for two silver wolves on blue, the wolves, their number and their colours carry the identity. Vary their placement. If the player then creates a younger branch, let them choose which *one* of those facts changes.

**Give explicit requests priority over variety.** Then give the player ways to signal kinship or rivalry. Keep the freedom of Westerosi heraldry in **House sigil** and offer historical guidance in **Traditional**. Use small-size legibility checks in both.

## 1. Keep a family resemblance

[George R. R. Martin’s account of heraldry in Westeros](https://www.westeros.org/Citadel/SSM/Entry/1018) describes relatives using the same arms, changing the number of roses when riding together, or combining family arms. The [Fossoway split](https://awoiaf.westeros.org/index.php/House_Fossoway_of_New_Barrel) turns a taunt into a green apple. [Blackfyre](https://awoiaf.westeros.org/index.php/House_Blackfyre) reverses the parent colours. In each example, recognising the parent makes the change meaningful.

These are choices within a fictional setting. In Scotland, [the Lord Lyon’s guidance](https://courtofthelordlyon.scot/coats%20of%20arms.htm) explains the formal process for recording a descendant’s place in the family. The [American Heraldry Society, §3.5](https://www.americanheraldry.org/education-resources/guidelines-for-heraldic-practice/) describes how practices vary. A universal birth-order chart would be a poor default for CK3.

![House Moonholt, the Northern silver result and two proposed alternatives with small icon views](Heraldry-branches.png)

The [cadet generator](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/create.mjs#L137-L203) offers six useful starting points with starter assets. Its Northern silver preset assigned the same silver to every unlocked emblem channel across all 12 example houses. On Moonholt the wolf loses its outline against the moon. On Goldhollow the diagonal, crown and heart nearly disappear. The editor can export these designs successfully. The script check cannot detect this loss of identity.

**Preserve the principal figure, the shape behind it and their contrast.** Let a player pick a branch distinction such as a changed star count, a reversed pair of colours or a new border. Leave locked parts untouched. Compare parent and child at icon size before accepting. Study A keeps the wolf light by darkening the moon. Study B keeps the wolf and moon intact and changes only the stars. The third-line meaning is a choice for this fictional house.

## 2. Count the things a player can see

[English Heritage’s beginner’s guide](https://www.english-heritage.org.uk/guide-to-heraldry) distinguishes a walking beast (*passant*) from one rearing up (*rampant*). It treats head direction separately. The [College of Arms](https://www.college-of-arms.gov.uk/services/granting-arms) explains why a concise description, or *blazon*, can identify the same arms across different drawings.

![First-choice designs for two requests beside studies that preserve the requested figures and counts](Heraldry-intent.png)

| Request | What Preview 3 actually returned | What a good result would preserve |
| --- | --- | --- |
| Two silver wolves on blue | The four choices showed one, one, one and three wolves. The split wolf uses two masked layers for one animal. | Two visible silver wolves. Vary placement or facing. |
| One wolf under three stars on blue | All four choices showed a single star. | One wolf and three distinct stars above it. |
| Three red bells in a row on white | The first result had three bells arranged two above one. | Three bells on the same horizontal line. |
| A gold lion passant on crimson | All four images matched the equivalent *rampant* request pixel for pixel. | Offer the available walking, viewer-facing lion as a labelled approximation if an exact walking pose is missing. |

The [interpreter](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/suggest.mjs#L402-L451) stores “single” and “three” for the whole story. It filters out [pose vocabulary](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/suggest.mjs#L171-L235) during retrieval. The [planner](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/composition.mjs#L708-L761) rewards some matching arrangements but still admits contradictory options. It already gets “three black towers on gold” right in first place.

**Store number, pose, facing, colour and spatial relationship with each figure or group.** Count a figure that changes colour across a division once. Count intentional repeats separately. Show an editable one-line reading before the choices. Return fewer alternatives when necessary. Label substitutions when the installed library lacks a match.

## 3. Let the field tell the story

The *field* is the shield background. An *ordinary* is a strong geometric figure such as a chevron or a diagonal band. Kevin Rhodes’s practical guides to [fields](https://heraldry.sca.org/armory/newprimer/h4f5.html) and [ordinaries](https://heraldry.sca.org/armory/newprimer/h4f6.html) show how either can carry a design. The College of Arms also recommends limiting allusions and describes visual puns on names, known as *canting*. [Westerosi examples](https://awoiaf.westeros.org/index.php/Heraldry#Canting) include bells for Belmore and the two towers of the Twins.

![Two current designs joining a falcon and moon or ship and wave, followed by proposed chevron and Bellwater shields](Heraldry-fields.png)

**The Cradle** makes the crescent frame the falcon. The High Tide places the ship above breaking water. Each arrangement shows a relationship that is easy to describe. This is where the current generator comes closest to the desired house style.

“A gold chevron on blue”, “a field of silver with a red bend” and a bare diagonal division produced no suggestions. The [library has the geometry](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/model.mjs#L128-L158), but [generation still requires a motif](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/composition.mjs#L763-L786). Allow a divided field or an ordinary to lead. Distinguish a diagonal stripe from a diagonal division. A plain request should stay plain.

“House Bellwater, keepers of the river crossing” produced no result. With “ferrymen of the coast” as the common description, changing Bellwater to Gullhaven produced four identical images in the same order. Offer one reading from the name or seat, one from a deed and one from geography where the story supports them. For Bellwater, a ferry bell above water recalls both the place and the family’s duty. Offer an explanation the player can reject. Avoid treating a symbol as having one fixed meaning.

The [Canadian Heraldic Authority’s process](https://www.gg.ca/en/heraldry/grant-of-arms-flags-and-badges) connects each element to an agreed meaning. [Måns Björkman’s interpretation of Tolkien’s devices](https://forodrim.org/gobennas/heraldry/heraldry.htm) illustrates how related families can share radial geometry and a consistent number of points. Borrow that idea for optional local traditions, such as river houses sharing a wavy base. Use a different main figure for each house. Keep the existing single text box and make extra questions optional.

## 4. Separate visibility from historical convention

The traditional rule of tincture generally places a metal (white or silver, yellow or gold) over a colour, or a colour over a metal. Two touching halves of a field are a different case from a figure laid on its background. The [Society for Creative Anachronism’s contrast rules](https://heraldry.sca.org/sena.html#A3B) make that distinction explicit. These are a modern society’s standards. They provide useful tests, with no claim to govern every historical tradition or fantasy setting.

Preview 3 already [adjusts brightness and selects contrasting colours](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/livery.mjs#L62-L127). It [warns about adjustments](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/Describe.jsx#L250-L254). Traditional changes layout preferences. It has no separate check for heraldic colour classes.

| Tested combination | What happened | Recommended behaviour |
| --- | --- | --- |
| Black wolf on sky blue | Clearly legible. Traditional offered it without a tincture warning. | In Traditional, explain that black and blue are both colours. Offer silver as an alternative and let the player keep black. |
| Gold lion on silver | The first lion became burgundy. A general adjustment message appeared. | Show the requested version next to a contrast repair. Offer a darker field to retain the gold lion. |
| Red dragon on black | A brighter red kept the intended mood. | Keep this option in House sigil. Explain the change and let the player pin the red. |

Check each important figure against what it actually covers. Treat adjacent divisions, colour-reversing figures, patterned furs, natural colours and minor details separately. Mark unclassified mod artwork as uncertain. **Keep historical suggestions optional and separate from CK3 export errors.** The [Armoria tutorial](https://github.com/Azgaar/Armoria/wiki/Armoria-Tutorial) offers a useful precedent for grouping tinctures while letting the user choose shades.

## 5. Judge the shield in company

The College of Arms checks a proposed design against existing arms. For a game, the practical question is whether the player can pick their house out of the local campaign. Similarity has opposite meanings for an unrelated rival and a cadet.

- **[The 40-pixel check](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/proofs.mjs#L9-L72)** compares the unframed shield with and without its figures. It penalises clipping and weak silhouettes. [Selection](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/composition.mjs#L665-L706) favours different shapes, fields and arrangements within a set. Keep the 36-pixel previews, locks, reversible refinements and active-asset checks.
- **A large figure can hide the loss of a smaller identifying mark in the combined score.** Cadet variations bypass this check. Similarity currently compares candidates within a set. It does not compare a new house to the player’s saved or installed arms.
- **Check the defining figure and each essential branch mark separately at 24 and 40 pixels.** Compare against a small local selection of saved houses and active neighbours using silhouette, field division and main colours. Show the nearest match. Encourage separation for rivals and retain one shared feature for relatives. Make no claim of worldwide uniqueness.

For ornate arms, borrow the [SCA’s charge-group clarity](https://heraldry.sca.org/sena.html#A3D) and [complexity idea](https://heraldry.sca.org/sena.html#A3E2). Count different figure types and distinct visible colours. Three identical bells form one repeated idea. A bell, sword and ship compete for attention. Treat the count as a prompt to simplify, with no fixed historical ceiling. A geometric mask or hundreds of blocks representing one imported icon should not count as hundreds of symbols.

## What to build next

| Order | Change | Release check |
| --- | --- | --- |
| 1 | Preserve explicit requests and support geometry alone. | Every unlabelled result honours the requested count, pose, relationship and colour. The chevron, bend and divided-field tests all produce editable shields using available assets. |
| 2 | Give cadet branches the same visual checking as story suggestions. | Recheck all twelve parent houses. In Moonholt, the wolf stays visible against the moon. In Goldhollow, the crown and heart stay visible against their fields. No locked layer changes. |
| 3 | Add optional tincture guidance and precise colour repairs. | Show why black on sky blue is readable but unconventional. Preserve the requested variant. Do not flag two equal adjacent halves merely for sharing a class. |
| 4 | Make the story change the design. | Give Bellwater a name-based option and a distinct place-based option. Keep user tags, exclusions and explicit instructions ahead of inferred symbolism. |
| 5 | Test distinction across houses. | Present one parent, its branch and four unrelated arms at map size. Ask players to match the family and distinguish its members. Compare mistakes against Preview 3 before tuning scores. |

All five changes can use the current offline rules and renderer. Keep the CK3 [validation and export path](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/src/script.mjs#L297-L395). Store interpretations, relationships and explanations as editor metadata. Continue to export ordinary game layers.

## Evidence and limits

Reviewed [ShieldSmith Preview 3, commit 0eb7626](https://github.com/Ruairi970/Shield-Smith/tree/0eb7626b315507f37370fa9dfdd59d942cfaff8b) against its [existing research](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/docs/Research.md#designing-a-memorable-house-sigil) and [assistant roadmap](https://github.com/Ruairi970/Shield-Smith/blob/0eb7626b315507f37370fa9dfdd59d942cfaff8b/docs/Roadmap.md). The roadmap already identifies genealogy, explicit quantities, symbolism dictionaries and player testing. The new findings identify concrete failure cases and an order for fixing them.

The main check used **26 runs of 25 distinct English descriptions** in Chromium with the starter library, Heater shape and the same rendering and ranking functions used by the dialog. One description ran in both House sigil and Traditional. Twenty-one runs gave four first-page choices each. Five gave none. The examples deliberately probe edge cases, so these counts cannot estimate typical success rates. A separate paired check varied only the family name. The starting shield was Valemont except for the two Moonholt inheritance requests. All layers were unlocked. The cadet check generated all six variants for each of the twelve houses and examined Northern silver on each.

Images marked **Study** were arranged by hand with existing ShieldSmith layers to illustrate possible results. They passed local script validation and export/reimport checks. The small companion images are 36-pixel editor renders. No live CK3, AGOT playset or player recognition study was used. The recommendations describe future work.
