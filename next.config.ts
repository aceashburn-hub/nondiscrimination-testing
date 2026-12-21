import type { NextConfig } from "next";

const config: NextConfig = {
  // Sample plans are read from disk at runtime, so ship them with the server functions.
  outputFileTracingIncludes: { "/**": ["./data/plans/**"] },
};

export default config;
