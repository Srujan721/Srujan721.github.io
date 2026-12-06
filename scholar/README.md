# Citations from Google Scholar

The **Citations** card beside the **Research** heading on <https://srujan721.github.io/#research> (citations, h-index and i10-index) shows the figures of the Google Scholar profile <https://scholar.google.com/citations?user=x21rKZAAAAAJ&hl=en>. They are kept in `assets/scholar/scholar.json`, which `tools/build_scholar.py` writes from the profile page.

## Automatic updates

Every Monday a GitHub Action (`.github/workflows/scholar.yml`) reads the profile page and updates the card when the figures have changed. Google Scholar does not always answer automated requests: it may reply with a check page ("Verifying your request…") or refuse. The run then leaves the card as it is and says so on its summary page under the repository's **Actions** tab. Of the first two runs, in December 2026, one was refused (403 Forbidden) and one read the page: refusals come and go. If they persist, update by hand (below). To run the Action at once: **Actions → Scholar citations → Run workflow**.

## Update by hand

When the automatic update is refused, or to update at once:

1. Open the profile in a **private (incognito) window**, where you are not signed in to Google. A page saved while signed in can carry details of your Google account, and this folder is in the public repository.
2. Save the page: Ctrl+S (Cmd+S on a Mac), format **Webpage, HTML only**. Any file name will do.
3. In this `scholar` folder on GitHub, choose **Add file → Upload files**, drop the saved `.html` file and click **Commit changes**.

Within a few minutes the Action reads the saved page, and the card shows the figures with the date of the upload. Each saved page is read once; later runs go back to reading the profile itself. If the file cannot be read (for example, the check page was saved instead of the profile), the run stops with a message under **Actions** and the card keeps its figures. The files in this folder are not published on the website.

## What the site shows

The card shows the citations, h-index and i10-index (all years), and the date they were read. Once the citations reach 16 in all, each cited paper in **Publications** also shows its own count beside its link, "Cited by N", which opens the works that cite it on Google Scholar. Papers are matched to Scholar by title; capitals, punctuation and British or American spelling (behaviour, behavior) do not matter, but a title worded differently on the site and on Scholar shows no count. When Scholar lists a paper twice, the larger count is shown. The threshold is `PER_PAPER` in the Citations part of the script in `index.html`.

## Notes

- `assets/scholar/scholar.json` is written by the Action; do not edit it by hand.
- Scholar's `robots.txt` allows automated reading of profile pages (`/citations?user=…`) and not of the pages of single articles, so the script reads the profile page only, once per run.
- To run the same step on a computer instead: `python tools/build_scholar.py` from the site folder (Python 3.8 or later, nothing to install); `python tools/build_scholar.py --file saved-page.html` reads a saved page.
