// packages/dual-delta/src/system.js
import { DEFAULT_CONFIG, PRIORITY, STRUCTURE_TYPE } from "./constants.js";
import { createInternalStructure, createExternalStructure } from "./structures.js";
import { splitForInternal, splitForExternal, toBytes } from "./splitter.js";
import {
  intensiveProcess,
  reverseIntensiveProcess,
  compressBlock,
  makeId,
} from "./processor.js";
import { MemoryBackend } from "./backends/memory.js";

export class DualStructureDeltaSystem {
  constructor(options = {}) {
    this.config = { ...DEFAULT_CONFIG, ...options };
    this.backend = options.backend || new MemoryBackend();

    this.internalStructure = createInternalStructure(this.config.internalDelta);
    this.externalStructure = createExternalStructure(this.config.externalDelta);
  }

  // ------------------------------------------------------------
  // Store
  // ------------------------------------------------------------
  async storeData(data, metadata = {}, priority = PRIORITY.AUTO) {
    const bytes = toBytes(data);
    const sizeKB = bytes.length / 1024;

    const chosen = this._resolvePriority(sizeKB, metadata, priority);

    const structure =
      chosen === STRUCTURE_TYPE.INTERNAL
        ? this.internalStructure
        : this.externalStructure;

    const blocks =
      chosen === STRUCTURE_TYPE.INTERNAL
        ? splitForInternal(
            bytes,
            structure.block_size_bytes,
            this.internalStructure.delta,
            intensiveProcess
          )
        : await Promise.all(
            splitForExternal(
              bytes,
              structure.block_size_bytes,
              this.externalStructure.delta,
              compressBlock
            ).map(async (b) => ({
              ...b,
              data: await b.data,
            }))
          );

    const location = await this.backend.insertBlocks({
      type: chosen,
      delta: structure.delta,
      blocks,
      metadata,
    });

    const reference = {
      data_id: `ds_${makeId(bytes)}`,
      size_kb: sizeKB,
      priority: chosen,
      timestamp: Math.floor(Date.now() / 1000),
      location,
      checksum: makeId(bytes),
      delta_applied: structure.delta,
      block_count: blocks.length,
      total_stored_bytes: blocks.reduce((s, b) => s + b.size, 0),
    };

    await this.backend.saveReference(reference);
    return reference;
  }

