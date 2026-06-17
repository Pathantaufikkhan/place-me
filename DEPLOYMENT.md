# Deploying PlaceMe to Vercel

Follow these steps to deploy your placement portal to production using Vercel (free tier).

---

## Prerequisites

- GitHub account (free): https://github.com
- Vercel account (free): https://vercel.com
- Your Supabase project already set up (see SETUP.md)

---

## Step 1 — Push to GitHub

1. Create a new GitHub repository:
   - Go to https://github.com/new
   - Name: `placeme-mca`
   - Visibility: **Private** (recommended)
   - Click **"Create repository"**

2. Push your code:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: PlaceMe MCA Project"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/placeme-mca.git
   git push -u origin main
   ```

---

## Step 2 — Connect to Vercel

1. Go to https://vercel.com and sign in with GitHub
2. Click **"Add New Project"**
3. Find your `placeme-mca` repository and click **"Import"**
4. Vercel will auto-detect Next.js settings — don't change anything
5. **Do NOT click Deploy yet** — you need to add environment variables first

---

## Step 3 — Add Environment Variables on Vercel

In the "Configure Project" screen, scroll to **"Environment Variables"** and add:

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service_role key |

> Get these from: Supabase Dashboard → Settings → API

---

## Step 4 — Deploy

Click **"Deploy"**. Vercel will:
1. Install dependencies
2. Build the Next.js application
3. Deploy to a live URL like `https://placeme-mca.vercel.app`

Build typically takes 1-3 minutes.

---

## Step 5 — Configure Supabase for Production

### Add Your Vercel URL to Supabase Auth

1. In Supabase: **Authentication → URL Configuration**
2. Set **"Site URL"** to your Vercel URL (e.g., `https://placeme-mca.vercel.app`)
3. Add to **"Redirect URLs"**:
   ```
   https://placeme-mca.vercel.app/**
   ```
4. Click **"Save"**

---

## Step 6 — Test Production Deployment

1. Open your Vercel URL in a browser
2. Try registering a new student account
3. Try logging in as admin
4. Test the job listing and application flow

---

## Updating the Deployment

After making code changes, just push to GitHub:

```bash
git add .
git commit -m "Your change description"
git push
```

Vercel automatically redeploys on every push to `main` branch.

---

## Custom Domain (Optional)

1. In Vercel project: **Settings → Domains**
2. Add your domain (e.g., `placeme.yourdomain.com`)
3. Follow Vercel's DNS configuration instructions

---

## Environment Variables Reference

```env
# Required for browser (public - safe to expose)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# Required for server only (never expose to browser)
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

---

## Build Commands Reference

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start development server (localhost:3000) |
| `npm run build` | Build for production (run this to check for errors) |
| `npm run start` | Start production server locally |
| `npm run lint` | Check code for errors |

---

## Free Tier Limits

| Service | Free Limit |
|---------|-----------|
| Vercel | 100GB bandwidth/month, unlimited projects |
| Supabase | 500MB database, 1GB storage, 50,000 MAU |

More than enough for a college placement project! 🎉
