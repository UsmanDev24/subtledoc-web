# SubtleDoc Web

SubtleDoc is a privacy-focused document workspace built with Svelte and SvelteKit. My goal with this project is to create a clean, reliable space for creating, organizing, and editing documents—all protected by true end-to-end encryption.

> **Project Status:** SubtleDoc is still a work in progress and isn't ready for production use just yet. I'm building this project as part of my learning journey, which means features, APIs, and the overall structure will change frequently. Once it's ready for production, I'll update this status—Insha'Allah (by the will of God).

---

## Features

Here is what SubtleDoc currently supports:

- **Authentication & Account Security:**
  - Email/password sign-in and Google OAuth
  - Email OTP verification
  - Extra password verification for sensitive account actions
  - Full account creation and deletion flows
- **End-to-End Encryption (E2EE):**
  - Client-side encryption for document titles, previews, remarks, and content
  - Local key derivation and secure browser key management
- **Document Management:**
  - Create, edit, list, and delete documents
  - Rich-text editing powered by ProseKit
  - Version snapshots with the ability to restore previous states
  - Tagging and tag-based filtering
- **App Experience & Architecture:**
  - Reactive in-browser document and auth state
  - Responsive dashboard and application sidebar
  - Static SvelteKit deployment support
  - Cloudflare Turnstile and Content Security Policy (CSP) configuration

---

## Backend API

SubtleDoc pairs this frontend with a dedicated backend repository:

- **[SubtleDoc API](https://github.com/UsmanDev24/subtledoc-api)** — Handles authentication, encrypted document storage, snapshots, tags, cryptographic key operations, and authorization.

The backend is built with **TypeScript, Bun, Hono, PostgreSQL, Drizzle ORM, and Better Auth**.

- **Frontend:** [UsmanDev24/subtledoc-web](https://github.com/UsmanDev24/subtledoc-web)
- **Backend:** [UsmanDev24/subtledoc-api](https://github.com/UsmanDev24/subtledoc-api)

The web app communicates with the backend via `/api/v1` using the `VITE_API_URL` environment variable.

---

## Tech Stack

- **Framework:** Svelte 5 & SvelteKit
- **Language:** TypeScript
- **Build Tool & Runtime:** Vite & Bun
- **Styling & UI:** Tailwind CSS, shadcn-svelte, and Svelte Sonner
- **Editor:** ProseKit
- **Cryptography:** `libsodium` (client-side encryption)
- **Local Storage:** Dexie (IndexedDB wrapper)
- **Auth:** Better Auth

---

## Repository Structure

```text
src/
  routes/
    (public)/                  Landing page and public layout
    (public)/(auth)/           Sign-in and sign-up routes
    (app)/dashboard/           Authenticated dashboard
    (app)/documents/           Document list, editor, and creation routes
  lib/
    components/                Shared application and UI components
    hooks/                     Responsive and window-size hooks
    modules/
      auth/                    Authentication client and session state
      crypto/                  Encryption, key derivation, keyring, and workers
      docs/                    Document API, state, types, and components
      dexie/                   Browser database integration
      tags/                    Tag APIs and state
      prosekit/                Rich-text editor integration
static/
  assets/                      Static assets
  favicon/                     Favicons and web manifest
  images/                      Images used by the interface
```

---

## How It Works

This web app handles the user interface and performs all document encryption locally in your browser before anything touches the network. Meanwhile, the [SubtleDoc API](https://github.com/UsmanDev24/subtledoc-api) manages users, sessions, authorization, database storage, and snapshots.

Here is the lifecycle of a document:

1. **Unlock:** You create or unlock your account keys directly in the browser.
2. **Generate Key:** A unique encryption key is generated for every new document.
3. **Encrypt:** Document metadata and content are encrypted client-side using `libsodium`.
4. **Sync:** Only the encrypted payload is sent to the backend API.
5. **Decrypt:** When you load a document, the browser fetches the encrypted data and decrypts it locally.
6. **Snapshot:** Updates can generate encrypted snapshots so you can restore earlier versions anytime.

---

## Getting Started

### Prerequisites

Before running the frontend locally, make sure you have:

- [Bun](https://bun.sh/) installed
- A running instance of [SubtleDoc API](https://github.com/UsmanDev24/subtledoc-api)
- The URL for your running backend API

### Installation

Clone the repository and install dependencies:

```bash
bun install
```

### Environment Variables

Create a `.env` file in the root directory and point it to your backend API:

```env
VITE_API_URL=https://api.example.com
```

### Running Locally

Start the development server:

```bash
bun run dev
```

Or start the server and open it automatically in your browser:

```bash
bun run dev --open
```

---

## Scripts & Quality Checks

| Command | Description |
| :--- | :--- |
| `bun run check` | Run Svelte and TypeScript type checks |
| `bun run check:watch` | Run type checks continuously in watch mode |
| `bun run lint` | Check code formatting and linting rules |
| `bun run format` | Format the codebase |

### Production Build (For Testing Only)

Since SubtleDoc is still in active development, builds are currently intended for testing and experimentation:

```bash
# Create a static production build
bun run build

# Preview the build locally
bun run preview
```

The app uses `@sveltejs/adapter-static` and can be deployed to any compatible static hosting provider.

---

## Security Notes

While end-to-end encryption protects your document content from unauthorized server access, overall security relies on proper key handling, authentication, deployment configuration, and dependency hygiene.

Because this is an active learning project, **please do not rely on SubtleDoc for critical or sensitive data yet.** Before using it in any serious capacity, the following areas require thorough auditing and hardening:

- Account-key derivation and recovery flows
- Encryption nonce and key lifecycle handling
- Private-key storage in the browser
- Authentication, authorization, and API data isolation
- Content Security Policy (CSP) and third-party scripts
- Snapshot and deletion behavior
- Browser memory and third-party dependency risks

---

## Current Limitations

In the spirit of transparency while I build and learn, here are a few things currently missing or incomplete:

- **Testing & CI/CD:** Automated tests and CI/CD pipelines are not set up yet.
- **Local Setup:** A unified local backend setup isn't included in this repo, and a full `.env.example` is still on my to-do list.
- **Sharing & Collaboration:** Multi-user sharing and real-time collaboration are not implemented yet (I don't have a timeline for when I'll tackle this).
- **Search:** Client-side encrypted search isn't fully implemented yet, even though it's mentioned on the landing page.
- **Backend Dependency:** Running and deploying the app requires setting up the separate backend API.

---

## Contributing

Since I'm building this as a personal learning project, feedback, ideas, and contributions are always welcome! If you'd like to propose a major feature or architectural change, please open an issue first so we can chat about it.

Contributions are accepted under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. By submitting a contribution, you agree that your work may be distributed under the same AGPL-3.0 license unless we make a separate written agreement.

---

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**.

See [LICENSE.md](LICENSE.md) for the full license text.