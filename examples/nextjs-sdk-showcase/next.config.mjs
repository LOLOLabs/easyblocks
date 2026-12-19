/** @type {import('next').NextConfig} */
const nextConfig = {
  // React Strict Mode double-renders the entire visual editor and 6,400-line
  // canvas tree on every edit in `next dev`, which significantly slows editing.
  reactStrictMode: false,
};

export default nextConfig;
