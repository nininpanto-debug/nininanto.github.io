# Casting Director Area — Privacy & Migration Plan

## Goal

Provide casting directors with a discreet, professional pathway to Ninin Anto's full casting dossier and PDF **without falsely treating a public GitHub Pages URL or client-side JavaScript password as secure**.

- **Current Phase (Option B):** Public-safe casting introduction + verified private dossier request (pre-filled WhatsApp review flow with configurable contact number + email option).
- **Future Upgrade Path:** Edge-protected private portal at `casting.nininanto.site` powered by **Cloudflare Access** (email one-time PIN allowlist, zero shared passwords, per-user instant revocation) or Cloudflare Workers + private R2 storage.

---

## 1. Current Public Exposure Audit

GitHub Pages is a **public static file host**. Any file committed to a public repository or served via GitHub Pages is publicly downloadable.

| Exposed Item | Current Files | First Recorded Commit |
| --- | --- | --- |
| Full legal surname (`Pazheparambil`), age/screen age, height (`172 cm`), weight (`76.8 kg`), full headshot grid | `pages/casting-profile.html` | `84b9de3` |
| Casting PDF (`ninin-anto-portfolio.pdf`, 1,351.5 KB) | `assets/documents/ninin-anto-portfolio.pdf` (linked from `pages/acting-direction.html` & `pages/casting-profile.html`) | `84b9de3` |
| Phone / WhatsApp (`+91 62387 51326`) | `pages/casting-profile.html` (3×), `pages/acting-direction.html` (3×), `pages/life-mirror.html` (1×) | `84b9de3` & later |
| Emails (`nininpanto@gmail.com`, `lifenmirror@gmail.com`) | `index.html`, `pages/acting-direction.html`, `pages/casting-profile.html`, `pages/life-mirror.html` | Initial & later |

> **Hold in Effect (Stage 1):** `assets/documents/ninin-anto-portfolio.pdf` has **NOT** been modified, moved, or deleted because a separate private backup outside GitHub has not yet been confirmed.

---

## 2. Step-by-Step Option B Migration *(To Execute After Backup Confirmation)*

1. **Confirm Private Backup (Owner Action):**
   - Download and verify a master copy of `assets/documents/ninin-anto-portfolio.pdf` and all private casting details into private storage (e.g., restricted Google Drive folder set to *Restricted — specific people only*, or a private Git repository / encrypted backup).
2. **Stage 3 — Public-Safe Casting Introduction:**
   - Replace public `pages/casting-profile.html` content with **public-safe professional info only**:
     - Stage name (`Ninin Anto`), actor/director positioning, general base (`Kerala, India`), languages (`Malayalam · English · Hindi · Tamil · French`), general availability scope, and public credits.
     - Remove legal surname, exact weight/height/physical sheet, direct PDF download links, and sensitive personal details from the public HTML page.
   - Present a clean **Request Private Casting Dossier** form using `universe/inquiry-modal.js` (review-before-send WhatsApp message reading from `contact.publicWhatsApp`, plus email/copy fallback).
   - Manually verify casting director identity before sharing a **restricted, view-only, expiring Google Drive link** (or password-protected PDF / unlisted Vimeo showreel).
3. **Remove PDF From Future Branch HEAD (Only After Backup Confirmation):**
   - Remove `assets/documents/ninin-anto-portfolio.pdf` and links to it on a future PR branch so future deployments no longer publish it.

---

## 3. Git History Exposure Consideration

Deleting a file in a normal Pull Request removes it **from the live website going forward**, **NOT** from earlier public Git commits such as `84b9de3`.

Two explicit options (neither will ever be performed without written owner approval):

- **Option 1 — Full History Scrub (High privacy, disruptive):**
  - After backup confirmation, rewrite history with `git filter-repo` to purge `assets/documents/ninin-anto-portfolio.pdf` and sensitive revisions of `pages/casting-profile.html`, force-push `main`, and request GitHub cache expiration via Support.
  - Note: Any clones/forks/search caches created before the scrub may still hold old copies; rotating sensitive personal contact channels is strongly advised if strict secrecy is required.
- **Option 2 — Forward Removal + Dedicated Channels (Low disruption):**
  - Remove sensitive files from HEAD via normal PR and reserve a dedicated Casting-only email / WhatsApp Business number for public requests.

---

## 4. Future Upgrade Path — Cloudflare Access (`casting.nininanto.site`)

`universe/worlds-registry.json` already reserves a `castingPortal` configuration object:

```json
"castingPortal": {
  "mode": "request",
  "publicIntroUrl": "pages/casting-profile.html",
  "externalProtectedUrl": null,
  "provider": "option-b-verified-request",
  "futureUpgrade": "cloudflare-access"
}
```

When ready to upgrade:

1. Store the full private casting HTML/assets/PDF in a **separate private repository or Cloudflare R2 bucket** (never inside the public GitHub Pages repo).
2. Route subdomain `casting.nininanto.site` through **Cloudflare Pages / Workers** protected by **Cloudflare Access** (email one-time PIN allowlist; free tier covers up to 50 users, zero shared passwords, audit logs, instant per-director revocation).
3. Keep `nininanto.site` running untouched on GitHub Pages.
4. Flip `castingPortal.mode` to `"external-protected"` and set `externalProtectedUrl` to `"https://casting.nininanto.site"` inside `universe/worlds-registry.json`—zero layout rewrite needed.

---

## 5. WhatsApp Contact Configuration Note

Because `https://wa.me/<number>?text=...` URLs open directly from the visitor's browser, any number configured in `contact.publicWhatsApp` is publicly visible in the site's client-side config.

- Current approved public value: `+916238751326` (stored solely in `universe/worlds-registry.json` under `contact.publicWhatsApp`, easy to swap to a dedicated WhatsApp Business number at any time).
