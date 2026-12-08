# Reusable rig assets and local library

A `.brainrig.json` file contains `schema: brainimate.rig.v1`, stable asset ID,
positive revision, title/category/tags/description, license/attribution, normalized
rest joints, semantic role mapping, attachment sockets and capability declarations.
This is data, not executable code. Adding a compatible rig requires no app rebuild.

Open Images → Universal rig library. Search/category/favorites select a family;
select a preview, change proportions or joint geometry, or create a custom root
and add children. Constraints use degrees in the UI, radians in JSON; rest0 must
be included and the allowed span must not exceed180°. Validate imported JSON before
adding a native skeleton. Cycles, duplicates, invalid parents, unsafe coordinates,
invalid socket references and missing license metadata are rejected.

Built-ins are original MIT skeleton/control data. They do not contain character
artwork or certify movement quality. Custom captures preserve declared source rights;
unknown original rigs use LicenseRef-User-Supplied, requiring rights review before
redistribution. Combining components retains both declarations/attributions. No
external rig/model/animation download or dependency is bundled by this feature.

## Distinct built-in inventory

| Family | Joints | Coverage / appropriate input |
| --- | --- | --- |
| Full humanoid |17 | Body, head, two arms/legs/hands/feet; proportion controls for body types |
| Upper body |11 | Dialogue/seated acting and reaching; no leg-gait capability |
| Facial component |9 | Jaw/eye/lid/brow/mouth control bones; needs independent facial artwork |
| Articulated hand |16 | Palm and five three-link digits; needs prepared finger artwork |
| Foot component |3 | Heel, ball, toes; contact/toe-roll controls |
| Quadruped |20 | Four three-link legs, spine, neck/head and tail; canine/equine/feline fit requires editing |
| Winged quadruped |24 | Distinct four-legged body plus two articulated wings |
| Bird |13 | Winged biped, beak, legs and tail |
| Serpentine |12 | Serial articulated body, not a humanoid renamed snake |
| Radial multi-limb |17 | Eight two-link radial limbs and a central root |
| Flexible chain |6 | Hair/scarf/cape/coat/tail/chain/strip, one configurable family |
| Wing component |6 | Root/elbow and four feather/membrane branches |
| Rigid attachment |2 | Grip and shaft with effect socket; weapons/props/accessories |

Male/female, ages, height/build, anime/chibi, armor/costumes and fantasy artwork do
not become duplicate skeleton records with different names. Change proportions or
rest coordinates and bind the appropriate original art. Species may need different
foot/knee/neck geometry and constraints. Control schemas do not generate hidden
surfaces or anatomy. There are13 genuinely distinct rest/topology records.

## Saving, versions, compatibility and corrections

Save stores a new local revision in IndexedDB. Writes compare the revision opened
by the editor with the stored revision inside one transaction. A competing older
save fails instead of overwriting newer work. History is retained; restore creates
a new editable copy. Export JSON as a separate backup/transfer; browser storage can
be evicted. Favorite flags are independent of asset content. Saved assets are paged,
not all instantiated as characters when opening a project.

Add skeleton creates ordinary native v1 bones with optional universal metadata.
Legacy character limits stay unchanged by default; explicitly validated universal
rigs allow at most128 joints. Current renderer/profile/source budgets still apply;
this is not unlimited complexity or physical iPhone certification.

Bind independent static unbound parts through the library or existing Rig panel.
Rigid binding preserves part geometry; the original item is retained but hidden and
the operation is one Undo step. Backgrounds/full-character images should first use
Character preparation. Source pixels are not stretched to fit an incompatible rig.

Retarget pose or a native take between configured rigs with compatible semantic
roles. Target art and bone lengths are retained, source root travel is scaled using
leg/reference length, and unmatched target channels remain. Missing roles and
constraint clipping are reported; review contact and insert breakdowns. Semantic
rotation transfer is not view/identity reconstruction or a foot-contact guarantee.
Mirroring swaps paired roles and refuses poses outside target constraints instead
of forcing an invalid bend. Pose/take changes use native Undo/Redo.

After binding artwork, use existing Character/Pro/native keyframe tools. New
advanced motion sampling and motion assets are a separate Phase7C milestone.
Physical/normal-speed visual acceptance remains pending; skeleton counts are not
professional-animation evidence.
