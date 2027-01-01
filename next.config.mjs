/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  reactCompiler: true,
  async redirects() {
    return [{ source: "/accounts", destination: "/", permanent: false }];
  },
};

export default nextConfig;
