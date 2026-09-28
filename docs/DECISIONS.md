# Decisions

Small choices made where a task was unclear. Each entry: task, decision, reason.

- **T1.1** Added `src/app/page.tsx` that redirects `/` to `/dashboard`. The default create-next-app
  home page was removed, and without this `/` would be a 404.
- **T1.1** Page/layout props are typed by hand (`params: Promise<{ projectId: string }>`) instead of the
  generated `PageProps`/`LayoutProps` helpers, because those only exist after `next dev`/`next build`
  generates types, and we only run `tsc` while building.
- **T1.1** `.gitignore` ignores `/workspace/` (runtime agent files per project) and un-ignores `.env.example`.
- **T1.1** `.gitignore` excludes `docs/*.pdf` (one is 228 MB, over GitHub's 100 MB file limit) and
  `.claude/settings.local.json` (personal permission settings).
- **T1.3** `shadcn init` (radix base, neutral colors) added its own dependencies: `radix-ui`,
  `class-variance-authority`, `cn` (shadcn's class merger, replaces clsx + tailwind-merge),
  `tw-animate-css`, `shadcn` (for its Tailwind CSS file) and `lucide-react`. These count as
  "shadcn/ui + its radix deps". The generated `.dark` CSS variables are left as generated; there is no toggle.
