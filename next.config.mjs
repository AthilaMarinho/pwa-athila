/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: { '/api/**': ['./drizzle/**'] },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
