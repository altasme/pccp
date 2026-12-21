// Production Worker: the website API, then Workers Static Assets for everything else (see wrangler.jsonc).
import { handleApi, isApi, type ApiEnv } from "./api";

interface Env extends ApiEnv { ASSETS: { fetch(r: Request): Promise<Response> } }

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (isApi(url)) return handleApi(request, env);
    return env.ASSETS.fetch(request);
  },
};
