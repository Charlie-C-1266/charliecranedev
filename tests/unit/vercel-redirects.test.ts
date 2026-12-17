import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The site moved from testingcharlie.co.uk to charliecrane.dev. Vercel answers
// both old hosts with a permanent (308) redirect to the same path on the new
// domain, so existing links and search results keep working.

interface HostCondition {
  type: string;
  value: string;
}

interface Redirect {
  source: string;
  destination: string;
  permanent?: boolean;
  has?: HostCondition[];
}

const vercelConfig = JSON.parse(readFileSync(join(process.cwd(), "vercel.json"), "utf8")) as {
  redirects?: Redirect[];
};

describe("vercel.json domain redirects", () => {
  for (const host of ["testingcharlie.co.uk", "www.testingcharlie.co.uk"]) {
    it(`permanently redirects every path on ${host} to charliecrane.dev`, () => {
      const redirect = vercelConfig.redirects?.find((entry) =>
        entry.has?.some((condition) => condition.type === "host" && condition.value === host),
      );
      expect(redirect).toEqual({
        source: "/:path*",
        has: [{ type: "host", value: host }],
        destination: "https://charliecrane.dev/:path*",
        permanent: true,
      });
    });
  }
});
