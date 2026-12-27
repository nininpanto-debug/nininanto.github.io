# Verified Content Register — The World of Ninin Anto

This register is the **strict truth gate** for all copy published on the central **About Ninin Anto** landing page and across future worlds.

## Publication Rule

- **Verified and approved:** May be displayed publicly as factual statements.
- **Awaiting confirmation:** Must **not** be published as confirmed fact until explicitly approved by Ninin Anto.
- **NOT approved / Removed:** Must **not** appear in Stage 2 public output (HTML, footer, JSON-LD, registry).
- **Future ambition / in development:** May be referenced **only** as upcoming, planned, or in development — never as completed work.

---

## 1. Content & Claims Register

| Category | Claim / Item | Status | Published on Stage 2 About Page? | Notes |
| --- | --- | --- | --- | --- |
| Identity | Name: Ninin Anto | **Verified and approved** | Yes | Public brand name |
| Tagline | "One Person. Infinite Worlds. Unlimited Possibilities." | **Verified and approved** | Yes | Central universe tagline |
| Portraits | `assets/images/about.jpg` & `assets/images/hero.jpg` (WebP derivatives) | **Verified and approved** | Yes | Real untouched photographs; zero AI replacements |
| Public WhatsApp | `+916238751326` | **Verified and approved** | Yes (via Review-Before-Send modal) | Configured in `universe/worlds-registry.json` |
| Public Email | `nininpanto@gmail.com` | **Verified and approved** | Yes (footer & inquiry fallback) | Explicitly approved |
| Instagram | `@actor_ninin` | **Verified and approved** | Yes (footer & JSON-LD `sameAs`) | Explicitly approved |
| Instagram | `@life_and_mirror` | **NOT approved** | **No — removed** | Removed from homepage footer, JSON-LD `sameAs`, `worlds-registry.json`, and `pages/acting-direction.html`. Still present inside unrefactored Stage 3 `pages/life-mirror.html:402-406` (flagged for Stage 3 decision). |
| Languages | Malayalam, English, Hindi, Tamil, Kannada, French, Bengali | **Verified and approved** | Yes (`#ledger` Snapshot & `acting-direction.html`) | Confirmed as clean labels; no proficiency levels claimed |
| Professional Roles | Entrepreneur, Business Consultant, Life Coach | **Verified and approved** | Yes (`#ledger` Snapshot) | Explicitly confirmed and approved |
| Creative Identities | Actor, Director, Influencer, Content Creator | **Verified and approved** | Yes (`#ledger` Snapshot) | Explicitly confirmed and approved |
| Roles | Filmmaker, Acting Coach / Trainer | **Awaiting confirmation / Withheld** | **No — removed** | Not used on `index.html`; coach/trainer/actor-development wording replaced with content-sharing/insights phrasing on `acting-direction.html` & `casting-profile.html` (`Life Coach` remains approved under Professional Roles) |
| Age | Age `32` (as of 27 December 2026) | **Verified and approved** | Yes (`casting-profile.html`) | Confirmed from DOB `3 June 1994`; exact DOB kept out of public pages |
| Physical Details | Height `168 cm`, Weight `80 kg`, Hair `Black`, Eyes `Black` | **Verified and approved** | Yes (`casting-profile.html`) | Replaced legacy `172 cm` / `76.8 kg`; explicitly confirmed |
| Screen Age | `28 – 32` | **Awaiting confirmation** | Labelled *Awaiting confirmation* on `casting-profile.html` | Pending separate approval |
| Special Skills | Martial Arts, Drawing, Speaking, Content Sharing | **Awaiting confirmation** | Labelled *Awaiting confirmation* on `casting-profile.html` | Replaced `Training` / `Actor development` wording with neutral `Content Sharing` phrasing; pending separate approval |
| Roots / Location | Kannur (hometown) → Kollam, Kerala, India | **Awaiting confirmation** | Labelled *awaiting confirmation* on acting & casting pages (withheld from About) | Pre-existing in legacy `acting-direction.html` (commit `84b9de3`) and `casting-profile.html`; not altered or invented |
| Education | Hotel management studies | **Verified in personal chapters** | Yes (Chapter 02) | Approved personal story text |
| Origin Story / Setback | School stage drama/mime, college short-film footage loss, return via supporting artist role | **Verified in personal chapters** | Yes (Chapters 01–05 & `acting-direction.html`) | Updated on `acting-direction.html` to remove unsupported claims about other people's motives/intentions; zero invented dates |
| Credit: *Pavitram* | Malayalam TV serial — Police Officer | **Awaiting confirmation** | Labelled *awaiting confirmation* on acting & casting pages (withheld from About) | Pre-existing in legacy `acting-direction.html` (commit `84b9de3`); not modified |
| Credit: Kerala Gov. Election Ad | Lead actor, directed by Binto Stephen | **Awaiting confirmation** | Labelled *awaiting confirmation* on acting & casting pages (withheld from About) | Pre-existing in legacy `acting-direction.html` (commit `84b9de3`); not modified |
| Gowri Lakshmi Studios | *Typing* (Dir.), *Door* (Asst. Dir.) | **Awaiting confirmation** | Labelled *awaiting confirmation* on acting & casting pages (withheld from About) | Pre-existing in legacy `acting-direction.html` (commit `84b9de3`); not modified |
| Project: *Thoofan* | Short film (Story / Script / Dir.) | **Future ambition / in development** | Yes (labelled *in development* / *awaiting confirmation* in legacy lists) | Not presented as completed |
| Book: *This Is Life* | Book referenced in `life-mirror.html` | **Future ambition / in development** | Yes (Writer gateway description) | Never presented as published |
| World: *Writer — The Grand Library* | Interactive library, reader & audiobook world | **Future ambition / in development** | Yes (labeled *In Development*) | Scheduled for Stage 4 |
| World: *Coffee & Frames* | Creative community & upcoming production company | **Future ambition / in development** | Yes (labeled *In Development*) | Zero invented productions, members, or clients |
| World: *Mission 333* | Purpose & collective impact world | **Future ambition / in development** | Yes (Portal Preview only) | Scheduled for Stage 6 |
| Qualifications / Awards | Degrees, licenses, client lists, awards | **Awaiting confirmation** | **No — withheld** | Zero invented credentials or awards; removed unverified "prizes" mention from `acting-direction.html` story |
| Chapter Dates / Years | Specific calendar years | **Awaiting confirmation** | **No — withheld** | Chapters use sequence numbers (`01–05`), not guessed years |