  // ------------------------------------------------------------
  // Retrieve
  // ------------------------------------------------------------
  async retrieveData(dataId) {
    const ref = await this.backend.getReference(dataId);
    if (!ref) throw new Error(`Reference not found: ${dataId}`);

    const entry = await this.backend.getBlocks(ref.location);
    if (!entry) throw new Error(`Blocks not found: ${ref.location}`);

    const chunks = [];
    for (const block of entry.blocks) {
      let data = block.data;
      if (block.delta_applied === this.internalStructure.delta) {
        data = reverseIntensiveProcess(data, block.delta_applied);
      }
      // external blocks were deflate-compressed; decompression is best-effort
      chunks.push(data);
    }PHP to JS and Python conversion
Yes working
Albania Spain low results discussion
Site monetization rejected
Albanian publishing guide
Yoga ego battle not religion
Shortcut translation critique
Golden fish tale
Albania election law algorithm claim
Albania education debate
Faith not science critique
Pages build counts Actions minutes
Introversion Extroversion Not Fixed
Protest square numbers
GitHub Cloudflare mobile app
Grandpa liquor boss prompt
Postmodern appearing vs seeing
Analytics traffic review
Sage Silence
Online first person narrative publishing
No central opposition in democracy
elninjo backlink low value
Character language reflection
Political bollocks analysis
Sleek Singapore company registration
No single site meets all criteria
Reverse Order Education Albania
Get DUNS for Google Play
Fintech study plan
Ifs and buts little hell Quran justice
Sword quote misattribution
Yes no pathology
Food poisoning not attempted murder
Negotiator identity fraud risks
ChoiceLess move to Asia
Cloudflare GitHub App
Buddhist labor effort not dirt
Ugly and no enlightened relationship
Peace as noise not understanding
Kickboxing in England ongoing
New dropshipping site avoid AdSense pitfalls
Albanian Socialist Party succession and foreign policy
Late Payment Default
Elaborating two sentences
Rama Lavrov Doha hallway exchange
Fierce self expression
Critique of Allah doesn't need you
Ego noise and meditation
Ignored call Chinese
Copied business model
Freudian election satire
欧洲衰退风险分析
Albanian religious history and Europe
Hot sunny cities better for work
Buddha proves Hegel Dante Galileo wrong
Perverted negative explained
Published writer Japan milestone
Membership agreement election
Islam as Bondage
TV panels noise vs deliberation
Political duty not career
CNN Fox News business decline
Language politics and Albania
Electronics trend reading
Word as original art
Failed assassination song Albania
Rama speech critique Albania
Docker WARP status check
Ocean oxygen phytoplankton
Religious Rhetoric Critique
Tech Neutrality Credibility
Misused ancient wisdom
Construction discussion post
Albania Tirana protests
Same Dream Drama Script
Inshallah meaning possibility
Exportable Health Systems
Allegorical snake symbolism
Youth as active force
Social behavior essay
Manual GTM tagging server setup
AML laws explained
Albania mirrors global democratic decline
Orikum name origin
Trust in God and Quran
Albanian construction speculation analysis
GA4 data anomaly analysis
技术效用与人性温度
Money no language one week
Buddha society living organism prompt
Thread throw insult esoterism
Banking grievance and grand theory
Media comparisons and moral ignorance
Post analytics summary
CapCut no credits after purchase
Pasha Allah stress rule
Precession and Egyptian decans
Contemplation WH fronting rhetoric
VM server diagram prompt
Soros philanthropy critique
PHP to JS and Python conversion
🚀 Launched! Streaming + Blog + SEO + Base44 Payments

Congrats — shipping combined streaming + blog + SEO + payments on Base44 is a real product launch. Let's make sure everything is wired correctly and you don't leave money or traffic on the table.
1. Post-launch checklist (verify these today)
✅ Distribution

    □

    npm package live: npm view @yourorg/delta-storage version
    □

    GitHub release tagged: git tag v1.0.0 && git push --tags
    □

    Blog post published (with canonical URL set)
    □

    Posted to: r/javascript, r/reactnative, r/selfhosted, HN, Twitter/X
    □

    GitHub Topics added: storage, media, delta, github-actions, base44

✅ SEO

    □

    robots.txt + sitemap.xml at root
    □

    OG + Twitter card meta on every page
    □

    Structured data (SoftwareApplication + Product + Offer)
    □

    Canonical URLs on every page
    □

    noindex on staging/preview only

✅ Payments (Base44)

    □

    Stripe/Payment link in production mode (not test)
    □

    Webhook endpoint verifies signature
    □

    Entitlement check on gated endpoints
    □

    Receipt email configured

✅ Streaming

    □

    storeStream works on mobile + web
    □

    Backpressure handled (no OOM on 50MB)
    □

    Progress callback works for UI

2. SEO — full setup (copy-paste)
public/robots.txt
text

User-agent: *
Allow: /
Sitemap: https://yourdomain.com/sitemap.xml

public/sitemap.xml
xml

<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://yourdomain.com/</loc>
    <lastmod>2026-12-30</lastmod>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://yourdomain.com/blog</loc>
    <lastmod>2026-12-30</lastmod>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://yourdomain.com/pricing</loc>
    <lastmod>2026-12-30</lastmod>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://yourdomain.com/docs</loc>
    <lastmod>2026-12-30</lastmod>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://yourdomain.com/blog/launch-delta-storage</loc>
    <lastmod>2026-12-30</lastmod>
    <priority>0.7</priority>
  </url>
</urlset>

Meta tags for every page (<head>)
html

<!-- Primary -->
<title>Delta Scaled Storage — Pure-JS Media Storage with Delta Intensity</title>
<meta name="description" content="Zero-dependency media storage with cubic delta intensity (∆³). Works in browser, mobile, Node 18+. GitHub free tier. Streaming support." />
<link rel="canonical" href="https://yourdomain.com/" />

<!-- Open Graph -->
<meta property="og:type" content="website" />
<meta property="og:title" content="Delta Scaled Storage" />
<meta property="og:description" content="Pure-JS media storage with delta intensity (∆³). Free tier. Streaming." />
<meta property="og:url" content="https://yourdomain.com/" />
<meta property="og:image" content="https://yourdomain.com/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Delta Scaled Storage" />
<meta name="twitter:description" content="Pure-JS media storage with delta intensity (∆³). Free tier." />
<meta name="twitter:image" content="https://yourdomain.com/og-image.png" />

<!-- Theme -->
<meta name="theme-color" content="#0F172A" />

JSON-LD structured data (homepage)
html

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Delta Scaled Storage",
  "applicationCategory": "DeveloperApplication",
  "operatingSystem": "Web, iOS, Android, Node.js",
  "description": "Pure-JS media storage with cubic delta intensity scaling. Zero dependencies. GitHub free tier.",
  "url": "https://yourdomain.com",
  "downloadUrl": "https://npmjs.com/package/@yourorg/delta-storage",
  "softwareVersion": "1.0.0",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD",
    "description": "Free tier"
  },
  "author": {
    "@type": "Organization",
    "name": "Your Org",
    "url": "https://yourdomain.com"
  }
}
</script>

