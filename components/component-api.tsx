import { readFileSync } from "node:fs";
import { join } from "node:path";

type Prop = { type: string; required: boolean; default?: string };
type Api = {
  props: Record<string, Prop>[];
  models: Record<string, string>;
  dependencies: string[];
  registryDependencies: string[];
  distribution: { status: "unresolved" | "MIT" };
  blocks: { title: string; path: string }[];
  registryExample?: string;
};

// Read the same build artifact that agents and installation checks use.
export function readApi(card: string): Api {
  return JSON.parse(readFileSync(join(process.cwd(), "public", card), "utf8"));
}

export function ComponentApi({ api, en }: { api: Api; en: boolean }) {
  return (
    <section className="grid gap-3 text-sm" aria-labelledby="props-title">
      <h2 id="props-title" className="text-xl font-semibold">
        {en ? "Props" : "Пропсы"}
      </h2>
      {api.props.map((variant, index) => (
        <table className="w-full table-fixed text-left text-xs" key={index}>
          {api.props.length > 1 && (
            <caption className="pb-2 text-left font-semibold">
              {variant.mode?.type.replace(" | undefined", "") ??
                (en ? "Variant " : "Вариант ") + (index + 1)}
            </caption>
          )}
          <thead className="bg-muted">
            <tr>
              <th className="w-[28%] rounded-l-md p-2" scope="col">
                {en ? "Prop" : "Имя"}
              </th>
              <th className="p-2" scope="col">
                {en ? "Type" : "Тип"}
              </th>
              <th
                className="w-[27%] rounded-r-md p-2 wrap-anywhere"
                scope="col"
              >
                {en ? "Default" : "По умолчанию"}
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(variant).map(([name, prop]) => (
              <tr key={name} className="border-b align-top wrap-anywhere">
                <th scope="row" className="p-2 font-mono font-medium">
                  {name}
                </th>
                <td className="p-2 font-mono">{prop.type}</td>
                <td className="p-2">
                  {prop.required ? (
                    en ? (
                      "Required"
                    ) : (
                      "Обязательно"
                    )
                  ) : prop.default && prop.default.length > 40 ? (
                    <details>
                      <summary>{en ? "Show" : "Показать"}</summary>
                      <code>{prop.default}</code>
                    </details>
                  ) : (
                    <code>{prop.default ?? "—"}</code>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
      {!!Object.keys(api.models).length && (
        <details>
          <summary className="cursor-pointer font-medium">
            {en ? "Data types" : "Типы данных"}
          </summary>
          <pre
            tabIndex={0}
            className="mt-2 overflow-auto rounded-lg bg-muted p-3 text-xs"
          >
            <code>{Object.values(api.models).join("\n\n")}</code>
          </pre>
        </details>
      )}
      <h3 className="font-semibold">
        {en ? "Environment and dependencies" : "Окружение и зависимости"}
      </h3>
      <p className="wrap-anywhere">
        React · TypeScript · Tailwind CSS · shadcn/ui
      </p>
      {!!api.dependencies.length && (
        <p className="wrap-anywhere">npm · {api.dependencies.join(", ")}</p>
      )}
      {!!api.registryDependencies.length && (
        <p className="wrap-anywhere">
          shadcn · {api.registryDependencies.join(", ")}
        </p>
      )}
    </section>
  );
}
