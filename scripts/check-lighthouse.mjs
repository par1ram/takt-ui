import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [origin = "http://127.0.0.1:3000", ...paths] = process.argv.slice(2);
const threshold = 95;
const categories = ["performance", "accessibility", "best-practices", "seo", "agentic-browsing"];
const directory = join("test-results", "lighthouse", new URL(origin).host.replaceAll(":", "-"));
mkdirSync(directory, { recursive: true });

function measure(url, profile, run) {
  const page = url.pathname.slice(1).replaceAll("/", "-") || "index";
  const output = join(directory, `${page}-${profile}-${run}`);
  execFileSync("bunx", [
    "lighthouse@13.5.0", url.href, "--quiet", "--chrome-flags=--headless",
    ...(profile === "desktop" ? ["--preset=desktop"] : []),
    "--output=json", "--output=html", "--output-path=" + output,
  ], { stdio: "inherit" });
  const report = JSON.parse(readFileSync(output + ".report.json", "utf8"));
  if (report.runtimeError || report.finalDisplayedUrl !== url.href) {
    throw new Error(report.runtimeError?.message ?? `Unexpected destination ${report.finalDisplayedUrl}`);
  }
  const scores = categories.map(key => Math.round(report.categories[key].score * 100));
  console.log(url.pathname, profile, run, ...scores);
  return scores;
}

console.log("Page Profile Run", ...categories);
for (const path of paths.length ? paths : ["/", "/ru"]) {
  const url = new URL(path, origin);
  for (const profile of ["mobile", "desktop"]) {
    // Keep browser sessions sequential so audits don't compete for CPU or bandwidth.
    const runs = profile === "mobile" ? [1, 2, 3] : [1];
    const results = runs.map(run => measure(url, profile, run));
    for (const [index, category] of categories.entries()) {
      const values = results.map(row => row[index]).sort((a, b) => a - b);
      const score = category === "performance" ? values[Math.floor(values.length / 2)] : values[0];
      if (score < threshold) {
        console.error(`${url.href} ${profile} ${category} ${score} < ${threshold}`);
        process.exitCode = 1;
      }
    }
  }
}
console.log("Reports in", directory);
