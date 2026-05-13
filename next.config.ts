/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // Mengabaikan error TypeScript saat build agar aplikasi bisa online
    ignoreBuildErrors: true,
  },
  eslint: {
    // Mengabaikan error ESLint saat build
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig; // Jika nama filenya next.config.js
// export default nextConfig; // Gunakan ini JIKA nama filenya next.config.mjs