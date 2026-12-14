import { ThemeProvider } from "next-themes";
import { AccentTheme } from "./accent";
import "@/app/globals.css";

export function SiteLayout({
  children,
  lang,
  fontClassName,
}: {
  children: React.ReactNode;
  lang: "en" | "ru";
  fontClassName: string;
}) {
  return (
    <html
      lang={lang}
      suppressHydrationWarning
      className={`${fontClassName} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#content"
          className="fixed top-4 left-4 z-50 -translate-y-[150vh] rounded-md bg-background px-3 py-2 text-sm font-medium text-foreground shadow-md focus:translate-y-0"
        >
          {lang === "en" ? "Skip to content" : "К содержанию"}
        </a>
        <link rel="alternate" type="text/plain" title="Takt agent instructions" href="/llms.txt" />
        <ThemeProvider
          attribute="class"
          storageKey="takt:theme"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <AccentTheme />
          <div id="content" tabIndex={-1} className="flex min-h-full flex-1 flex-col outline-none">
            {children}
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
