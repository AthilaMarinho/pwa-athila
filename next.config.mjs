/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  outputFileTracingIncludes: { '/api/**': ['./drizzle/**'] },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
