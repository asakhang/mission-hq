# 0001: A PWA on GitHub Pages

- Status: accepted
- Date: 22 Oct 2026

## Context
Asa wants one app on his Android phone for all projects, tailored to him, built properly. He is not a developer and
works mostly from his phone. Kamernet Live already proves the pattern: a static site on GitHub Pages, a passcode,
Supabase edge functions, and browser push.

## Decision
Build Mission HQ as a Progressive Web App (Vite + React + TypeScript) in the public repo `asakhang/mission-hq`,
deployed to GitHub Pages by GitHub Actions on every push to `main`.

## Options considered
- **Native Android app (Kotlin / React Native):** real app-store app, but needs Play Console sign-up and fees, builds
  and signing, and slower updates. Overkill for one user.
- **PWA on GitHub Pages (chosen):** free, installs from Chrome ("Install app"), push notifications work on Android,
  updates the moment a PR merges, same setup as Kamernet Live.
- **PWA on Cloudflare Pages / Vercel:** allows a private repo for free, but needs a new account sign-up.

## Consequences
- The repo is public, so it must never contain secrets or personal data. All data stays behind the passcode on the
  server. If Asa wants the code private: GitHub Pro (~$4/month) or Cloudflare Pages.
- iPhone support would be weaker (push only for installed PWAs on iOS 16.4+), which is fine: Asa uses Android.
- Kamernet Live lives on the same origin (`asakhang.github.io`), so both apps can share VAPID push keys.
