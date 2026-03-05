/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  turbopack: {
    resolveAlias: {
      canvas: { browser: '' },
    },
  },
};

module.exports = nextConfig;
