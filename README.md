# Spencer Scott Smith & The Cherokee Roses, website

Proof of concept, November 2026. Hand-authored static HTML, CSS and vanilla JavaScript.
No build step, no framework. One site, band first, with Spencer's solo work as its own
section. Research behind every decision is in the working folder
(`~/projects/spencerscottsmith-and-thecherokeeroses/research-2026-11-02.md`), not in this
public repo.

Preview: https://spencerscottsmith.rockofpages.com (noindex). Production target:
https://spencerscottsmith.com.

## Run locally

```bash
python3 -m http.server 8765
# open http://localhost:8765
```

Paths are root-absolute (`/assets/...`, `/data/...`), so serve it, do not open the files
directly.

## Pages

| File | What it is |
|---|---|
| `index.html` | Band front door: video hero, new single, next shows, watch, the band, catalog, solo door, mailing list |
| `spinning-round-again.html` | Release landing page for the Nov 11, 2026 single, with the out-now banner and Listen button |
| `shows.html` | All dates with band / solo filter, recent shows, booking blocks |
| `solo.html` | Spencer solo: bio, what he does, solo dates, catalog, tip jar |
| `epk.html` | Press kit: promo video at the top (plays muted on load), single, bios in three lengths, members, photos, video, quotes, 2026 shows, stage plot, contacts |
| `contact.html` | Booking form and direct emails |
| `pin/index.html` | Landing page for the band's NFC hat pins: links to the band on each music platform. **Permanent address, `/pin` must always work** |
| `404.html` | Not found |

`assets/css/site.css` is the whole design system. `assets/js/site.js` does the nav, the
click-to-load video embeds (`data-autoplay` starts one muted on load, `data-yt-sound` marks a button that restarts it with sound), the show list, the catalog strip, the forms and the
`MusicEvent` structured data. `data/shows.json` and `data/music.json` are the only files
the band edits week to week.

`gallery.html` holds the photo gallery (Roses and Rosebuds sections, lightbox).
`sponsors.html` lists the sponsors with their logos (`assets/img/sponsors/`, recoloured to bone)
and outbound links; add a sponsor by copying one `<article>` block.

## Editing shows and music

**Shows:** add the show on Bandsintown, on the band page or the solo page. `site.js` reads both
artist pages on every page view and fills the show lists on the home, shows and solo pages. It uses
the same public feed as the official widget, so the list keeps the site's own look.

`data/shows.json` holds the older shows Bandsintown does not have, and can still take a date by
hand. Fields: `date` (ISO), `time`, `who`
(`band`, `solo` or `duo`), `venue`, `city`, `note`, `url` (the venue's own ticket link, or
empty for free shows). Past dates move to Recent on their own. The home page shows the next
four band dates; `solo.html` shows solo and duo dates.

If the same act has an entry for the same day in both places, the Bandsintown one is shown.

**Music:** add an object to `data/music.json`. The newest single carries `next: true`,
`listen` (its smart link, SongPort for the current one) and `page` (its landing page), and
shows Listen and About buttons. Older releases list their Spotify, Apple and YouTube links.

## Placeholders to replace before launch

Search the project for `YOUR_FORM_ID` and the visible `todo` pills. The list, in
priority order:

1. Formspree form id in `contact.html` (the mailing list is a Brevo sign-up page, linked
   from the home and release pages).
2. One-sheet PDF. (The stage plot and input list PDF is in `assets/docs/`; bump its `?v=` in `epk.html` when it changes.)
   The two self-hosted clips in `assets/video/` should move to YouTube when uploaded.
3. The splash on `index.html` is for the single cycle. The pre-save state and its
   automatic midnight flip were removed after release day (November 11, 2026); the pages
   are plain out-now markup. Remove the splash, or repoint it, when the cycle ends.

Done: pre-save link (HyperFollow), booking@ and press@ email, member photos and one-liners,
single artwork and 45 label, logo kit as transparent
PNGs, solo signature logo from the vector file, real band photos.

## Assumptions made in this proof of concept

- One site at spencerscottsmith.com, band first. A band domain, if bought, redirects here.
- Every release is credited on streaming to the artist "Spencer Scott Smith". The band also has its
  own artist page on some platforms; `pin/index.html` links to those where they exist.
- Hometown is Woodstock, Georgia. The tagline, top and bottom, is "Rooted in red clay / Washed in muddy waters / The Cherokee Roses".
- The hero loop is 12 seconds of the MadLife footage, cropped to remove the burned-in
  lyric captions, muted, about 1.4 MB. It does not play when the visitor prefers
  reduced motion; the poster shows instead.
- Fonts: League Gothic (headings, nav, buttons) and Spectral (body), from Google Fonts.
  Self-host later if the third-party request matters.
- Colours come from the November 2026 logo kit: ink, bone, burnt mustard (the one
  interactive accent), lichen grey, and brick red kept for the single.
- The bandanna edges are one seamless vertical tile cut from Spencer's bandanna photo
  (`assets/img/brand/bandanna-edge.png`), fixed down both sides of the viewport; the
  cotton ground is two repeating diagonal gradients on `body`. Both are decorative and
  ignore pointer events. `--edge` sets their width and the `.wrap` padding clears it.
- `gallery.html` is hand-listed; add a photo by dropping `name.jpg`, `name.webp` and a
  `name-t.webp` thumbnail (700 px) into `assets/img/gallery/` and adding an anchor.
- The splash shows once per session and never for deep links or `?nosplash`.

## Deploy

Push to `main`, then on the droplet:

```bash
ssh -i ~/.ssh/reverse-proxy-key root@167.71.24.36 'cd /var/www/spencer-scott-smith-site && git pull'
```

Caddy serves it at spencerscottsmith.rockofpages.com with `X-Robots-Tag: noindex`. The
runbook is in `~/Projects/reverse-proxy/CLAUDE.md`.

## Old WordPress URLs to redirect at launch

| Old | New |
|---|---|
| `/upcoming-shows/` | `/shows.html` |
| `/contact-2/` | `/contact.html` |
| `/my-saving-grace/` | `/#music` |
| `/official-music-video/` | `/#watch` |
| `/epk/` | `/epk.html` |
| everything else from the theme demo and the dormant store | 404 |
