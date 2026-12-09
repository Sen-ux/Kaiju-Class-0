# Kaiju Class-0 — World Archive

Static companion website for the fictional 2038 military science-fiction setting. No framework, dependencies or build step.

## Preview and publish

Run `python -m http.server 8000` in the repository root and visit http://localhost:8000. The JSON files are fetched over HTTP; opening index.html directly may not work.

For GitHub Pages: Settings → Pages → Deploy from a branch → main → / (root) → Save. The usual project URL is https://sen-ux.github.io/Kaiju-Class-0/ after deployment. The site does not require an API key or backend.

## Artwork

Missing images show intentional archive placeholders. Upload the existing promotional cover as `assets/cover.webp`. Character portraits go in `assets/characters/`, historical kaiju in `assets/archive/`, Numbered Series in `assets/armaments/`. Each exact filename is set in data/world.json or data/archive.json. WebP is the default; change the image field if uploading PNG instead. Use original artwork only. The existing cover is a promotional depiction, not a declaration of Stillpoint's permanent assignment.

## Data

- data/world.json: 32 personnel profiles, 6 divisions, 10 historical milestones, 13 Numbered Series systems.
- data/archive.json: 30 selected historical records, casualty figures and concise suppression summaries, transcribed from the historical archive pack. These are fictional examples and do not constrain generated story encounters.
- index.html: navigation, world lore, landing page, registry views.
- styles.css: black, ivory and industrial yellow visual identity.
- app.js: navigation, filtering and accessible record dialogs.

The site deliberately does not reveal Nao's latent Stillpoint compatibility in the public personnel file. No story-specific OOC.AI URL was supplied, so the launch link goes to OOC.AI's homepage; replace the URL once the story is published.

The archive summaries are condensed for this first version; the original detailed dossier pack remains the source for expanded descriptions. No artwork is included yet.

## Audio archive (Vol. 01)

The compact top-right audio console uses native HTML audio, sequential or shuffle playback, repeat-all or repeat-one, track selection, seek, play/pause, mute and volume controls. Playback is attempted automatically on entry unless the visitor has previously switched music off. If the browser blocks audible autoplay, the player displays PLAY and retries on the first ordinary user interaction or an explicit play request. The panel may be collapsed without interrupting playback, and track and volume preferences are stored locally. Default volume is 20%.

Place the original eight MP3s under `assets/music/` with their exact filenames (including spaces and capitalisation):
```
01-Same Time Tomorrow.mp3
02-Keep The Line Open.mp3
03-Half a Second.mp3
04-Second Shift.mp3
05-Still Around.mp3
06-In Between.mp3
07-Nothing on the Schedule.mp3
08-Out of Office.mp3
```
The eight MP3s have been uploaded under assets/music/. Do not rename the tracks unless you also update audio-player.js.

## Personnel directory order

The personnel directory follows a command-first hierarchy: National Command (CMD), First Division (1DIV), command support and specialist departments (OPS, TRG and blue R&D), recruit squads 01–05 (Vanguard, Bastion, Reconnaissance, Wildcards and Irregulars), then independent civilian recovery (orange KES Crew 07). The unit index opens and jumps to matching groups. Horizontal personnel cards stack their image and content on small screens. All personnel unit badges, including numbered recruit squads, use the same centred italic type, responsive font sizes and restrained extra stroke weight. Badge shapes and departmental colours remain unchanged. Search and affiliation filtering preserve grouping and order.

## Personnel files

Each recruit has an explicit numbered squad affiliation beside their name; other personnel retain their department or division. Current and historical Numbered Series assignments are recorded separately from personalised equipment. Opening a personnel file displays its biographical overview, initial RCP where applicable, appearance, career background, personality, duties, equipment, strengths, limitations and team relationships.

## KDC Archive Terminal interface

The 2038 interface uses a shared terminal.css layer: smooth solid-yellow native scrollbars with plain dark tracks, including the audio playlist (browser support varies), angular controls, module-coded navigation, registry panels and consistent audio/record styling. Personnel groups are collapsible, with National Command open by default for new visitors. Expansion uses a 280 ms height/fade animation and collapse uses 220 ms, supports reversal on rapid toggles, and respects reduced-motion preferences. Expand/collapse all affects the visible groups; unfiltered preferences are remembered locally. Searching or choosing an affiliation opens matching groups automatically without changing the saved unfiltered preferences.

## Fictional terminal entry

New tab sessions begin with a KDC-ADM-TEMP terminal entry screen. The issued temporary administrative identifier is static display text, and any non-empty fictional access code is accepted. The in-universe clearance is session-limited and read-only. The entry progress bar uses a continuous solid yellow fill. The terminal uses an editable console text region, with no native input, password field, HTML form, or password-masking CSS. Characters are represented solely by bullets. The original input is not retained, transmitted, logged or stored; only a session-open flag is held in sessionStorage. These changes reduce password-manager detection, but individual browser extensions may behave differently. The site is revealed after an access-granted transition, and soundtrack playback is attempted synchronously from the submit gesture (respecting the saved audio OFF preference). Refreshes within the same tab session bypass the entry sequence. This is a visual story device, not authentication or access control; the static archive remains public.

