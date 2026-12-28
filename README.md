# Jotdesk

A personal desk for notes and to-do lists. Each note opens in its own floating window, and everything saves to Supabase as you type.

React 19, Vite, JavaScript, Tailwind CSS 4, Lucide, TipTap (rich text) and Supabase (sign-in and database).

## Set it up

You need Node.js 22.12 or newer, plus free Supabase, GitHub and Vercel accounts.

### 1. Install dependencies

```bash
npm install
```

### 2. Create the Supabase project

Go to [supabase.com/dashboard](https://supabase.com/dashboard), choose **New project**, pick a region near you and wait for it to finish.

### 3. Create the tables

In the project, open **SQL Editor**, start a new query, paste all of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates the tables, indexes, timestamps and Row Level Security policies. Running it again after an app update safely applies schema additions, such as notes on to-do bullets.

### 4. Set the environment variables

```bash
cp .env.example .env.local
```

In Supabase, click **Connect** at the top of the project and copy two values into `.env.local`:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://your-project-ref.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The publishable key, `sb_publishable_...` |

Never use a secret key (`sb_secret_...` or `service_role`). Everything starting with `VITE_` is visible in the browser. The app refuses to start if it finds a secret key.

### 5. Run it locally

First, in Supabase under **Authentication > URL Configuration**, set **Site URL** to `http://localhost:5173`. Confirmation and reset emails link there.

```bash
npm run dev
```

Open http://localhost:5173, choose **Create an account**, and confirm from the email Supabase sends you.

**Then close the door behind you:** in Supabase under **Authentication > Sign In / Providers**, turn off **Allow new users to sign up**. Your account keeps working and nobody else can create one. Turn it back on if you want more users later. Each person only ever sees their own notes.

### 6. Push to GitHub

Create an empty repository on GitHub, then:

```bash
git init
git add .
git commit -m "Jotdesk"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/jotdesk.git
git push -u origin main
```

`.env.local` is in `.gitignore`, so your keys stay out of the repository.

### 7. Deploy on Vercel

1. At [vercel.com/new](https://vercel.com/new), import the repository. Vercel detects Vite, so leave the build settings alone.
2. Under **Environment Variables**, add the same two variables from step 4.
3. Click **Deploy**.
4. Back in Supabase under **Authentication > URL Configuration**, change **Site URL** to your Vercel address and add `http://localhost:5173` under **Redirect URLs**.

Every push to `main` now redeploys. If you change an environment variable in Vercel, redeploy for it to take effect.

## Good to know

- **Free Supabase projects pause after about a week without activity.** Supabase emails you first, and your data is kept. Resume the project from its dashboard.
- **Saving.** Edits are sent about 0.7 seconds after you stop typing. Until Supabase confirms, a copy stays in the browser, so a refresh, crash or lost connection doesn't drop it. It retries on its own.
- **Two devices.** Changes from another device appear when you return to the tab. If unsaved work clashes with a newer version, both are kept and yours becomes a "recovered copy".
- **Keyboard.** Ctrl/Cmd+K searches. With a window's title bar focused, arrow keys move it and Shift+arrow keys resize it. Double-click the title bar to maximize.
- **Remembered per browser:** theme, layout, sort order and window positions. Notes are always in Supabase.

## Where things are

```
supabase/schema.sql        Tables, triggers and security policies
src/
  App.jsx                  Setup check and sign-in gate
  index.css                Colors, dark theme and rich text styles
  pages/
    Dashboard.jsx          Main screen: sections, search, sorting, dialogs
    SignIn.jsx             Sign in, sign up, password reset
  components/
    WindowLayer.jsx        Open windows and the dock of minimized ones
    FloatingNoteWindow.jsx Dragging, resizing, title bar
    NoteEditor.jsx         Title, dates and labels, then one of:
      TodoEditor.jsx
      RichTextEditor.jsx
    NoteCard.jsx, NoteGrid.jsx, NoteMenu.jsx, Sidebar.jsx, Header.jsx, ...
  hooks/
    useNotes.js            All note data and every action on it
    useWindows.js          Which windows are open, and where
    useAuth.js, useTheme.js, useElementSize.js
  lib/
    syncQueue.js           Autosave: debounce, retry, unsaved-edit backup
    changes.js             Merging edits
    notesApi.js            Every Supabase query
    supabase.js            Client and key checks
  utils/helpers.js
```

To rename the app, change `Logo.jsx`, the title in `index.html` and `public/favicon.svg`. To change note colors, edit the `--note-*` values in `src/index.css`.

## If something goes wrong

| You see | Do this |
| --- | --- |
| "Connect Supabase to start" | Set both environment variables, then restart `npm run dev` or redeploy. |
| "The database tables are missing" | Run `supabase/schema.sql` (step 3). |
| "Email not confirmed" | Open the link in the confirmation email first. |
| An email link opens the wrong address | Fix **Site URL** in Supabase (steps 5 and 7). |
| "Not saved · Retry" | Check your connection and that the Supabase project isn't paused. Your edits are safe in this browser. |
