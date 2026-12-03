# architg1.github.io

Personal site of Archit Gupta. Design and code adapted from
[Daan van der Weijden's site](https://github.com/daanvdweijden/daanvdweijden.github.io).
Built with Astro and deployed to GitHub Pages by `.github/workflows/deploy.yml`
(on every push to `main`).

```bash
npm install
npm run dev   # http://localhost:4321
```

## Where the content lives

| What | File |
| --- | --- |
| Name, role, links | `src/site.config.ts` |
| Homepage text | `src/pages/index.astro` |
| Publications | `src/content/publications/*.md` (one file per paper, see the README there) |
| CV | `src/data/resume.json` and the PDF in `public/cv/` |
| Notes (blog) | Your Substack. After publishing a post, run `npm run notes` (saves the feed to `src/data/substack.xml`), commit and push |
| Books | Goodreads → My Books → Import and export → Export Library. Then `npm run books` (reads the newest export in ~/Downloads, writes `src/data/books.json`), commit and push |

Paper thumbnails: drop the PDF in `public/papers/`, set `file:` in the paper's
frontmatter, then `pip install -r requirements.txt && npm run thumbs`.
