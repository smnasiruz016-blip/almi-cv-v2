import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // RR-478: the file readers stay plain node_modules (pdf-parse picks its pdf.js by a computed path a bundler cannot follow)
  serverExternalPackages: ["pdf-parse", "mammoth"],
  outputFileTracingIncludes: { "/api/cv/import": ["./node_modules/pdf-parse/lib/pdf.js/v1.10.100/build/**"] },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async redirects() {
    return [
      {
        source: "/designs",
        destination: "/templates",
        permanent: true,
      },
      {
        source: "/designs/:path*",
        destination: "/templates/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