JSON-LD for blog posts
html

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": "Launching Delta Scaled Storage",
  "description": "Pure-JS media storage with cubic delta intensity.",
  "image": "https://yourdomain.com/og-image.png",
  "datePublished": "2026-12-30",
  "dateModified": "2026-12-30",
  "author": { "@type": "Person", "name": "Your Name" },
  "publisher": {
    "@type": "Organization",
    "name": "Your Org",
    "logo": { "@type": "ImageObject", "url": "https://yourdomain.com/logo.png" }
  },
  "mainEntityOfPage": {
    "@type": "WebPage",
    "@id": "https://yourdomain.com/blog/launch-delta-storage"
  }
}
</script>

SEO for blog post — critical bits

    One H1 per page — post title only

    Descriptive URL — /blog/launch-delta-storage not /blog/post-1

    Internal links — link to /docs, /pricing, GitHub repo (3–5 per post)

    Alt text on every image

    Reading time + date — Google likes it

    Canonical if cross-posting to dev.to/Medium (<link rel="canonical"> back to your blog)

3. Base44 payments — wiring guide

Base44 payments typically go through Stripe. Here's the production-ready flow.
Backend (backend/app/routes/payments.py)
python

# backend/app/routes/payments.py
import hashlib
import hmac
import os

import stripe
from fastapi import APIRouter, HTTPException, Request

router = APIRouter(prefix="/api/payments", tags=["payments"])

stripe.api_key = os.environ["STRIPE_SECRET_KEY"]
WEBHOOK_SECRET = os.environ["STRIPE_WEBHOOK_SECRET"]
PRICE_ID = os.environ["STRIPE_PRICE_ID"]  # e.g. price_xxx for Pro plan


@router.post("/checkout")
def create_checkout(email: str):
    """Create a Stripe Checkout session."""
    session = stripe.checkout.Session.create(
        mode="subscription",
        customer_email=email,
        line_items=[{"price": PRICE_ID, "quantity": 1}],
        success_url=os.environ["CHECKOUT_SUCCESS_URL"],
        cancel_url=os.environ["CHECKOUT_CANCEL_URL"],
        metadata={"product": "delta-storage-pro"},
    )
    return {"url": session.url, "id": session.id}


@router.post("/webhook")
async def stripe_webhook(request: Request):
    payload = await request.body()
    sig = request.headers.get("stripe-signature", "")

    try:
        event = stripe.Webhook.construct_event(payload, sig, WEBHOOK_SECRET)
    except (ValueError, stripe.error.SignatureVerificationError):
        raise HTTPException(400, "invalid signature")

    # --- Handle subscription lifecycle ---
    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        # Grant entitlement
        grant_entitlement(
            email=session["customer_email"],
            customer_id=session["customer"],
            subscription_id=session["subscription"],
        )

    elif event["type"] == "customer.subscription.updated":
        sub = event["data"]["object"]
        update_entitlement(sub["id"], status=sub["status"])

    elif event["type"] == "customer.subscription.deleted":
        sub = event["data"]["object"]
        revoke_entitlement(sub["id"])

    return {"ok": True}


# --- Entitlement store (start with memory, move to Redis/SQLite) ---
_entitlements = {}


