/** @type {import('next').NextConfig} */
const nextConfig = {
  // Removed static export to allow middleware
  // output: 'export', // 👈 Commented out to allow middleware
  images: {
    domains: ['localhost', 'cdn.aikyam.com'],
  },
}

module.exports = nextConfig