---

## 2. Artwork-Embedded Claims Pending Visual Review *(Unmodified Originals)*

See `stage2-artwork-review.md` for full unaltered images and verbatim transcriptions before any artwork edits:

- **Mission 333 (`06-mission333.png`):** Guinness World Records® `OFFICIAL ATTEMPT` seal, *"333 KM no hands ride"*, *"Stories from Kerala to the World"*
- **You Can Do Business (`04-youcando-business.png`):** *"hospitality consulting"*, *"business guidance"*, decorative book spines
- **Writer (`03-writer.png`):** Unconfirmed book title spine **`BEYOND THE TABLE`**, rendering glitch **`BY NIN||N ANTO`**, `BOOKS / ARTICLES / BLOGS`
- **Legal Advisor (`07-legal-advisor.png`):** Title vs. *"I am not a lawyer"* disclaimer, typos **`BETER`** & **`Registers`**, consulting/document service claims

---

## 3. Expected Direct-URL Behavior (Stage 2 Safeguard Disclosure)

Navigation interception inside Portals, Constellation, and World Compass prevents accidental clicks from reaching unfinished pages, **but direct URLs typed into the browser are NOT yet complete**:

| World / URL | Direct URL Behavior Today | Target Stage |
| --- | --- | --- |
| `pages/acting-direction.html` | HTTP `200`, existing legacy showcase (no Universe Shell yet; Stage 3 items remain open) | Stage 3 |
| `pages/life-mirror.html` | HTTP `200`, unstyled (`css/life-mirror.css` & `js/life-mirror.js` return `404`) | Stage 3 |
| `pages/writer.html`, `youcando-business.html`, `elevenstudio-creative.html`, `mission333.html`, `legal-advisor.html`, `ai-ninin.html`, `art-studio.html` | HTTP `200`, **0-byte empty placeholder files** | Stages 4–6 |
| `pages/coffee-and-frames.html` | HTTP **`404`** (serves branded `404.html` on GitHub Pages) | Stage 5 |
| `pages/casting-profile.html` | Dedicated **Casting Directors Profile** page (`7` confirmed languages; exclusive open download link for unchanged `ninin-anto-portfolio.pdf`; excluded from `sitemap.xml` & `robots.txt`). Legacy credits/location details remain pending confirmation. | Updated in PR #3; Option B backup/migration planned |