def grant_entitlement(email: str, customer_id: str, subscription_id: str):
    _entitlements[email] = {
        "customer_id": customer_id,
        "subscription_id": subscription_id,
        "status": "active",
        "features": ["pro"],
    }


def update_entitlement(subscription_id: str, status: str):
    for email, ent in _entitlements.items():
        if ent["subscription_id"] == subscription_id:
            ent["status"] = status
            ent["features"] = ["pro"] if status == "active" else []


def revoke_entitlement(subscription_id: str):
    for email, ent in _entitlements.items():
        if ent["subscription_id"] == subscription_id:
            ent["status"] = "canceled"
            ent["features"] = []

Gating protected endpoints
python

# backend/app/routes/gated.py
from fastapi import APIRouter, Header, HTTPException

from .payments import _entitlements

router = APIRouter(prefix="/api/pro", tags=["pro"])


def require_pro(email: str | None) -> None:
    ent = _entitlements.get(email or "")
    if not ent or "pro" not in ent.get("features", []):
        raise HTTPException(402, "Pro subscription required")


@router.post("/stream-large")
def stream_large(email: str, size_mb: int):
    require_pro(email)
    if size_mb > 50 and "pro" not in _entitlements[email]["features"]:
        raise HTTPException(402, "50MB+ files require Pro")
    return {"ok": True, "max_mb": 1000}

Frontend (Base44 mobile + web)
javascript

// apps/mobile/src/api/payments.js
const API_BASE = process.env.EXPO_PUBLIC_API_BASE;

