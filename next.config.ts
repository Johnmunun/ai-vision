import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        {
          key: "Permissions-Policy",
          value: "camera=(self), microphone=()",
        },
      ],
    },
  ],
};

export default nextConfig;
