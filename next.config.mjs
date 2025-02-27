/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    // !! WARN !!
    // This setting makes development builds fail on TypeScript errors
    // This is similar to production behavior
    ignoreBuildErrors: false,
  },
};


export default nextConfig;
