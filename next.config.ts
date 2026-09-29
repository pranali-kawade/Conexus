import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse (used by LangChain's PDFLoader) loads pdf.js at runtime; bundling it breaks that,
  // so Next.js must load it straight from node_modules on the server.
  serverExternalPackages: ["pdf-parse"],
  // Hide the Next.js dev-tools button in the bottom-left corner.
  devIndicators: false,
};

export default nextConfig;
