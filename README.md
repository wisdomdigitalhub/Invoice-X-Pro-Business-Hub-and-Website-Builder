# Invoice X Pro Business Hub & Website Builder — Phase 1

A separate, browser-native GitHub Pages app with Firebase Authentication and a dedicated Cloudflare Worker API. No Node.js, npm, build step, or local server is required.

## Included in this Phase 1 package
- Responsive sign-in and registration UI.
- Firebase email/password authentication, email verification and password reset.
- Authenticated workspace shell.
- Create/list business workspaces (draft status).
- Dedicated Cloudflare Worker API with Firebase ID-token verification and server-side Firestore access.
- Firestore rules snippet that denies direct client access to Business Hub private collections.
- PWA manifest and static-only service-worker cache. Authenticated API responses are never cached.

## Important: configure before deployment
This is a Phase 1 foundation, not the complete marketplace or website builder. It does not yet include publishing moderation, staff invitations/permissions, subscriptions, bank receipt verification, reviews, orders, drag-and-drop editing, custom domains, or the embedded Invoice X Pro admin module.

### 1. Firebase configuration
The project is set to the existing Firebase project `invoice-x-pro-technology-rrm`.
1. Open `js/firebase.js`.
2. Copy the existing **web app config** values from your Invoice X Pro Firebase setup into the placeholders. These are browser configuration values, not service-account credentials.
3. In Firebase Authentication, enable Email/Password.
4. Add your Business Hub GitHub Pages origin to Firebase Authentication → Settings → Authorized domains.
5. Confirm the Firebase project has Firestore enabled.

Do not paste a service-account JSON or private key into any frontend file.

### 2. Deploy the API Worker
1. Create a new Cloudflare Worker named `invoice-x-pro-business-hub-api`.
2. Upload `worker/src/index.js` as the Worker source (or create a Worker project in the Cloudflare dashboard and paste the source).
3. Set Worker variables:
   - `FIREBASE_PROJECT_ID` = `invoice-x-pro-technology-rrm`
   - `ALLOWED_ORIGINS` = exact GitHub Pages origin, e.g. `https://YOUR-USERNAME.github.io` (no path; comma-separate additional exact origins).
4. Add Worker secrets:
   - `FIREBASE_API_KEY` = Firebase web API key for the same project.
   - `GOOGLE_SERVICE_ACCOUNT_JSON` = service-account JSON for a service identity with only the Firestore permissions needed by this API. Keep it secret.
5. Deploy and test `/health`. It should return JSON with `ok: true`.
6. In `js/config.js`, replace the Worker URL placeholder with the deployed HTTPS Worker URL.

For a GitHub Pages project site, the app path includes the repository name, but the CORS origin is only `https://YOUR-USERNAME.github.io`.

### 3. Firestore security
Review `firestore.rules`. Merge the Business Hub deny rules into your existing Firestore rules without replacing or deleting the existing Invoice X Pro rules. Deploy the merged rules. The Worker uses server-side credentials and is not constrained by client security rules, so its service account must be tightly scoped and the API must enforce tenant permissions.

### 4. GitHub Pages
1. Create a separate repository: `invoice-x-pro-business-hub`.
2. Upload the contents of this folder to the repository root (not the enclosing folder).
3. In GitHub → Settings → Pages, deploy from the `main` branch and `/ (root)`.
4. Wait for the Pages URL, then add its origin to Firebase Authorized domains and Worker `ALLOWED_ORIGINS`.
5. Open the deployed URL and test registration, email verification, sign-in, sign-out, and business creation.

## Data isolation model
- Firebase Auth UID is the person identity.
- `businessHubUsers/{uid}` is the Business Hub profile.
- `businessHubBusinesses/{businessId}` is the independent business record.
- `businessHubUsers/{uid}/businessMemberships/{businessId}` is the owner's membership/workspace index.
- Future staff memberships must be separately authorized by the Worker for every business ID.
- A client-provided business ID or role is never sufficient authorization.

## Known Phase 1 limitations / next implementation stage
- The current list endpoint reads the membership subcollection using the Firestore REST document listing endpoint. Confirm it works in your Firebase project and service account.
- Business creation writes a business record and owner membership as two REST operations; Phase 1 does not yet use a Firestore transaction. Add idempotency/transactional handling before public production launch.
- Admin routes are intentionally not exposed yet. Platform-admin access must be granted and checked server-side, not from a browser flag.
- The frontend intentionally uses the same Firebase project but a named Firebase app instance to avoid clashing with the existing Invoice X Pro app if embedded later.
- `service-worker.js` caches only same-origin static GET assets and skips API paths. Do not add private API responses to its cache.

## Security checklist before live customer onboarding
- Use a dedicated service account; do not reuse broad owner credentials.
- Restrict CORS to the exact production origin(s).
- Enable Firebase email verification and authorized domains.
- Add App Check / abuse controls and rate limiting before open public launch.
- Add audit events and server-side validation for every future mutation.
- Have the Firestore rules reviewed and merge them with existing rules carefully.
