/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
    // Keep @imgly/background-removal (ESM + WASM, uses import.meta.url)
    // out of the server bundle; it only runs in the browser.
    serverComponentsExternalPackages: ["@imgly/background-removal"],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push({
        "@imgly/background-removal": "commonjs @imgly/background-removal",
      });
    }
    return config;
  },
};

export default nextConfig;