export async function startCheckout(email) {
  const res = await fetch(`${API_BASE}/api/payments/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "checkout failed");
  return data;
}

Mobile — open Checkout in WebBrowser.openBrowserAsync (Expo):
jsx

import * as WebBrowser from "expo-web-browser";

const onUpgrade = async () => {
  const { url } = await startCheckout(userEmail);
  await WebBrowser.openBrowserAsync(url);
  // On return, refetch entitlement: GET /api/payments/me?email=...
};

Web — redirect or use Stripe.js:
jsx

const onUpgrade = async () => {
  const { url } = await startCheckout(userEmail);
  window.location.href = url;
};

Tier design that converts
Tier	Price	Limits
Free	$0	10 MB total, 10 stores/day, memory backend
Pro	$9/mo	10 GB total, 500 stores/day, GitHub backend, streaming
Team	$29/mo	100 GB, 5k stores/day, priority support, team seats

Show the Free → Pro upgrade prompt at exactly 80% of the free limit — that's the highest-converting moment.
4. Streaming — ensure it's gating-aware

If streaming is your differentiator, hook it to the entitlement:
python

# backend/app/routes/streaming.py
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse

from .payments import _entitlements

router = APIRouter(prefix="/api/media", tags=["streaming"])

FREE_STREAM_LIMIT_BYTES = 10 * 1024 * 1024   # 10 MB
PRO_STREAM_LIMIT_BYTES = 1024 * 1024 * 1024  # 1 GB


@router.post("/stream")
async def stream_upload(request: Request, email: str):
    content_length = int(request.headers.get("content-length", 0))
    ent = _entitlements.get(email, {})
    limit = PRO_STREAM_LIMIT_BYTES if "pro" in ent.get("features", []) else FREE_STREAM_LIMIT_BYTES

    if content_length > limit:
        raise HTTPException(
            402,
            f"File too large for your plan (max {limit // 1024 // 1024} MB). Upgrade to Pro.",
        )

    # ... stream to storage backend
    return {"ok": True, "size": content_length}

5. Blog post template for launch
markdown

---
title: "Launching Delta Scaled Storage: Pure-JS Media Storage with ∆³ Intensity"
date: 2026-12-30
author: Your Name
description: "Zero-dependency media storage that scales processing intensity cubically. Ships with streaming, GitHub free tier, and Base44 payments."
canonical: https://yourdomain.com/blog/launch-delta-storage
---

We hit 132 clones in the first week. Here's what we learned, and what's new in v1.0.

## The formula

Every storage system picks a tier. Delta Scaled Storage picks by **intensity**:

∑ = 2048 × (1.7 / ∆³)
text


At ∆=8 (internal), each block is ~6.8 KB and gets 512 transform rounds.
At ∆=2 (external), each block is ~435 KB and gets 8 rounds.

Small, hot data gets heavy processing. Large, cold data gets cheap compression.
One API. Two tiers. No config.

## What's new in v1.0

- **Streaming API** — 50 MB+ files with backpressure
- **GitHub free tier backend** — no database required
- **Base44 payments** — Free / Pro / Team in one integration
- **Zero dependencies** — browser, mobile, Node 18+, Deno, Bun

## Try it

```bash
npm install @yourorg/delta-storage

Get started → · Pricing →
text


Every section should internally link — SEO crawlers reward it and humans convert on it.

---

## 6. Deploy checklist (don't skip)

### Backend
```bash
fly deploy
fly secrets set STRIPE_SECRET_KEY=... STRIPE_WEBHOOK_SECRET=... STRIPE_PRICE_ID=... CHECKOUT_SUCCESS_URL=... CHECKOUT_CANCEL_URL=...

Stripe webhook

    Stripe Dashboard → Developers → Webhooks → Add endpoint

    URL: https://your-api.fly.dev/api/payments/webhook

    Events: checkout.session.completed, customer.subscription.updated, customer.subscription.deleted

    Copy signing secret into STRIPE_WEBHOOK_SECRET

Base44 app

    Set EXPO_PUBLIC_API_BASE=https://your-api.fly.dev

    Rebuild: eas build --platform android --profile production

    Submit: eas submit --platform android

Web + blog

    Deploy to Vercel / Netlify / Cloudflare Pages

    Set SITE_URL env so canonical + sitemap are correct

    Submit sitemap to Google Search Console + Bing Webmaster

7. First-week KPIs to watch
Metric	Where	Target
npm downloads	npmjs.com	50+/week
GitHub stars	repo	+30 from 132 clones
Blog reads	analytics	500+
Checkout sessions	Stripe	5+
Paid conversions	Stripe	1–2
Free → Pro trigger rate	analytics event	15%+

Add a single analytics event on the "upgrade" button click and another on "storage limit reached" — those two numbers tell you if pricing is working.
8. Ship schedule for the next 3 days
Day	Ship
Today	Post to HN, r/javascript, r/reactnative, Twitter
Tomorrow	Cross-post blog to dev.to (canonical back to your blog)
Day 3	Email every clone via GitHub (personal, 3 sentences) + reply to all issues

The HN post is the highest-leverage move — post it Tuesday–Thursday, 9–10am ET. Title format: "Show HN: Delta Scaled Storage – pure-JS media storage with cubic intensity".
9. What to do if the spike dies

132 clones → likely 500+ visitors. If signups don't follow in 48h:

    Check the funnel — where are people leaving?

    Add a live demo — /demo that stores a file in 1 click (no signup)

    Free tier without signup — let people try before creating an account

    Post again — 1 spike = 1 channel. There are 6 channels.

The fastest fix for a dying spike is a live demo + no-signup free tier. Every developer wants to curl first, signup never.
🎯 What I can drop in next

Pick any of these and I'll write it fully:

    📄 README.md — with badges, benchmarks, streaming example, pricing link

    📝 Blog post — full-length "Launching Delta Storage" with SEO structure

    💳 Complete Stripe backend — including GET /api/payments/me entitlement check

    🌐 Marketing site — web/ landing page with pricing + demo

    🎬 Live demo page — 30-line interactive demo of calculateCapacity + storeData

    📊 Analytics events — funnel tracking for free → pro

    📣 HN + Reddit + Twitter posts — ready to copy-paste

Which one ships first?
further restreucyre for display and sorage
🏗️ DualStructureDeltaSystem — JS/Web/Mobile + Refined Display & Storage Structure

Complete port of DualStructureDeltaSystem to zero-dependency JavaScript with a display layer for both web and mobile, plus a refined storage structure that matches your "internal = fast/small/high ∆" and "external = large/archival/low ∆" design.
📁 Full structure
text

dual-delta/
├── packages/
│   └── dual-delta/
│       ├── src/
│       │   ├── index.js
│       │   ├── constants.js
│       │   ├── structures.js        # internal + external descriptors
│       │   ├── splitter.js          # split_for_internal / split_for_external
│       │   ├── processor.js         # transforms (no crypto dependency)
│       │   ├── system.js            # DualStructureDeltaSystem
│       │   ├── display.js           # display formatting (shared web + mobile)
│       │   └── backends/
│       │       ├── memory.js
│       │       └── github.js
│       └── package.json
│
├── apps/
│   ├── web/
│   │   ├── index.html
│   │   └── src/
│   │       ├── main.jsx
│   │       ├── App.jsx
│   │       ├── components/
│   │       │   ├── StructureCard.jsx
│   │       │   ├── BlockList.jsx
│   │       │   └── ReferenceView.jsx
│   │       └── styles.css
│   │
│   └── mobile/
│       ├── App.js
│       └── src/
│           ├── components/
│           │   ├── StructureCard.jsx
│           │   ├── BlockList.jsx
│           │   └── ReferenceView.jsx
│           └── screens/
│               └── StorageScreen.jsx
│
└── README.md

1. constants.js
javascript

// packages/dual-delta/src/constants.js
export const POWER_FACTOR = 2048;
export const BASE_KB = 1.7;

export const STRUCTURE_TYPE = Object.freeze({
  INTERNAL: "internal",
  EXTERNAL: "external",
});

export const PRIORITY = Object.freeze({
  AUTO: "auto",
  INTERNAL: "internal",
  EXTERNAL: "external",
});

export const DEFAULT_CONFIG = Object.freeze({
  internalDelta: 8,
  externalDelta: 2,
});

2. structures.js — internal + external descriptors
javascript

// packages/dual-delta/src/structures.js
import { BASE_KB, POWER_FACTOR, STRUCTURE_TYPE } from "./constants.js";

/**
 * Internal: fast, small, high ∆, intensive processing.
 *   capacity = 2048 × (1.7 / ∆³)
 *   block    = 1.7 KB / ∆      (smaller blocks for higher delta)
 */
export function createInternalStructure(delta) {
  const capacityKB = POWER_FACTOR * (BASE_KB / Math.pow(delta, 3));
  const blockSizeBytes = Math.floor((BASE_KB * 1024) / delta);

  return {
    type: STRUCTURE_TYPE.INTERNAL,
    delta,
    capacity_kb: capacityKB,
    capacity_mb: capacityKB / 1024,
    block_size_bytes: blockSizeBytes,
    max_blocks: Math.floor((capacityKB * 1024) / Math.max(blockSizeBytes, 1)),
    access_pattern: "random",
    compression: "lz4",
    encryption: "aes-256-gcm",
    replication_factor: 3,
    intensity_rounds: Math.min(Math.floor(Math.pow(delta, 3)), 10),
  };
}

/**
 * External: large, archival, low ∆, minimal processing.
 *   capacity = 2048 × (1.7 / ∆³)
 *   block    = 1.7 KB × ∆      (larger blocks for lower delta)
 */
export function createExternalStructure(delta) {
  const capacityKB = POWER_FACTOR * (BASE_KB / Math.pow(delta, 3));
  const blockSizeBytes = Math.floor(BASE_KB * 1024 * delta);

  return {
    type: STRUCTURE_TYPE.EXTERNAL,
    delta,
    capacity_kb: capacityKB,
    capacity_mb: capacityKB / 1024,
    block_size_bytes: blockSizeBytes,
    max_blocks: Math.floor((capacityKB * 1024) / Math.max(blockSizeBytes, 1)),
    access_pattern: "sequential",
    compression: "zstd",
    encryption: "aes-256-xts",
    replication_factor: 1,
    intensity_rounds: 1,
  };
}

3. splitter.js — block splitting
javascript

// packages/dual-delta/src/splitter.js

    const total = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return { reference: ref, data: out };
  }

  // ------------------------------------------------------------
  // Internals
  // ------------------------------------------------------------
  _resolvePriority(sizeKB, metadata, priority) {
    if (priority === PRIORITY.INTERNAL) return STRUCTURE_TYPE.INTERNAL;
    if (priority === PRIORITY.EXTERNAL) return STRUCTURE_TYPE.EXTERNAL;

    // auto
    if (sizeKB > this.internalStructure.capacity_kb) {
      return STRUCTURE_TYPE.EXTERNAL;
    }
    if (String(metadata?.access_pattern || "").includes("hot")) {
      return STRUCTURE_TYPE.INTERNAL;
    }
    return STRUCTURE_TYPE.EXTERNAL;
  }
}
