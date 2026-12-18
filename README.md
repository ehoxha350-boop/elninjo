A licensed, multi-surface cloud CMS for streaming and video.

Elninjo manages streaming content and articles and video, and delivers them across multiple domains and a mobile client from a single CMS. One backend serves every surface — web domains and app alike.
Architecture
text

[Mobile App]
   ├── API calls ──────► [Cloudflare Workers] ──► [CMS Service] ──► [Wix Content]
   │                          │
   │                          ▼
   │                    [Cloudflare Pages]
   │
   └── WebView/direct ──► [App Shell] ──► [Article / Resource Pages]

Design principle: the CMS layer is independent of the Cloudflare edge tier. Cloudflare provides delivery and edge compute; the CMS owns content, streaming, and domain logic — so either tier can be replaced without touching the other.
Current metrics
Surface	Metric
Edge API (Workers)	458 invocations · 0.0% error · P90 CPU 730 µs
Platform requests	10.71k
CI/CD	GitHub → Pages, 28.65 build minutes
GitHub integration	3 tracked repos · 4981/5000 API quota
Domains	3 + mobile app connected
Content origin	Wix blog + posts
Release

    Version: v1.0.0 (GitHub tag)

    License: [fill in — e.g. MIT / custom free license]

    Status: released; audience analytics being finalized (duplicate event firing under fix)

A licensed, multi-surface cloud CMS for streaming and video.

Elninjo manages streaming content and articles, and delivers them across multiple domains and a mobile client from a single CMS. One backend serves every surface — web domains and app alike.
Architecture
text

[Mobile App]
   ├── API calls ──────► [Cloudflare Workers] ──► [CMS Service] ──► [Wix Content]
   │                          │
   │                          ▼
   │                    [Cloudflare Pages]
   │
   └── WebView/direct ──► [App Shell] ──► [Article / Resource Pages]

Design principle: the CMS layer is independent of the Cloudflare edge tier. Cloudflare provides delivery and edge compute; the CMS owns content, streaming, and domain logic — so either tier can be replaced without touching the other.
Current metrics
Surface	Metric
Edge API (Workers)	458 invocations · 0.0% error · P90 CPU 730 µs
Platform requests	10.71k
CI/CD	GitHub → Pages, 28.65 build minutes
GitHub integration	3 tracked repos · 4981/5000 API quota
Domains	3 + mobile app connected
Content origin	Wix blog + posts
Release

    Version: v1.0.0 (GitHub tag)

    License: [fill in — e.g. MIT / custom free license]

    Status: released; audience analytics being finalized (duplicate event firing under fix)

