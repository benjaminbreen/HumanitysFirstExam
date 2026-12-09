import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  // The full local search index (trial/corpus/index) is never deployed;
  // data/search-index/ (the canon only) is, with the search page alone.
  outputFileTracingExcludes: { "/**": ["./trial/**"] },
  outputFileTracingIncludes: {
    "/coding/protocol": ["./research/coding/PROTOCOL.md"],
    "/search": ["./data/search-index/**"],
  },
  async redirects() {
    return [{ source: "/themes", destination: "/results", permanent: false },
      { source: "/questions", destination: "/results", permanent: false },
      // The theme list was on the home page until 9 Dec 2026.
      { source: "/", has: [{ type: "query", key: "view", value: "talkie" }], destination: "/results", permanent: false }];
  },
};

export default nextConfig;
