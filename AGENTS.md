# Repository Instructions

## Build and Verification

Derive final commands from `package.json`, `pnpm-workspace.yaml`, and `drizzle.config.*`. Use these defaults:

```bash
pnpm install
pnpm dev                     # Local development
pnpm check                   # Run before finishing Svelte/TS changes
pnpm build                   # Run before finishing deployment/routing/server changes
pnpm test                    # If defined in package.json
pnpm exec vitest run         # If Vitest is configured without a test script
pnpm drizzle-kit generate    # Generate schema migrations
pnpm drizzle-kit migrate     # Execute migrations
```

- Always generate and run migrations through Drizzle Kit. Keep schema files and migrations aligned with the project config.
- Production deploys run only the migrations, never `db:seed`. Insert data the app depends on, such as the market catalog, in a migration.
- When a browser test fails before collecting any tests because Vite reloaded the page, add the newly imported dependency to `optimizeDeps.include` in `vite.config.ts`. A rerun with a warm cache passes and hides the problem.

## Tooling

- **Svelte MCP**: Use before writing, reviewing, or refactoring Svelte or SvelteKit code.
  - Call `list-sections` to identify relevant documentation.
  - Fetch all relevant sections with `get-documentation`.
  - After writing Svelte code, run `svelte-autofixer` until it reports no issues or suggestions.
  - Generate a playground link only after the user asks for one, and only when the code was not written into the project.
- **Svelte file-editor**: Use this subagent for Svelte component/module work if available.

## Technology Stack

- **Framework**: SvelteKit with `@sveltejs/adapter-node`
- **UI**: Tailwind CSS and `shadcn-svelte`
- **Data tables**: Build them with `@tanstack/svelte-table` v9 and the local `table` component, following the shadcn-svelte data table guide.
- **Icons**: `@lucide/svelte`
- **Theme**: `mode-watcher`
- **Database**: Drizzle with PostgreSQL
- **Auth**: OIDC (Pocket ID) admin gate via `openid-client` in `src/lib/server/auth/`.
- **Forms**: Superforms and Zod
- **Email** (not installed, add when needed): Resend and `better-svelte-email`
- **i18n** (not installed, add when needed): Paraglide
- **Testing**: Vitest

Do not use frameworks or libraries just because they are installed. Keep optional infrastructure out of the project until its feature is being implemented.

## Svelte Implementation Patterns

Always treat this as a Svelte 5 project. Use runes, snippets, and fine-grained reactivity.

### Core State and Props

- Use `$props()` for component inputs. Always treat props as changeable.
- Use `$state` only for values that must update the template, a derived value, or an effect.
- Use `$state.raw` for large objects, API responses, or arrays that are reassigned entirely without deep mutation tracking.
- Use `$derived` for computed state, including values derived from props.
- Use `$derived.by` only when computation requires a multi-line function.

### Reactivity and Effects ($effect)

Never use `$effect` unless absolutely necessary (e.g., syncing with external non-Svelte libraries). Using `$effect` is almost always a sign the code should be refactored.

**❌ Wrong: `$effect` for computed state**

```svelte
let rowsPerPageValue = $state(String(data.query.rows));
$effect(() => {
  rowsPerPageValue = String(data.query.rows);
});
```

**✅ Right: Use `$derived`**

```svelte
let rowsPerPageValue = $derived(String(data.query.rows));
```

**❌ Wrong: `$effect` to react to state changes**

```svelte
let currentPage = $state(data.query.page);
$effect(() => {
  navUpdate({ page: currentPage });
});
<Select bind:value={currentPage} />
```

**✅ Right: React to events at the boundary**

```svelte
let currentPage = $state(data.query.page);
<Select bind:value={currentPage} onValueChange={(value) => navUpdate({ page: value })} />
```

**❌ Wrong: `$effect` for type conversion with `bind:`**

