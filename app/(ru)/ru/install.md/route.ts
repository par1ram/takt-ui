import { installDocs } from "@/lib/install-docs";

export function GET(request: Request) {
  return installDocs(request, "ru");
}
