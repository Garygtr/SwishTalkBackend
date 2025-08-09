import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ['formidable', 'form-data'],
  // Note: bodyParser config is only for pages API routes, not app API routes
  // App routes handle multipart/form-data natively with req.formData()
};

export default nextConfig;
