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
| Instagram | `@life_and_mirror` | **NOT approved** | **No — removed** | Removed from Stage 2 footer, JSON-LD `sameAs`, and `worlds-registry.json` |
| Languages | Malayalam (`മലയാളം`) & English | **Verified and approved** | Yes | Confirmed (no longer provisional) |
| Languages | Hindi, Tamil, French | **Awaiting confirmation** | **No — withheld** | Present in legacy `acting-direction.html`; excluded from About copy until confirmed |
| Professional Roles | Actor, Director | **Verified and approved** | Yes (`#ledger` Snapshot) | Explicitly approved |
| Creative Identities | Writer, Entrepreneur | **Verified and approved** | Yes (`#ledger` Snapshot) | Explicitly approved |
| Roles | Filmmaker, Acting Coach | **Awaiting confirmation** | **No — withheld** | Require separate explicit approval |
| Roots / Location | Kannur (hometown) → Kollam, Kerala, India | **Awaiting confirmation** | **No — withheld** | Listed in legacy acting page |
| Education | Hotel management background | **Awaiting confirmation** | **No — withheld** | Listed in legacy acting page |
| Origin Story / Setback | School stage drama/mime, college short-film footage loss, return to cinema | **Awaiting confirmation** | **No — withheld** | Zero invented quotes or dates |
| Credit: *Pavitram* | Malayalam TV serial — Police Officer | **Awaiting confirmation** | **No — withheld** | Listed in legacy acting page |
| Credit: Kerala Gov. Election Ad | Lead actor, directed by Binto Stephen | **Awaiting confirmation** | **No — withheld** | Listed in legacy acting page |
| Gowri Lakshmi Studios | *Typing* (Dir.), *Door* (Asst. Dir.) | **Awaiting confirmation** | **No — withheld** | Listed in legacy acting page |
| Project: *Thoofan* | Short film (Story / Script / Dir.) | **Future ambition / in development** | Yes (labeled *In Development*) | Shown inside Horizon / Currently Building |
| Book: *This Is Life* | Book referenced in `life-mirror.html` | **Future ambition / in development** | Yes (labeled *In Development*) | Never presented as published |
| World: *Writer — The Grand Library* | Interactive library, reader & audiobook world | **Future ambition / in development** | Yes (labeled *In Development*) | Scheduled for Stage 4 |
| World: *Coffee & Frames* | Creative community & upcoming production company | **Future ambition / in development** | Yes (labeled *In Development*) | Zero invented productions, members, or clients |
| World: *Mission 333* | Purpose & collective impact world | **Future ambition / in development** | Yes (Portal Preview only) | Scheduled for Stage 6 |
| Qualifications / Awards | Degrees, licenses, client lists, awards | **Awaiting confirmation** | **No — withheld** | Zero invented credentials or awards |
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
| `pages/casting-profile.html` | Existing legacy casting page (Option B conversion pending backup confirmation) | Stage 3 |
