const backend = new URL(process.env.RESYNC_API_URL || "http://127.0.0.1:8000");

/** @type {import("next").NextConfig} */
const config = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backend.origin}/api/:path*` }];
  },
};

export default config;
