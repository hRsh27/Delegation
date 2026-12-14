import type { NextFunction, Request, Response } from "express"
import helmet from "helmet"

const TWO_YEARS_SECONDS = 63_072_000

// The API never renders a page, so no browser feature is ever needed from one of its responses.
const PERMISSIONS_POLICY = "accelerometer=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), browsing-topics=()"

/**
 * Headers for every API response. JSON needs nothing from the browser, so the policy blocks everything,
 * including being framed. HSTS pins HTTPS for two years on this host and its subdomains.
 */
export const apiSecurityHeaders = () => {
    const base = helmet({
        contentSecurityPolicy: {
            useDefaults: false,
            directives: {
                defaultSrc: ["'none'"],
                baseUri: ["'none'"],
                formAction: ["'none'"],
                frameAncestors: ["'none'"],
            },
        },
        // Photos and files are shown on the app's own domain, so they must stay loadable from another origin.
        crossOriginResourcePolicy: { policy: "cross-origin" },
        strictTransportSecurity: { maxAge: TWO_YEARS_SECONDS, includeSubDomains: true, preload: true },
        xFrameOptions: { action: "deny" },
        referrerPolicy: { policy: "no-referrer" },
    })
    return (req: Request, res: Response, next: NextFunction) => {
        res.setHeader("Permissions-Policy", PERMISSIONS_POLICY)
        base(req, res, next)
    }
}

/**
 * Uploaded files open on their own (a photo, a PDF) and inside the app's PDF preview frame. Scripts stay
 * blocked, so an uploaded SVG or HTML file cannot run code, and only the app itself may frame them.
 */
export const uploadSecurityHeaders = (clientUrl: string) => {
    const policy = [
        "default-src 'none'",
        "img-src 'self' data:",
        "media-src 'self'",
        "style-src 'unsafe-inline'",
        "base-uri 'none'",
        "form-action 'none'",
        `frame-ancestors 'self' ${new URL(clientUrl).origin}`,
    ].join("; ")
    return (_req: Request, res: Response, next: NextFunction) => {
        res.setHeader("Content-Security-Policy", policy)
        // frame-ancestors above replaces it; X-Frame-Options cannot name another origin.
        res.removeHeader("X-Frame-Options")
        next()
    }
}
