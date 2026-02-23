/** @type {import('next').NextConfig} */
const nextConfig = {
    experimental: {
        serverComponentsExternalPackages: ["pdf-parse", "pdfjs-dist", "@napi-rs/canvas"],
    },
    webpack: (config, { isServer }) => {
        if (isServer) {
            // Don't bundle pdf-parse — let Node.js resolve it at runtime
            config.externals = config.externals || [];
            config.externals.push("pdf-parse", "pdfjs-dist", "@napi-rs/canvas");
        }
        return config;
    },
};

export default nextConfig;