```svelte
let query = $state({ rowsPerPage: 10 });
let rowsPerPageValue = $state(String(query.rowsPerPage));
$effect(() => {
  const n = Number.parseInt(rowsPerPageValue, 10);
  if (!Number.isFinite(n) || n === query.rowsPerPage) return;
  query.rowsPerPage = n;
});
<Select bind:value={rowsPerPageValue} />
```

**✅ Right: Use getter/setter bindings**

```svelte
let query = $state({ rowsPerPage: 10 });
<Select
  bind:value={
    () => query.rowsPerPage.toString(),
    (value) => { query.rowsPerPage = Number.parseInt(value, 10); }
  }
/>
```

**Valid `$effect` Escape Hatch:**
When an effect must write state, track the external source and keep reads of the written target out of the dependency set using `untrack`:

```svelte
import { untrack } from "svelte";

let source = $state(0);
let target = $state(0);

$effect(() => {
  const next = source + 1;
  untrack(() => { target = next; });
});
```

Always write effects as browser-only by nature. For global event listeners, use `<svelte:window>` or `<svelte:document>` rather than `onMount` or an effect.

Use `createSubscriber` from `svelte/reactivity` to observe external sources. Use `$inspect.trace(label)` as the first line of a reactive block to debug update triggers.

If an effect genuinely needs explicit dependency control and the project uses `runed`, consider `watch`. Do not add `runed` only to avoid a small refactor.

### Component Architecture & Styling

Use modern Svelte replacements over legacy features:

- Use snippets and `{@render ...}` for reusable markup and component children.
- Use `<DynamicComponent>` for dynamic component rendering.
- Use `import Self from "./ThisComponent.svelte"` and `<Self>` for recursive rendering.
- Use classes with `$state` fields for shared reactive logic when it fits better than stores.
- Use `{@attach ...}` for new attachment code.
- Use `clsx`-style arrays and objects in `class` attributes for conditional classes.
- Use `onclick={...}` and other `on...` attributes for event listeners.
- Use keyed `{#each}` blocks with stable object identifiers. Never use the index as a key. Avoid destructuring if mutating the item.
- Use CSS custom properties for parent-to-child styling boundaries.
- Use `createContext` for typed context instead of unscoped shared module state when state must be per request or per tree.
- Enable `compilerOptions.experimental.async` in the `sveltekit()` plugin options in `vite.config.ts` to use `await` expressions and `hydratable` (requires Svelte >= 5.36).

### Legacy Features to Avoid in New Code

Avoid these legacy Svelte features in new or refactored code:

- `export let`, `$$props`, `$$restProps`
- `$: ` reactive blocks or assignments
- `<slot>`, `$$slots`, `<svelte:fragment>`
- `<svelte:component>` and `<svelte:self>`
- `use:action`
- `class:` directives
- `on:` event attributes (e.g., `on:click`)

## UI and Styling

- **shadcn-svelte**: All components are already pre-installed in `src/lib/components/ui/`. **Never run the CLI to install components, and never delete unused shadcn components during codebase cleanup.**
  - Never import components from a package named `shadcn-svelte`.
  - Import them only from local `#lib/components/ui/...` paths (SvelteKit 3 subpath imports, with explicit `.js`/`.svelte` extensions).
  - Use local component source as the final source of truth once a component has been copied into the project.
  - Customize with Tailwind classes using `class` and the local `cn()` helper.
