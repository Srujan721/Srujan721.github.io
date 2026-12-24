# srujan721.github.io

The personal website of Srujan Chalavadi. GitHub Pages builds it from this repository (Jekyll) a minute or two after every change to `main`.

## Where to edit what

| To change | Edit |
| --- | --- |
| Home and About | `index.html` |
| Publications, fragility curves, projects, memberships | `research.html` |
| DARTS | `software.html` |
| Experience, leadership | `experience.html` |
| Achievements | `achievements.html` |
| Activities, typing, photo and video section | `beyond.html` |
| Contact details, profile links and copyright line at the bottom of every page | `_includes/footer.html` |
| The page of one paper | the lines at the top of `papers/<name>/index.html` |
| Tabs of the navbar, and the page links in the footer | `_data/tabs.yml` |
| Head and navbar of every page | `_layouts/site.html` |
| Colours, fonts, spacing | `_includes/site.css` |
| Scripts, and the numbers behind the fragility curves | `assets/site.js` |
| Picture shown when a link is shared | `images/preview.jpg` (1200 × 630) |
| Photo and logos | the originals in `images/`; then run `python tools/optimize_images.py`, which makes the copies in `assets/img/` |
| Rent Diary (web app) | `rent-diary/` |

Comments in the page files show how to add an entry: they are marked "ADD NEW …" in `research.html`, `experience.html`, `beyond.html` and `_includes/footer.html`, and `achievements.html` explains its templates at the top. Lines between `---` at the top of a file give the page its address, browser title and the description shown by Google.

- **Addresses inside the site start with a slash:** `/assets/img/photo.webp`, `/research/`, `/research/#fragility`.
- **CV:** add the new file to `cv/` as `CV_YYYY-MM-DD.pdf`. The "Download CV" button and the fixed link `/cv/` use the file with the newest date in its name.
- **Photos and videos:** upload them to `gallery/`; see `gallery/README.md`.
- **Citations:** read from the Google Scholar profile every Monday; see `scholar/README.md`.
- **GitHub Actions:** `.github/workflows/gallery.yml` and `scholar.yml` run `tools/build_gallery.py` and `tools/build_scholar.py` for the photos and the citations.
- **The publication count on the home page** and `sitemap.xml` update themselves.

## Adding a paper

1. Copy a `pub-item` block in `research.html` and change it.
2. Copy a folder in `papers/`, rename it, and change the lines at the top of its `index.html`.
3. A full text may be added only as the **accepted manuscript** with the publisher's statement on its first page, never as the publisher's own PDF. Put it in the folder of the paper and name it on the `pdf:` line. Google Scholar reads files up to 5 MB.

## Addresses from before December 2026

Until then all pages were parts of one page (`/#research`, `/#gallery`). Those links still work: the first page sends them on (`_layouts/site.html`). The Contact page (`/contact/`), replaced by the footer in the same month, leads to the footer of the first page (`contact.html`).

## A domain of your own

Set the domain under Settings → Pages and change `url` in `_config.yml`. Two more files hold the address and are changed by hand: `robots.txt` (the Sitemap line) and `rent-diary/manifest.webmanifest`. All other addresses follow, and the old ones redirect.

First save a backup in Rent Diary (`/rent-diary/`): it keeps its entries in the phone, under the present address. After the change, install it again from the new address and restore the backup. The shop (`ramasaitraders.github.io`) is not affected.

## Licence

This repository has no licence file, so the [default copyright rules](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) apply: the content can be viewed, and forked on GitHub, and any other use needs the permission of the rights holder.

- The fonts in `assets/fonts/` are Inter (SIL Open Font License 1.1) and Font Awesome Free; their licence texts are in the same folder.
- The full texts in `papers/` are accepted manuscripts. The publisher's statement on their first page gives the terms of use.
