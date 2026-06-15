/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Standalone output produces a minimal self-contained server bundle
  // (.next/standalone) for the Docker image used by AWS App Runner / ECS Fargate.
  output: "standalone",
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async redirects() {
    return [
      // Canonical route is /fractional; keep the longer alias working too.
      { source: "/fractional-ownership", destination: "/fractional", permanent: false },
    ];
  },
};

export default nextConfig;
