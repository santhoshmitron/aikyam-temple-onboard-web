/** @type {import('next').NextConfig} */
const nextConfig = {
  // Removed static export to allow middleware
  // output: 'export', // 👈 Commented out to allow middleware
  images: {
    domains: ['localhost', 'cdn.aikyam.com'],
  },
  // Handlers live under /api/image/* (stable in dev). Keep /image/* aliases matching the media service paths.
  async rewrites() {
    return [
      { source: '/image/presign', destination: '/api/image/presign' },
      { source: '/image/complete', destination: '/api/image/complete' },
    ]
  },
}

module.exports = nextConfig
