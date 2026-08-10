# RUNGRY

RUNGRY is a desktop-first treadmill workout calculator. Provide any two of
distance, duration, or pace to derive the complete workout and estimate gross
and active calories with the ACSM walking or running workload equations.

## Local development

Requirements: Node.js 22.13 or newer and pnpm.

```bash
pnpm install
pnpm dev
```

Create a production build with `pnpm build` and run the rendered-output checks
with `pnpm test`.

## Deployment

RUNGRY is configured as a Cloudflare Worker. After connecting the private
GitHub repository to Cloudflare Workers Builds, use:

- Build command: `pnpm build`
- Deploy command: `pnpm exec wrangler deploy`
- Production branch: `main`

The deployed calculator is public, while its GitHub source repository can
remain private.

## Calculation defaults

- Body weight: 146 lb
- Treadmill grade: 0%
- Distance unit: kilometres
- Calorie result: gross calories, with active calories shown separately

Height, age, sex, and body-fat percentage are not inputs to the core ACSM
workload calculation.
