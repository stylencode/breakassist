# BreakAssist

A breaking curriculum tracker by BRCO. Dancers follow step-by-step programs, log practice sessions, and unlock the next step. Coaches build programs and follow their dancers. Admins manage everything.

Mobile-first web app you can install to the home screen (PWA). Next.js (App Router, TypeScript, Tailwind) on Vercel, with Firebase Auth (email and Google), Firestore and Storage.

## What's in it

| Area | Routes |
| --- | --- |
| Sign in, create account, reset password | `/signin`, `/signup`, `/reset` |
| Dancer app (tab bar) | `/home`, `/programs`, `/programs/[id]`, `/programs/[id]/steps/[stepId]`, `/moves`, `/moves/[slug]`, `/profile` |
| Join a coach (QR scan or code) | `/profile/coach`, invite link `/join/BRK-XXXX` |
| Coach and admin area (desktop-first) | `/admin`, `/admin/programs`, `/admin/moves`, `/admin/dancers`, `/admin/users` (admin only) |

**Roles.** `dancer`, `coach`, `admin`, stored as a Firebase custom claim (what the security rules check) and mirrored on `users/{uid}.role`. Admins change roles in Admin → Users & roles.

**First admin.** Put your email in `ADMIN_EMAILS`. When that account signs in with Google, or signs up with email and verifies it, the server makes it an admin. (Verification is required for email sign-ups so nobody can claim your address first.)

**Progress.** Each step has a sessions target and an unlock rule (`sessions`, `moves` or `both`). Logging a session runs a Firestore transaction on the server: it writes the log, bumps the count, completes the step when the rule is met, and unlocks the next step (or the step it points to; pointing into another program needs "Allow cross-program unlock"). Dancers mark moves as Learning or Got it on each move page. Progress and logs are written only by the server, so they can't be faked from the browser.

**Coaches.** Each coach gets an invite code like `BRK-4Q7X` with a QR and link. Dancers who join are linked to that coach, who then sees their progress and logs and can assign them a program. Coaches edit only their own programs and moves; admins edit everything.

## Data model (Firestore)

```
users/{uid}                     nickname, email, avatarUrl, role, coachId, coachName, currentProgramId, currentStepId, inviteCode
users/{uid}/stepProgress/{stepId}   programId, status, practiceCount, logCounter, startedAt, completedAt
users/{uid}/practiceLogs/{id}       programId, stepId, stepName, logNumber, confidence (0–4), comment, loggedAt
users/{uid}/moveProgress/{moveId}   status: not_started | learning | got_it
inviteCodes/{code}              coachId, active, createdAt (server only)
programs/{id}                   title, goal, description, coverUrl, difficulty, durationNumber, durationUnit, published, ownerId, ownerName, stepCount
programs/{id}/steps/{stepId}    name, description (practice plan), order, week, focus, difficulty, practiceCountRequired, moveIds[],
                                unlockRule, unlocksProgramId, unlocksStepId, crossProgramUnlock
moves/{slug}                    the columns of data/moves-researched.csv (lists become arrays), plus ownerId
```

Rules: `firestore.rules`, `storage.rules`. Privileged writes live in `src/app/api/**` (Firebase Admin SDK).

## Set up Firebase (one time)

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. **Authentication → Sign-in method:** enable **Email/Password** and **Google**. Under **Settings → Authorized domains**, add your Vercel domain(s).
3. **Firestore Database:** create it in production mode (pick a region near your dancers).
4. **Storage (optional):** needed only for avatar, program cover and move image uploads. New Storage buckets require the Blaze plan. Without it, move images load from their source URLs and uploads show an error.
5. **Project settings → General → Your apps:** add a **Web app**. Copy its config into the `NEXT_PUBLIC_FIREBASE_*` variables.
6. **Project settings → Service accounts → Generate new private key.** From the JSON, copy `project_id`, `client_email` and `private_key` into `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`. Keep the file out of git.
7. Deploy the rules:
   ```bash
   npx firebase login
   npx firebase use --add          # pick your project
   npm run deploy:rules            # Firestore rules
   npm run deploy:storage-rules    # only once Storage is enabled
   ```

## Set up Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, no build settings to change).
2. Add every variable from `.env.example` under **Settings → Environment Variables** (leave `NEXT_PUBLIC_USE_EMULATORS` unset). Set `NEXT_PUBLIC_APP_URL` to the production URL; it goes into invite links and QR codes. For `FIREBASE_PRIVATE_KEY`, paste the key including the `-----BEGIN…` lines.
3. Deploy, then add the Vercel domain to Firebase Auth's authorized domains (step 2 above).

## Seed content

```bash
cp .env.example .env.local      # fill in the values
npm install

# 74 moves from data/moves-researched.csv. Keeps the thebreaks.org image URLs…
npm run seed:moves
# …or uploads your local copies (<slug>.gif / .jpg) to Storage instead:
npm run seed:moves -- --media-dir ~/development/breakassist-assets/moves

# Optional starter programs (Breaking 101 and 201) owned by an existing account:
npm run seed:demo -- --owner you@example.com
```

Admins can also re-import the CSV from Admin → Moves → Import CSV (upserts by slug).

## Develop locally

Everything runs against the Firebase emulators (needs Java 21+), no cloud project needed:

```bash
# .env.local
NEXT_PUBLIC_USE_EMULATORS=true
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-breakassist
ADMIN_EMAILS=you@example.com

npm run emulators               # terminal 1 (Emulator UI at http://127.0.0.1:4000)
npm run seed:moves              # terminal 2
npm run dev                     # http://localhost:3000
```

In the emulator, email verification links show up in the Emulator UI; Google sign-in shows a fake account picker.

## Tests

```bash
npm test             # progress/unlock logic, streaks, invite codes, CSV parsing
npm run test:rules   # Firestore security rules against the emulator
npm run lint         # type check
```

## Not built yet

- Messages and written feedback from coach to dancer (the buttons in the design).
- Push notifications.
- Changing the sign-in email from Profile.

Move images are from The Breaks (thebreaks.org), CC BY 4.0. The credit line is shown with each image.

© BRCO
