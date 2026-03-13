/** @type {import('next').NextConfig} */
const nextConfig = {
  // 支持流式响应
  experimental: {
    serverActions: true,
  },
};

module.exports = nextConfig;
