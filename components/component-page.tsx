import { DemoStates as RussianStates } from "@/components/catalog/demo-states";
import { DemoStates as EnglishStates } from "@/generated/en/components/catalog/demo-states";
import { ComponentApi, readApi } from "./component-api";
import { DistributionNotice } from "./distribution-notice";
import { CatalogLink } from "./catalog-link";
import { CopyCode, InstallCommand } from "@/components/install-command";
import { agentDocsPath, installDocsPath } from "@/lib/agent-docs";
import { taskFor } from "@/lib/catalog";
import * as ruGuides from "@/lib/component-guides";
import * as enGuides from "@/generated/en/lib/component-guides";
import { notFound } from "next/navigation";
import { catalogs, pagePath, siteOrigin, type Locale } from "@/lib/seo";
import { Stage as RussianDemo } from "@/components/catalog/preview";
import { Stage as EnglishDemo } from "@/generated/en/components/catalog/preview";
import "@/components/catalog/catalog.css";

export function ComponentPage({ lang, slug }: { lang: Locale; slug: string }) {
  const en = lang === "en";
  const item = catalogs[lang].find((entry) => entry.slug === slug);
  if (!item) notFound();
  const guides = en ? enGuides : ruGuides;
  const guide = guides.guideFor(item.slug);
  const card = agentDocsPath(lang, slug);
  const api = readApi(
    (en ? "/agents/" : "/agents/ru/") + "components/" + slug + ".json",
  );
  const alternate = en ? "ru" : "en";
  const home = pagePath(lang);
  const category = en ? "Catalog" : "Каталог";
  const registryPath = (en ? "/r/" : "/r/ru/") + item.slug + ".json";
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: category,
        item: siteOrigin + home,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: item.title,
        item: siteOrigin + pagePath(lang, slug),
      },
    ],
  };
  const Demo = ["chat-composer", "tool-approval", "receipt-printer"].includes(
    slug,
  )
    ? en
      ? EnglishStates
      : RussianStates
    : en
      ? EnglishDemo
      : RussianDemo;
  return (
    <main className="mx-auto grid w-full max-w-2xl grid-cols-1 gap-6 px-5 py-9 text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c"),
        }}
      />
      <nav
        className="flex items-center justify-between border-b pb-4 text-sm"
        aria-label={en ? "Navigation" : "Навигация"}
      >
        <CatalogLink className="font-semibold" href={home}>
          Takt / {category}
        </CatalogLink>
        <CatalogLink
          href={pagePath(alternate, slug)}
          hrefLang={alternate}
          lang={alternate}
        >
          {en ? "Русский" : "English"}
        </CatalogLink>
      </nav>
      <header>
        <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {item.category}
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">{item.title}</h1>
        <p className="mt-3 text-muted-foreground">{item.description}</p>
      </header>
      <section aria-labelledby="example">
        <h2 className="sr-only" id="example">
          {en ? "Interactive example" : "Интерактивный пример"}
        </h2>
        <Demo entry={item} />
        <p className="mt-2 text-sm text-muted-foreground">{item.gesture}</p>
      </section>
      <section>
        <h2 className="mb-2 text-xl font-semibold">
          {en ? "Install with shadcn" : "Установка через shadcn"}
        </h2>
        <DistributionNotice
          locale={lang}
          unresolved={api.distribution.status === "unresolved"}
        />
        <InstallCommand path={registryPath} locale={lang} />
      </section>
      <section>
        <h2 className="mb-2 text-xl font-semibold">
          {en ? "Usage" : "Использование"}
        </h2>
        <p className="mb-3 text-sm">{guide.behavior}</p>
        <CopyCode locale={lang} value={guides.usageExample(item)} />
        {api.registryExample && (
          <details className="mt-3 text-sm">
            <summary className="mb-2 cursor-pointer">
              {en ? "Install this example" : "Установить этот пример"}
            </summary>
            <InstallCommand path={api.registryExample} locale={lang} />
          </details>
        )}
        {api.blocks.map((block) => (
          <details className="mt-3 text-sm" key={block.path}>
            <summary className="mb-2 cursor-pointer">
              {en ? "Install block" : "Установить блок"} · {block.title}
            </summary>
            <InstallCommand path={block.path} locale={lang} />
          </details>
        ))}
      </section>
      <section aria-labelledby="use-cases">
        <h2 id="use-cases" className="mb-2 text-xl font-semibold">
          {en ? "Use cases" : "Сценарии использования"}
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          {item.useCases.map((scenario) => (
            <li key={scenario}>{scenario}</li>
          ))}
        </ul>
      </section>
      <ComponentApi api={api} en={en} />
      <section className="grid gap-2 text-sm">
        <h2 className="text-xl font-semibold">
          {en ? "Accessibility and motion" : "Доступность и анимация"}
        </h2>
        {guide.a11y && <p>{guide.a11y}</p>}
        {guide.motion && <p>{guide.motion}</p>}
      </section>
      {guide.related && (
        <nav aria-label={en ? "Related components" : "Связанные компоненты"}>
          <h2 className="mb-2 text-xl font-semibold">
            {en ? "Related components" : "Связанные компоненты"}
          </h2>
          <ul className="grid gap-2 text-sm">
            {guide.related.map((slug) => {
              const other = catalogs[lang].find((entry) => entry.slug === slug);
              if (!other) return null;
              return (
                <li key={slug}>
                  <CatalogLink
                    className="underline"
                    href={pagePath(lang, slug)}
                  >
                    {other.title}
                  </CatalogLink>{" "}
                  · {taskFor(other)}
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      <footer className="flex flex-wrap gap-5 text-sm underline underline-offset-4">
        <a href={registryPath}>{en ? "Component source" : "Исходный код"}</a>
        <a href={card}>{en ? "API & examples" : "API и примеры"}</a>
        <a href={installDocsPath(lang)}>
          {en ? "Installation guide" : "Инструкция по установке"}
        </a>
      </footer>
    </main>
  );
}
