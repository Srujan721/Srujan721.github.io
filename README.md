# srujan721.github.io

The personal website of Srujan Chalavadi. GitHub Pages builds it from this repository (Jekyll) a minute or two after every change to `main`.

## Where to edit what

| To change | Edit |
| --- | --- |
| Home and About | `index.html` |
| Publications, fragility curves, projects, memberships | `research.html` |
| DARTS and open-source tools | `software.html` |
| Experience, leadership | `experience.html` |
| Achievements | `achievements.html` |
| Activities, typing, photo and video section | `beyond.html` |
| Contact | `contact.html` |
| The page of one paper | the lines at the top of `papers/<name>/index.html` |
| Tabs of the navbar | `_data/tabs.yml` |
| Head, navbar and footer of every page | `_layouts/site.html` |
| Colours, fonts, spacing | `_includes/site.css` |
| Scripts, and the numbers behind the fragility curves | `assets/site.js` |
| Picture shown when a link is shared | `images/preview.jpg` (1200 × 630) |

Each page file holds "ADD NEW …" comments that show how to add an entry. Lines between `---` at the top of a file give the page its address, browser title and the description shown by Google.

- **Addresses inside the site start with a slash:** `/assets/img/photo.webp`, `/research/`, `/research/#fragility`.
- **CV, photos and videos, citations:** see `cv/`, `gallery/README.md` and `scholar/README.md`; they work as before.
- **Counts on the home page** (publications, tools) and `sitemap.xml` update themselves.

## Adding a paper

1. Copy a `pub-item` block in `research.html` and change it.
2. Copy a folder in `papers/`, rename it, and change the lines at the top of its `index.html`.
3. A full text may be added only as the **accepted manuscript** with the publisher's statement on its first page, never as the publisher's own PDF. Put it in the folder of the paper and name it on the `pdf:` line. Google Scholar reads files up to 5 MB.

## Addresses from before December 2026

Until then all pages were parts of one page (`/#research`, `/#gallery`). Those links still work: the first page sends them on (`_layouts/site.html`).

## A domain of your own

Set the domain under Settings → Pages and change `url` in `_config.yml`; all other addresses follow, and the old ones redirect.

First save a backup in Rent Diary (`/rent-diary/`): it keeps its entries in the phone, under the present address. After the change, install it again from the new address and restore the backup. The shop (`ramasaitraders.github.io`) is not affected.
