/** @type {import('next').NextConfig} */
const nextConfig = {
  // Published @lololabs/easyblocks-editor@1.0.0 clears iframe.src on cleanup;
  // disabling Strict Mode double-effect avoids blanking #shopstory-canvas in `next dev`.
  // Fixed in monorepo source (`packages/editor/src/Editor.tsx`) via `!iframe.isConnected`.
  reactStrictMode: false,
};

export default nextConfig;
