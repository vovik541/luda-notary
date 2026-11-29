// Short links: /go/{slug} → counts one click and redirects to a page of this site with ?via=<slug> (api/links.ts).
import type { Env } from '../../api/handler';
import { handleGo } from '../../api/links';

export const onRequest: PagesFunction<Env> = ({ request, env, params, waitUntil }) => handleGo(request, env, String(params['slug'] ?? ''), waitUntil);
