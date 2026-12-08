# Kaiju Class-0 — World Archive

Static companion website for the fictional 2038 military science-fiction setting. No framework, dependencies or build step.

## Preview and publish

Run `python -m http.server 8000` in the repository root and visit http://localhost:8000. The JSON files are fetched over HTTP; opening index.html directly may not work.

For GitHub Pages: Settings → Pages → Deploy from a branch → main → / (root) → Save. The usual project URL is https://sen-ux.github.io/Kaiju-Class-0/ after deployment. The site does not require an API key or backend.

## Artwork

Missing images show intentional archive placeholders. Upload the existing promotional cover as `assets/cover.webp`. Character portraits go in `assets/characters/`, historical kaiju in `assets/archive/`, Numbered Series in `assets/armaments/`. Each exact filename is set in data/world.json or data/archive.json. WebP is the default; change the image field if uploading PNG instead. Use original artwork only. The existing cover is a promotional depiction, not a declaration of Stillpoint's permanent assignment.

## Data

- data/world.json: 32 personnel profiles, 6 divisions, 10 historical milestones, 6 Numbered Series systems.
- data/archive.json: 30 selected historical records, casualty figures and concise suppression summaries, transcribed from the historical archive pack. These are fictional examples and do not constrain generated story encounters.
- index.html: navigation, world lore, landing page, registry views.
- styles.css: black, ivory and industrial yellow visual identity.
- app.js: navigation, filtering and accessible record dialogs.

The site deliberately does not reveal Nao's latent Stillpoint compatibility in the public personnel file. No story-specific OOC.AI URL was supplied, so the launch link goes to OOC.AI's homepage; replace the URL once the story is published.

The archive summaries are condensed for this first version; the original detailed dossier pack remains the source for expanded descriptions. No artwork is included yet.
