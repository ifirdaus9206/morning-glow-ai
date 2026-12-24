import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  const isDevServer = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    distDir: isDevServer ? '.next-dev' : '.next',
    reactStrictMode: true,
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: true,
    },
    onDemandEntries: {
      maxInactiveAge: 15 * 1000,
      pagesBufferLength: 2,
    },
    env: {
      NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
        process.env.VITE_GOOGLE_MAPS_API_KEY ||
        '',
    },
    // Allow access to remote image placeholder.
    images: {
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
          port: '',
          pathname: '/**', // This allows any path under the hostname
        },
      ],
    },
    serverExternalPackages: ['@google/genai'],
    outputFileTracingExcludes: {
      '*': ['node_modules/**', '.next-dev/**', 'public/assets/aistudio/**'],
    },
    productionBrowserSourceMaps: false,
    experimental: {
      preloadEntriesOnStart: false,
      serverSourceMaps: false,
      optimizePackageImports: ['lucide-react', 'motion'],
    },
    ...(isDevServer
      ? {
          webpack: (config, { dev }) => {
            // HMR is disabled in AI Studio via DISABLE_HMR env var.
            // Do not modify—file watching is disabled to prevent flickering during agent edits.
            if (dev && process.env.DISABLE_HMR === 'true') {
              config.watchOptions = {
                ignored: /.*/,
              };
            }
            if (dev && config.cache && typeof config.cache === 'object') {
              config.cache.maxMemoryGenerations = 1;
            }
            return config;
          },
        }
      : {}),
  };
}
