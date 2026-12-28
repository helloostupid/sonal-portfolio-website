# Notes for Claude Code

Sonal's portfolio. The design was chosen from four directions: "Plot of a bow" (maths curves on graph paper), with abacus beads worked in.

## Look
- Colours are in `frontend/src/index.css`: ink `#45052a`, sun `#ffd530`, pink `#ff5ca8`, hot `#d80a66`, blush `#ffe3ee`. No other hues.
- Type: Fraunces (`font-display`) for headings, Outfit for text, chosen by Sonal from six options, STIX Two Text italic only for formulas through the `formula` utility, kept small and muted.
- The name is Fraunces italic; the "I enjoy" quote is Outfit light on purpose, so the two never match. A sine wave edge (`WaveEdge`) separates them.
- The resume is `public/Sonal-Gholap-Resume.pdf`, linked from the hero, the small-screen menu and Contact.
- The hero stays sparse: links, bow, one sentence, a small formula, the name. Do not add to it.
- The abacus has one small caption centred under the frame: "The abacus reads 1900", with the number in pink Fraunces.
- In Projects the rod is slanted on laptops and lies across the top below 1024px, where swiping it also changes project.
- In Work, clicking a peak or its label opens that job. Peaks not reached yet are low hills, and a peak stays up once reached.
- `ProjectList` drives the project text from scroll with transforms and clip-path. Do not go back to animating `height: auto`.
- Education is three bead tabs named Graduation, HSC and SSC (Sonal's own terms), each with full details on click.
- `Pause` is a calm white band between Work and Projects, because stripes straight into yellow was too much. Keep it quiet.
- Backgrounds are always graph paper (`graph-*`) or ruled lines (`ruled`). Sections meet in hard edges, no gradients.
- Sonal likes Barbie, Hello Kitty, maths and the abacus. Keep that as mood (bows, gloss, pink) and never use the actual characters or logos.
- Copy: plain and personal, never braggy. Sonal prefers no comma before "and" in lists.
- Headings are plain ("Where I’ve worked", "Projects", "A few wins"). Avoid the clever "thing, twist" pattern.
- Headings are sentence case, with no small label above them.

## Structure (inside `frontend/`)
- `src/data/portfolioData.ts`: all content.
- `src/three/stage.ts`: base class for every 3D scene. Handles resize, pointer, visibility, resolution and reduced motion.
- `src/three/*Stage.ts`: `BowStage` (hero), `AbacusStage` (ratings), `GraphStage` (work), `RodStage` (projects). `useStage` prepares them one at a time while the page is idle, so nothing compiles mid-scroll.
- `src/hooks/useStage.ts` mounts a scene; `useScrollProgress.ts` feeds it 0..1 from GSAP ScrollTrigger.
- `src/components/portfolio/`: one file per section. `BeadNav` is the abacus rod on large screens and a hamburger on small ones.

## Rules that keep it smooth
- Animate only transform and opacity in the DOM. Never set React state per frame; write to refs instead.
- One clock: Lenis, ScrollTrigger and the 3D scenes all run on `gsap.ticker`. Do not add another `requestAnimationFrame` loop.
- Keep motion quick: 0.2 to 0.3s for interface changes, about 1s at most for drawn or springy moments. Sonal found slower versions sluggish.
- Pinned sections use a tall section with a `sticky` child, not ScrollTrigger's `pin`.
- `useStacked()` turns pinned sections into normal content for reduced motion and very short screens. Keep both paths working.
- `short:` is a Tailwind variant for windows up to 880px high. Check 1366x640, 1366x768, 390x844 and 375x667 after layout changes.

## Check before finishing
`cd frontend && yarn build`

## Deploy
`.github/workflows/deploy.yml` publishes `main` at the root and the `old-portfolio` branch under `/old/`. Keep `old-portfolio`: the deploy fails without it.

## Open items
- SQLchemy links to the GitHub profile until its repo is ready (marked `REPLACE`). The tax law project links to its paper only.
- `src/components/ui/` is unused starter code from the original template.
