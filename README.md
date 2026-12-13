# Takt

[Use cases for every component](docs/use-cases.en.md)

105 motion components for React, Next.js App Router and Tailwind CSS. Install editable source with shadcn. Start with one component or the 55-component Takt Core bundle. The catalog opens in English; the Russian edition is at `/ru`. [Русская документация](README.ru.md)

Try the [course messenger](https://takt-ui.vercel.app/messenger) or install `@takt/course-messenger` in a configured shadcn project. The demo keeps conversations and drafts in memory. External messages without a writer are read-only. For live conversations, pass `messages` from your data source, persist sends through `onSend(channelId, text, parentId?)`, and handle `onToggleReaction(channelId, postId, emoji)`. Channel List, Chat Composer, Message Reactions and Message Thread can also be installed separately.

The [metrics collection](https://takt-ui.vercel.app/metrics) includes three installable charts. Supply ordered percentile samples to Latency Chart, stage counts to Conversion Funnel, or cohort sizes and retained counts to Cohort Retention. Use `null` for missing measurements.

Issue Board, Issue Table and Cycle Planner share the `TrackerIssue` type from the installed `tracker-issues.tsx`. Pass the same `issues` array and `onIssuesChange` setter to all three for synchronized views. Use `defaultIssues` for a self-contained tracker. Each issue has a stable unique ID, title, status, priority, estimate in points and an optional cycle ID.

## Learning components

Open [Code Exercise](https://takt-ui.vercel.app/components/code-exercise) to try the connected lesson. The included runner compiles regular expressions in a disposable browser worker. To use your platform’s execution service, pass `onExecute(source, cases, signal, onRunning)` and return one boolean per case. Pass a lesson-specific `draftKey` to resume editing on the same device. Ask Tutor reuses Prompt Box and Lesson Citation. Connect `onAsk(question, context)` to your server and return `{ text, citation: { title, locator, excerpt, href } }`. The catalog uses a labeled local demo reply.

## Install a component

Choose a task, copy the shadcn command and import the component through your project's UI alias. The catalog's **Install** dialog also provides copyable commands for the current domain. [Installation guide](https://takt-ui.vercel.app/install.md)

## Collections and blocks

With the registry configured, run `bunx shadcn@latest add @takt/takt-core`. This bundle includes only packages whose files have documented licenses. The full `@takt/takt` bundle includes 50 packages with unresolved redistribution terms. Check [third-party notices](THIRD_PARTY_NOTICES.md) before using those files. Each registry item has file-level information under `meta.distribution`. Agent guides expose the same data in `distribution`.

| Package | Example installed under `components/blocks/` |
| --- | --- |
| `@takt/tracker-workspace` | Board, table and cycle planner sharing one issue list |
| `@takt/messenger-workspace` | Controlled channels, replies and reactions held in memory |
| `@takt/learning-workspace` | Lesson selector and exercise with a separate saved draft per lesson |
| `@takt/metrics-workspace` | Response times, conversion and retention with an optional data prop |

Install a block with `bunx shadcn@latest add @takt/tracker-workspace`. Import the default export from `@/components/blocks/tracker-workspace` with the standard components alias. The UI files follow your configured UI alias. Direct package URLs are available under `/r/` and `/r/ru/`.

Search by task, title, package slug, namespaced package or React export. A component page shows the installation command, examples, props, dependencies and interaction notes. Chat Composer, Tool Approval and Receipt Printer include local success, delay, retry and disabled scenarios.

## Use a coding agent

Give the agent the installation guide URL and describe what you want to build. For a component you already chose, its catalog dialog has a **For agents** tab with a prompt that includes the package URL and named export. Agents that need a compact map can start at `/llms.txt`. [English guide](https://takt-ui.vercel.app/install.md) · [Russian guide](https://takt-ui.vercel.app/ru/install.md)

Change `draftKey` in Chat Composer or Prompt Box when replacing a draft, even if its text is unchanged. For a delayed reply feed, return the persisted reply’s `{ id }` from `onReply` in Message Thread. The `@takt/message-thread-demo` example simulates this round trip.

The Chat Composer example posts to your app’s `/api/messages` endpoint, clears the draft on success and preserves it on failure. [Chat Composer guide](https://takt-ui.vercel.app/agents/components/chat-composer.md)

## Run and publish the catalog

```sh
bun install
bun run dev
```

The production catalog is at [takt-ui.vercel.app](https://takt-ui.vercel.app). GitHub Actions checks pull requests and pushes to `main` with a frozen Bun install, unit and component tests, ESLint, a production build, registry contracts and end-to-end browser tests. The Vercel project uses the Next.js preset and the build command in `vercel.json`. Vercel builds and publishes production from the `main` branch of the [public Takt repository](https://github.com/par1ram/takt-ui) on each push.

Component detail pages live at `/components/<slug>` and `/ru/components/<slug>`. The sitemap, canonical URLs and language alternates use the production domain. Set `NEXT_PUBLIC_TAKT_ORIGIN` at build time when moving to a custom domain. Run `node scripts/check-seo.mjs https://takt-ui.vercel.app` to check the published catalog.

Edit components in `components/motion/`, catalog metadata in `lib/catalog.ts` and English copy in `i18n/en.json`. Regenerate using `bun run registry:build`. Published English components contain their own copy and work with the consumer's shadcn tokens. Receipt Printer defaults to a demo. Use `mode="loading"` until the adapter is ready, then supply `mode="live"`, `order` and an asynchronous `onPay` callback. Switching modes discards the previous receipt.

Run `bun run test` for quick feedback. After installing the three Playwright browsers, run the full pyramid with `bun run test:all`. [Testing guide](TESTING.md)

With the production server running, use `PLAYWRIGHT_CHANNEL=chrome bun run motion:review` for browser checks. [Component review log](COMPONENT-REVIEW.md)

With the built catalog running, `bun run registry:check http://127.0.0.1:3000` initializes a temporary Next.js consumer with shadcn, installs through a custom UI alias and exercises draft retry in Chromium. It also type-checks the guides against the English and Russian bundles. Install the Playwright Chromium binary or set `PLAYWRIGHT_CHANNEL=chrome`.

## License

Takt is released under the [MIT License](LICENSE). Copyright (c) 2026 Vladislav Khorunzhiy.

Many motion components are ports of work published by other authors through the [DesignBookmark Motion](https://designbookmark.com/motion) catalog. [Third-party notices](THIRD_PARTY_NOTICES.md) list every ported component with its upstream author: 25 from [Kokonut UI](https://kokonutui.com) and 6 from [SmoothUI](https://smoothui.dev) under the MIT License with their copyright lines and full license text, 51 based on DesignBookmark examples, and 23 components written for Takt. DesignBookmark states a license for one example only, so the redistribution terms for the rest are recorded there as unresolved rather than assumed.
