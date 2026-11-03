import type { NextConfig } from "next";
import path from 'node:path';

const nextConfig: NextConfig = {
  ...(process.env.CMS_TARGET==='node'?{output:'standalone',distDir:'.next-node',typescript:{tsconfigPath:'tsconfig.node.json'}}:{}),
  outputFileTracingRoot:path.resolve('.'),
  poweredByHeader:false,
};

export default nextConfig;
