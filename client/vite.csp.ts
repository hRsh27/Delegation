import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g

const sha256 = (text: string) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`

/**
 * Production builds get a Content-Security-Policy meta tag. Scripts run only from this site or as one of the
 * inline boot scripts in index.html (pinned by hash, so an edit to them updates the policy on the next build).
 * Network, images, media and frames may also reach the API host. Headers a meta tag cannot carry
 * (frame-ancestors, HSTS) are set by the web server: see docs/CICD_DEPLOYMENT.md.
 */
export const contentSecurityPolicy = (apiUrl: string | undefined): Plugin => ({
  name: 'karya-csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => {
      const api = new URL(apiUrl ?? 'http://localhost:5050')
      const socket = `${api.protocol === 'https:' ? 'wss:' : 'ws:'}//${api.host}`
      const hashes = [...html.matchAll(INLINE_SCRIPT)].map((m) => sha256(m[1]))
      const directives = [
        `default-src 'self'`,
        `script-src 'self' ${hashes.join(' ')}`.trim(),
        // React and the toast library set inline styles, and the boot fallback in index.html uses style attributes.
        `style-src 'self' 'unsafe-inline'`,
        `img-src 'self' data: blob: ${api.origin}`,
        `media-src 'self' blob: ${api.origin}`,
        `font-src 'self' data:`,
        `connect-src 'self' blob: data: ${api.origin} ${socket}`,
        // PDF previews open API uploads in a frame.
        `frame-src 'self' blob: ${api.origin}`,
        // The HEIC converter runs in a worker built from a blob.
        `worker-src 'self' blob:`,
        `manifest-src 'self'`,
        `object-src 'none'`,
        `base-uri 'self'`,
        `form-action 'self'`,
        ...(api.protocol === 'https:' ? ['upgrade-insecure-requests'] : []),
      ]
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: directives.join('; ') }, injectTo: 'head-prepend' }]
    },
  },
})
