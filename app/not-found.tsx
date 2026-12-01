import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 px-5 py-16 text-foreground">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        404
      </p>
      <h1 className="text-4xl font-semibold tracking-tight">
        Страница не найдена
      </h1>
      <p className="text-muted-foreground">Такой страницы нет в каталоге.</p>
      <p lang="en" className="text-muted-foreground">
        This page is not in the catalog.
      </p>
      <nav className="mt-2 flex flex-wrap gap-4 text-sm underline underline-offset-4">
        <Link href="/">English</Link>
        <Link href="/ru" hrefLang="ru">
          Русский
        </Link>
      </nav>
    </main>
  );
}