- Available shadcn-svelte components: `accordion alert alert-dialog aspect-ratio avatar badge breadcrumb button calendar card carousel chart checkbox collapsible combobox command context-menu date-picker dialog drawer dropdown-menu form hover-card input input-otp label menubar navigation-menu pagination popover progress radio-group range-calendar resizable scroll-area select separator sheet sidebar skeleton slider sonner switch table tabs textarea toggle toggle-group tooltip`
- **Data tables**: Build them with `@tanstack/svelte-table` v9 and the local `table` component, following the shadcn-svelte data table guide.
- **Icons**: Always use `@lucide/svelte` (e.g., `<Search class="size-4" />`).
- The interface uses the `design-system` skill. `src/routes/theme.css`, `src/routes/theme.tailwind.css`, and `src/lib/logo-colors.js` are copies from it: never edit them here. The accent is `data-accent` on `<html>`, in `src/app.html`. Do not define other accents. The app's only own color, the pink of favorites, is in `src/routes/layout.css`.
- **Theming**: Use `setMode("light" | "dark" | "system")` or `toggleMode` from `mode-watcher` for controls. Add `ModeWatcher` once in the root layout:

  ```svelte
  <script lang="ts">
  	import { ModeWatcher } from 'mode-watcher';
  	let { children } = $props();
  </script>

  <ModeWatcher />
  {@render children()}
  ```

- **Drag handles**: Attach `dragHandle` from `svelte-dnd-action` to a neutral element such as a `div`, never to a `button`. The library ignores key events from native controls, so a `button` breaks keyboard dragging without an error.
- **File inputs**: Never bind `value` on `<input type="file">`, including in the shadcn `Input` component. A re-render writes the value back and clears the selected file.
- The iPhone Home Screen app needs `scope: "/"` in `static/manifest.webmanifest` (else Safari's bars
  appear on other pages), and `#status-bar-color` without the `black-translucent` status bar style (else
  iOS blurs the top). Its PNG icons use the dark theme's logo color, because iOS also puts it on black.

## Backend and Services

- **Authentication**: The hub uses OIDC (Authorization Code + PKCE S256, confidential client with `client_secret_post`) against Pocket ID, not Better Auth. The provider access policy is the sole admission control. The OIDC client lives in `src/lib/server/auth/` (`settings`, `oidc`, `session`, `session-policy`); `hooks.server.ts` reads the database-backed session into `locals.session`/`locals.isAdmin`; admin pages are guarded in `hooks.server.ts`, never in a layout load, because data requests can skip layout loads, and every admin action and API route re-checks `locals.isAdmin`. Sessions live in the `app_session` table (they end 30 days after sign-in and are never extended) with the ID token retained server-side only as `id_token_hint` for RP-initiated logout (`POST /auth/logout`); the `/auth/login`, `/auth/callback`, and `/auth/logout` routes implement the flow.
- **Forms**: Always use Superforms with Zod. Follow the chain: `zod schema -> superforms -> formsnap -> shadcn-svelte form components`. Use `Form.Field`, `Form.Control`, and shadcn error components rather than ad hoc markup.
- **Email**: Use `better-svelte-email` for templates and Resend for delivery. Render components in server-only code, and send both HTML and plain text.
  ```ts
  import Renderer, { toPlainText } from 'better-svelte-email/render';
  const html = await new Renderer().render(EmailTemplate, { props });
  const text = toPlainText(html);
  ```

## Local Database and Deployment

- **Database**: Use the project's own Podman PostgreSQL container `hub-postgres` (port 5436, database `hub`) for local development. `compose.yaml` provides a self-contained local-production stack (app + postgres) for podman. Treat production database provisioning (Coolify) as separate infrastructure.
- **Debugging**: Keep deployment fixes scoped to the exact failing layer. Identify the failing command first in Coolify or Railpack before fixing it.

For Coolify and Railpack:

- If `pnpm-workspace.yaml` exists in a single-package app, keep a non-empty `packages` list with `.` included.
- Use `engines.node` to pin compatible Node behavior when dependencies require a minimum patch version. Railpack reads it as the runtime version; do not duplicate it in `railpack.json`.
- Read deployment environment variables from `process.env`. Load `.env` only after checking that the file exists.
- Validate seed script environment variables before using them.
- Document and enforce minimum seeded account password lengths.
- Let Railpack handle the install phase unless a project-specific reason requires otherwise.
- Prefer explicit deploy or runtime migration and seed steps when Coolify supports them.
- Keep build-time migration and seed scripts idempotent when they must run during image builds.
