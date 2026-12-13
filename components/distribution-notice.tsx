export function DistributionNotice({
  locale,
  unresolved,
}: {
  locale: "en" | "ru";
  unresolved: boolean;
}) {
  const en = locale === "en";
  return (
    <p className="mb-2 text-sm">
      {unresolved ? (
        <strong>
          {en
            ? "Redistribution terms for some files are unresolved."
            : "Условия распространения части файлов не подтверждены."}{" "}
        </strong>
      ) : (
        "MIT · "
      )}
      <a
        href="/third-party-notices.md"
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2"
      >
        {en ? "Licenses and sources" : "Лицензии и источники"}
      </a>
    </p>
  );
}
