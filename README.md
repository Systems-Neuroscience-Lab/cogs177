# COGS 177: Space and Time in the Brain

[![CI](https://github.com/systems-neuroscience-lab/cogs177/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/systems-neuroscience-lab/cogs177/actions/workflows/ci.yml)
[![Deploy site](https://github.com/systems-neuroscience-lab/cogs177/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/systems-neuroscience-lab/cogs177/actions/workflows/pages.yml)

**Website: [systems-neuroscience-lab.github.io/cogs177](https://systems-neuroscience-lab.github.io/cogs177/)**

This is the course website for UCSD COGS 177. It's built with [Hugo](https://gohugo.io) and Tailwind CSS and hosted on GitHub Pages. It has three parts:

- **Home page.** The whole course, week by week, with a "Jump to this week" button.
- **Demos.** One page for each demo used in class. Each has presets, a run sheet and a presenter mode.
- **Student Lab.** One extra credit notebook that runs in the browser with JupyterLite. Students don't install anything or write code.

The original plan and the reasons behind it are in [planning/PLAN.md](planning/PLAN.md).

## Setup

Do this once on each computer.

1. Install pixi. It installs everything else.

   ```bash
   curl -fsSL https://pixi.sh/install.sh | PIXI_NO_PATH_UPDATE=1 bash
   ```

2. In this folder, run:

   ```bash
   pixi install        # installs Hugo, Node, Python, JupyterLite and RatInABox, pinned in pixi.lock
   pixi run setup      # installs the Tailwind CLI with npm ci
   ```

## Commands

| Command | What it does |
|---|---|
| `pixi run dev` | Runs the site locally, as students would see it today. Hugo prints the URL. |
| `pixi run build` | Builds the whole site into `public/`. |
| `pixi run lab` | Opens JupyterLab for writing notebooks. |
| `pixi run new-demo <name>` | Starts a new demo in `content/demos/<name>/`. |
| `pixi run new-notebook <name>` | Starts a new notebook from the template. |
| `pixi run check` | Quick checks of the data files, files that shouldn't be committed, PDF licenses, and that the notebooks run. |
| `pixi run -e test test` | Full tests. Builds the site, serves it and checks it in a headless browser. |

## Where things are

The rows near the top change often. The rows near the bottom almost never do.

| How often | What | Where |
|---|---|---|
| Weekly | Canvas, Gradescope, Piazza and podcast links, and each class day's slides and papers | `data/<term>/links.yaml` |
| Weekly | Announcements, like date changes | `data/<term>/announcements.yaml` |
| Each term | Which term the site shows | `params.term` in `hugo.yaml` |
| Each term | The schedule, and which demo and notebook go with which day | `data/<term>/calendar.yaml` |
| Each term | Class times, room, welcome line, exam dates and announcement | `data/<term>/course.yaml` |
| Each term | Staff roles, emails, office hours, photos and bios | `data/<term>/staff.yaml`, with photos in `assets/images/staff/` |
| When adding one | A demo. Its text, presets and run sheet are in `index.md`, and its code is in `demo.ts`. | `content/demos/<name>/` |
| When adding one | A notebook | `notebooks/<name>.ipynb` |
| Rarely | Page templates and styles. The site's colors are the `brand` palette at the top of `assets/css/main.css`. | `layouts/`, `assets/css/` |
| Rarely | The code the demos share | `assets/ts/ratlib/` |
| Rarely | JupyterLite settings and build | `lite/`, `scripts/build-lab.sh` |
| Yearly | Tool versions | `pixi.toml` and `pixi.lock`, `package.json` and `package-lock.json` |

## What students see

- Every week is on the home page all quarter. Nothing opens or closes on a date.
- To hide something until it's ready, leave it out of `data/<term>/` or comment it out with `#`. A link left as `""` shows as a gray link that can't be clicked.
- A week shows **Last updated** once it has something in it, like a link, a paper, a demo, a notebook or an announcement. The date comes from the newest commit that changed that week in `links.yaml`, `calendar.yaml` or `announcements.yaml`, its demo folder or its notebook. Changing the week's dates doesn't count. An automatic podcast link counts from its class day. `scripts/updated.py` works this out from git, and `pixi run dev`, `pixi run build` and the deploy all run it.
- GitHub rebuilds the site every night, so each podcast link shows up on the day of its class.
- **This repo is public.** Anyone can read what's committed here, even if the site doesn't link to it. Demo pages are always at `/demos/<name>/`. Exams, solutions, answer keys and grades go in the private `cogs177-instructor` repo.

## Adding things

- **A link.** Paste the URL into `data/<term>/links.yaml` and push.
- **A paper.** In `links.yaml`, add it to a class day under `required` or `recommended`, with its type (review or experimental), name ("Eagleman 2008"), title, journal and url. The url is where its PDF button goes. Under `concepts`, list the one or two ideas to take from it, which the site shows as "Understand the following concepts: …". `read` is optional: one line for the whole paper (`read: The whole paper`), or a list of parts, which the site shows under "Read these parts". Optional papers go in a dropdown and don't need `concepts` or `read`. Each required paper shows a due date, the next class day after the class it's listed under. `pixi run check` catches misspelled keys and types, papers with no title, and a `read` line with a colon that isn't in quotes.
- **Podcast links.** Put the course's page on podcast.ucsd.edu (like `https://podcast.ucsd.edu/watch/wi27/cogs177_a00`) in `course.podcast` in `links.yaml`. Each class day then links to that URL plus `/1`, `/2`, `/3` and so on, in calendar order, from the day of the class. Exam days don't get one. If a class isn't recorded, add `recorded: false` to it in `calendar.yaml`. A podcast URL given on a day always wins.
- **An announcement.** Add it to the end of `data/<term>/announcements.yaml` with its date, time and text. It shows in a yellow box at the top of the week its date falls in, newest first, and is emailed to the class (see below) unless it has `email: false`. For a banner on every page instead, use `announcement` in `course.yaml`.
- **A callout.** In a markdown page, put `{.important}` on the line right under a paragraph to show it as a callout. `{.note}`, `{.caution}` and `{.warning}` work too. The text above the home page schedule is in `content/_index.md`.
- **A staff member.** Add them to `data/<term>/staff.yaml` and put their photo in `assets/images/staff/`.
- **A demo.** Run `pixi run new-demo head-direction`, then edit `content/demos/head-direction/index.md` and `demo.ts`. Add `demo: head-direction` to the class day in `calendar.yaml` that uses it.
- **A notebook.** Edit it with `pixi run lab`, and clear its outputs before committing. Add `notebook: <name>` to its week in `calendar.yaml`. Add `notebook_due: "YYYY-MM-DD"` to show when it's due, at 11:59 PM that day. While it's being written, also add `notebook_wip: true`, and the Student Lab shows it as WIP with its buttons turned off. The extra credit notebooks all use the same format. Students run the 🔒 cells but can't change them, change settings in the 🎛️ cells, and write in the 🔮 prediction and ✏️ answer cells. The 🔒 Setup cell must be the same in every notebook, and `pixi run check` compares them.

## Emailing announcements

Each new announcement is emailed to the class from Kyle's UCSD Gmail. A Google Apps Script, `scripts/announcements-email.gs`, runs in that account every 30 minutes. It reads the site's `announcements.json` and emails any announcement it hasn't sent yet to the addresses in a roster sheet. The roster stays in Google Drive and never goes in this public repo. Nothing runs on GitHub.

Set it up once a term, after the site with `announcements.json` is live:

1. **Make the roster.** Create a Google Sheet in your UCSD Drive with one student email per row in column A. A header row is fine. Copy the sheet's id from its URL, the long part between `/d/` and `/edit`.
2. **Add the script.** At script.google.com, click **New project** and name it "COGS 177 announcements". Replace everything in `Code.gs` with `scripts/announcements-email.gs`, paste the sheet id into `rosterSheetId`, and save.
3. **Run setup.** Pick `setup` in the toolbar and click **Run**. Google asks for permission to read the sheet, fetch the site and send email as you. Because the script is your own, it warns that the app isn't verified. Click **Advanced**, then go to the project. Setup marks the announcements already on the site as sent, so they don't go out, and starts the 30-minute timer.
4. **Test it.** Run `sendTestToMe` to email the newest announcement to yourself only.

After that, adding an announcement to `announcements.yaml` and pushing to main is all it takes. Students get it within about 30 minutes of the deploy, from your address with each other's addresses hidden. Edit the sheet as students add or drop. `resendNewest` sends the newest announcement again, and `stop` turns the timer off at the end of the term.

## Publishing

- **Every push.** GitHub Actions runs `pixi run check` and the full tests.
- **A push to `main`.** The site is built and deployed to GitHub Pages. The nightly build does the same.
- **One-time setup.** In the repo settings, set Pages ▸ Source to **GitHub Actions**.

## A new term (like Winter 2028)

1. Copy `data/wi27/` to `data/wi28/`, and set `params.term: wi28` in `hugo.yaml`.
2. Update `course.yaml` and `staff.yaml`, change the dates in `calendar.yaml`, and clear `links.yaml`, including the podcast URL, and `announcements.yaml`. Make a new roster sheet, put its id in the Apps Script, and run `setup` again.
3. On a branch, run `pixi update`, `pixi run check` and `pixi run -e test test`, and fix anything that broke.
4. Run `pixi run dev`, click through the site, and push. If the repo has had no commits for 60 days or more, GitHub pauses the nightly build. A new commit starts it again.

Demos and notebooks don't belong to a term, so they carry over as they are.
