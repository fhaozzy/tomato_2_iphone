# Deploy to Vercel

## 1) First-time login
1. Install Vercel CLI: `npm i -g vercel`
2. Login: `vercel login`

## 2) Create preview deployment
1. In project root (`D:\tomato_2_iphone`) run: `vercel`
2. Answer prompts:
   - Set up and deploy: `Y`
   - Scope: choose your account/team
   - Link to existing project: `N` (first time)
   - Project name: `tomatodango` (or your preferred name)
   - Directory: `.` (current folder)
   - Override settings: `N` (Vite defaults work)

After completion, Vercel returns a preview URL.

## 3) Production deployment
1. Run: `vercel --prod`
2. Open the returned production URL on iPhone Safari.
3. Add to Home Screen and verify PWA install flow.

## 4) Build settings (if prompted in dashboard)
- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

## 5) Post-deploy verification
1. Confirm `manifest.webmanifest` loads.
2. Confirm service worker registers.
3. Confirm offline reopen works after one online visit.
4. Confirm long-press pause/exit and settlement flow on iPhone.
