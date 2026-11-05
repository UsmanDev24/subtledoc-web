# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
bun x sv@0.17.1 create --template minimal --types ts --add prettier eslint tailwindcss="plugins:typography,forms" sveltekit-adapter="adapter:static" --install bun .
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## ⚖️ License

This project is licensed under the **[PolyForm Free Trial 1.0.0 License](https://polyformproject.org/licenses/free-trial/1.0.0)**.

### What this means:

- **🟢 Evaluation Use**: You (or your company) may download, run, and modify this software to evaluate whether it suits your needs — for up to **32 consecutive calendar days**.
- **🔴 No Redistribution**: You may not distribute copies of this software or your modifications to anyone else. This includes public forks — forking counts as distribution under this license.
- **🔴 No Contribution Pipeline (for now)**: Public pull requests aren't currently supported, since submitting one typically requires a public fork, which isn't permitted. Found a bug or have an idea? Please open an Issue describing it instead.
- **🔴 After 32 Days**: Continued use beyond the 32-day evaluation window is not covered by this license. If the software works for you, please get in touch before continuing to use it.
- **⚠️ Immediate Termination**: Unlike some open licenses, this one has no grace period — any violation of these terms ends your license immediately.
- **✉️ Beyond Evaluation**: For production use, commercial use, extended use, or anything beyond the 32-day trial, contact [usman@usman-ghani.dev](mailto:usman@usman-ghani.dev) to discuss terms.

This license may change in future releases — check back here for the current terms before relying on this project long-term.
