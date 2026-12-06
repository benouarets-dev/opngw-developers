// OpenNext for Cloudflare (`opennextjs-cloudflare build`): pages render on demand in the worker and
// land in the incremental cache, a KV namespace (binding NEXT_INC_CACHE_KV, the resource
// `next-cache` in opngw.yaml). The content is bundled per build and the cache keys carry the
// build id, so a cached page never needs revalidation: no queue and no tag cache.
import { defineCloudflareConfig } from "@opennextjs/cloudflare"
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache"

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
})
