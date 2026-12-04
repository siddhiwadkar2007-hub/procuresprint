# ProcureSprint — Online Production Deployment Guide

This guide documents how ProcureSprint is prepared for cloud deployment with a single public HTTPS URL, an online MySQL database, and database-backed persistent file uploads (`uploaded_files`).

## Architecture Summary

- **Frontend:** React 18 + Vite (`frontend/`) — built into static assets (`frontend/dist`) and served directly by Express in production so there are no CORS or mixed-origin issues across desktop and mobile devices.
- **Backend:** Node.js + Express (`backend/`) — handles `/api/*` endpoints, `/uploads/*` file downloads, and SPA routing (`*`).
- **Database:** MySQL (`mysql2/promise`) with TLS (`DB_SSL=true` or `DATABASE_URL`). Schema and non-destructive migrations run automatically via `backend/src/database/initDb.js` on server boot.
- **Persistent Uploads:** Uploaded milestone evidence attachments are persisted in the MySQL `uploaded_files` (`LONGBLOB`) table and served at `/uploads/:filename` (with local filesystem fallback during local dev). Files survive container restarts and redeployments.

---

## Step 1: Push Project to GitHub

1. Create a **new repository** on GitHub (for example, `procuresprint`). Keep it **Private** or **Public** as you prefer (never commit `.env` or `_local_backup/` — both are excluded in `.gitignore`).
2. From `d:\xampp\htdocs\ProcureSpirint`, connect your GitHub repository and push:

```bash
git remote add origin https://github.com/<YOUR-GITHUB-USERNAME>/procuresprint.git
git push -u origin main
```

---

## Step 2: Create an Online MySQL Database

Choose a free managed MySQL provider (for example **Aiven for MySQL** free tier, **TiDB Cloud Serverless**, or **Railway MySQL**):

1. Create a MySQL database service.
2. Copy the database credentials:
   - `DB_HOST`
   - `DB_PORT` (e.g. `3306` or provider port)
   - `DB_USER`
   - `DB_PASSWORD`
   - `DB_NAME` (e.g. `defaultdb` or `procuresprint_db`)
   - Set `DB_SSL=true` (required by almost all cloud MySQL providers).

*(Alternative: set a single `DATABASE_URL=mysql://user:password@host:port/dbname?ssl-mode=REQUIRED` variable.)*

---

## Step 3: Deploy on Render (Single Public HTTPS URL)

This repository includes `render.yaml` for automatic configuration:

1. Sign in to [Render](https://render.com) with your GitHub account.
2. Click **New +** -> **Blueprint** (or **Web Service**), connect your `procuresprint` GitHub repository, and approve access.
3. If creating manually as a Web Service:
   - **Runtime:** `Node`
   - **Build Command:** `npm install --prefix backend && npm install --include=dev --prefix frontend && npm run build --prefix frontend`
   - **Start Command:** `node backend/src/server.js`
   - **Health Check Path:** `/api/health`
4. Add Environment Variables in Render (**Environment** tab):
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = *(long random string, auto-generated in `render.yaml`)*
   - `JWT_EXPIRES_IN` = `7d`
   - `DB_SSL` = `true`
   - `DB_HOST` = *(your cloud MySQL host)*
   - `DB_PORT` = *(your cloud MySQL port)*
   - `DB_USER` = *(your cloud MySQL username)*
   - `DB_PASSWORD` = *(your cloud MySQL password)*
   - `DB_NAME` = *(your cloud MySQL database name)*
   - `FRONTEND_URL` = *(your Render HTTPS URL, e.g. `https://procuresprint.onrender.com`)*
5. Click **Deploy**. On startup, `server.js` automatically runs `ensureDatabaseReady()`, creates all 20 tables (including `uploaded_files`), and seeds the 8 demo accounts (`admin`, `government`, `expert`, `startup1`..`startup5`) and demo challenges if the database is empty.