After the access-granted progress animation, the archive is rendered beneath an opaque dark layer and the entry overlay. A short CRT power-off transition compresses the terminal image into a continuous warm-yellow phosphor line, contracts it to a point and fades away against the dark background. An explicit 840 ms timer starts when the CRT completes; the opaque veil remains fully opaque for that hold, followed by a separate 650 ms fade. The script and stylesheet URLs are versioned to prevent older cached entry assets from being reused. Browser performance marks kdc-crt-complete and kdc-archive-fade-start identify the two timing boundaries. The archive remains inert until the fade finishes. Reduced-motion visitors bypass both effects; animation completion and timeout fallbacks release the interface.

## Archive module navigation

All hash-based module links (header navigation, home call-to-action buttons, link cards, and browser history) share subtle page transitions. Ordinary modules fade out over 140 ms and in over 240 ms. Armaments and Historical Kaiju Archive display distinct automatic administrative records clearance panels, respectively Central Command and Research & Development; they fade in over 150 ms, hold for 1100 ms, then fade out over 240 ms. The panels are fictional, read-only confirmations, not real access controls or permission to activate equipment. Initial/deep-linked page rendering and reduced-motion mode bypass these transitions. Each registry clearance is displayed once per browser-tab session, with independently stored completion flags. Returning to an authorised registry uses the ordinary page transition, including after refreshes. Interrupted clearance displays may replay if the full confirmation was not shown. R&D uses a distinct blue-and-yellow department palette across its clearance screen, archive interface, scientific personnel group and dossiers. Central Command retains the standard yellow scheme. Rapid navigation cancels the old handover; soundtrack playback and the main entry animation are unchanged.

## Audio dock and page footer

The audio controls sit in their original upper-right position beneath the sticky navigation and terminal status bar; ultrawide layouts use the side gutter. A yellow square play/pause button and adjacent expansion button control the audio console; the track label shows the selected song. The absolutely positioned panel opens downwards without altering document height, with a viewport-bounded scrolling playlist. Opening uses a 440 ms signal-strip/height reveal, closing 314 ms, and reduced-motion preferences bypass the animation. Outside clicks, Escape and module navigation dismiss the panel without interrupting playback. The old bottom audio clearance padding has been removed, and the full-height flex layout places the footer flush at the end of both short and long pages.

## Civilian recovery services / KES

