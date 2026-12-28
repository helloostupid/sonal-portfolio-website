# Sonal Gholap, portfolio

React, Three.js, GSAP and Motion. Everything lives in `frontend/`.

## Run it

You need Node 22 or newer and Yarn 1 (`npm install -g yarn`).

```bash
cd frontend
yarn install
yarn dev
```

Open the address it prints, usually http://localhost:5173/sonal-portfolio-website/

## Change the words

All text, links, ratings and marks are in `frontend/src/data/portfolioData.ts`. Search that file for `REPLACE` to find links that still need the real URL.

## Put it live

Pushing to `main` builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`). Pushing any other branch does not.

Two sites go live together:

- this one, at https://helloostupid.github.io/sonal-portfolio-website/
- the previous one, built from the `old-portfolio` branch, at https://helloostupid.github.io/sonal-portfolio-website/old/
