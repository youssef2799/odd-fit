import {defineConfig, loadEnv} from 'vite';
import react from '@vitejs/plugin-react';

// In `npm run dev`, serve the Vercel functions in /api (reviews, returns) from the same server.
// Their secrets (SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET) are read from .env.local and never bundled.
function devApi(env) {
  return {
    name: 'odd-fit-dev-api',
    configureServer(server) {
      for (const [k, v] of Object.entries(env)) if (k.startsWith('SHOPIFY_') || k.startsWith('VITE_SHOPIFY_') || k === 'RETURN_WINDOW_DAYS') process.env[k] ??= v;
      server.middlewares.use(async (req, res, next) => {
        const m = req.url.match(/^\/api\/([a-z-]+)(?:\?|$)/);
        if (!m) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.js`);
          await mod.default(req, res);
        } catch (e) {
          server.config.logger.error(String(e?.stack || e));
          res.statusCode = 404; res.end(JSON.stringify({error: 'Not found'}));
        }
      });
    },
  };
}

export default defineConfig(({mode}) => ({plugins: [react(), devApi(loadEnv(mode, process.cwd(), ''))]}));