The Carcass removal navigation module (#recovery) presents independent Kaidō Environmental Services in a civilian industrial orange-and-white layout. It uses ordinary page transitions without a military clearance terminal. Existing Crew 07 records remain the source of all four interactive staff links and share an orange affiliation treatment. The three editorial features alternate image left/right/left on desktop and stack on mobile.

Upload the following WebP images to `assets/recovery/` (placeholders remain until files are available):

- `emblem.webp` — official KES emblem, square with transparent or white background.
- `crew-07.webp` — Crew 07 group photo with named and unnamed recovery personnel and a neutralised kaiju in the background, landscape 16:10 or 16:9.
- `hazardous-materials.webp` — protective/hazmat work and specialist recovery equipment, landscape 16:10 or 16:9.
- `hana-umezawa-at-work.webp` — Hana Umezawa environmental work portrait, landscape 16:10 or 16:9.

No imagery or new roster entries are fabricated by the website. The emblem and three photographs are intentionally pending.

## National Kaiju Incident Register (NKIR)

The World module now includes a historical register after Detection and response and before the timeline. It lazy-loads 240 published entries (239 incidents + 1908 evidence) and a simplified local 47-prefecture boundary file. Five visualisation modes, filtered equal-weight heat density, clustered selectable markers, base directory, Kantō detail, indicative coverage circles, zoom/pan, expanded view, combined filters, synchronised historical year-range sliders, report details and aggregate known-value statistics are included. Historical uncertainty and comparable fictional 2038 yen are explicit. The 30 archive records remain unchanged and link to their dossiers via the existing detail interface. Source attribution and caveats: [data/NKIR-SOURCES.md](data/NKIR-SOURCES.md). Smooth scrollbars, all audio assets, existing route/entry timings and departmental themes are preserved.

## Fortitude scale and Director-General's statement

The Peak Fortitude map mode includes a narrow vertical F0–F10 ruler on the right, with the six existing classification colours and a separate unknown-fortitude swatch. It occupies its own space rather than covering map markers, and is hidden in other visualisation modes. Switching modes adjusts the map viewport; reset restores the original full-width density view.

The homepage includes a fictional public statement from Director-General Masanori Kurose (personnel file 16), after the headline statistics and before Beyond the sirens. The quotation and statement are new in-universe copy. Upload a separate 3:4 portrait to `assets/characters/masanori-kurose-portrait.webp` (WebP preferred; e.g. 900×1200). The pending image slot automatically disappears on successful image load. The existing personnel portrait path is unchanged.

## Personnel character voices

Every one of the 32 personnel records includes a short, original in-universe `quote` field in `data/world.json`. Quotes reflect existing personality, duties and initial-story circumstances without revealing future story developments. The personnel card displays the quote beneath the role and above the RCP or non-combat indicator, with right-aligned text and department-specific accent; the expanded dossier repeats the same quote. No original character fields or stats have changed.

## Fictional national readiness and operations ticker

The homepage has a simulated neutralisation tally starting at 502 explicitly counted specimens/associated organisms in 194 of 239 neutralised incident records (45 counts are unrecorded; the 1908 deceased evidence is excluded). This is a published-record subtotal, not the true nationwide historical total. Newly authored in-universe strength figures: 28,800 KDC (9,600 frontline suppression + 19,200 command/support including training, R&D and logistics) and 7,200 independent civilian KES, 36,000 combined. The 32 featured profiles are a selected registry. The simulation retains the common calendar epoch of 8 December 2026 and the 502 baseline. All six established KDC bases (Shinonome, Kurogane, Kisaragi, Hayate, Minato and Hakurei) have independent seeded reporting schedules, with staggered initial reports, different local gap ranges, occasional short 1–3-day follow-up clusters and longer quiet periods of weeks or months. Small hourly offsets stagger later reports. Reports add 1–6 neutralisations, including associated organisms, with mostly single-specimen reports and different multi-specimen probabilities by base; each report is counted once nationally. Intervals scale inversely with suppression staffing, using the existing 9,600 frontline reference. The schedules are deterministic fictional simulation parameters, not historical forecasts or live intelligence. They remain consistent across visits and visitors without a server or random resets. Only changed digits roll upward over 660 ms; the last viewed count is stored locally so missed reports can animate when the visitor returns. The monitor identifies the reporting division when a new report is confirmed, or a synchronised aggregate when several reports have accumulated. A persistent latest-report line identifies the base(s) and their respective increases; no next-report countdown is exposed. The historical incident dataset is unchanged. The four main section headings match the homepage hero's Impact display face, weight and 0.025em letter spacing, retaining responsive section sizing and departmental colours.

## Numbered Series operator registry

All thirteen Numbered Series cards and expanded files display the operator field. Nozomi Hasekura remains Echo's confirmed current operator. Furnace remains operational with its operator not publicly listed; no established name has been verified. Recoil remains an operational asset pending reassignment; Masanori Kurose is its former operator, retired from use of the system following neurological injury. No replacement identity is invented or implied. Operator records follow established story and personnel continuity. Slipstream remains unassigned; Palimpsest remains restricted/experimental with no public operational assignment. NS-06 Stillpoint (source specimen IK-06 Stilljaw) is listed as Experimental / restricted, with operator CLASSIFIED; no identity or confirmation of a current assignment is disclosed in the public registry. The weapon's rating and restrictions remain visible, and existing personnel profiles remain unchanged. The classification is an in-universe display convention, not an actual access control.

## Standard-issue anti-kaiju armaments

The Armaments module now includes fourteen standard equipment families in three independently expandable native details groups: six ranged, six close quarters, two protection and support. STD-01–STD-14 are new catalogue identifiers, not unique model assignments. Each family derives from established personnel equipment descriptions and includes a service overview, issue classification, variants, limitations and named personnel examples. New descriptive details are fictional catalogue worldbuilding; no character assignment, Numbered Series record, personalised armament or historical incident has been changed. Standard equipment does not inherit exceptional-core powers or guarantee a particular fortitude rating. Image placeholders are intentional; artwork may be added at `assets/armaments/std-01.webp` through `std-14.webp` (landscape 16:10 recommended). Standard cards and detailed records use the same existing archive modal. The three categories begin collapsed to preserve access to the Numbered Series and personalised registry.

## Extended Numbered Series registry (NS-07–NS-13)

Seven new fictional systems extend the registry to thirteen without modifying NS-01–NS-06 or the fourteen standard equipment families. NS-07 Bulwark, NS-08 Lattice and NS-09 Undertow are operational with unnamed, non-featured KDC operators assigned respectively to the Second, Third and Fifth Divisions. NS-10 Afterimage has no confirmed compatible candidate. NS-11 Chorus and NS-12 Citadel are untested human-operation prototypes awaiting compatibility trials. NS-13 Vestige is a distinct integrated humanoid full-body biological suit derived from IK-13 Revenant (fortitude 8.9), with zero successful compatibility matches and no separate weapon. Its intended capabilities are theoretical, not demonstrated human performance. No existing character is assigned or implied to be compatible. New source specimen designations and fortitudes are established in the armaments registry only: the selected 30-record historical archive and NKIR remain intact, and no historical incident dates, casualty data or additional neutralisations have been invented. The three new unnamed operators are additional to the pre-existing undisclosed NS-02 operator. Artwork remains pending at `assets/armaments/ns-07.webp` through `ns-13.webp`.
