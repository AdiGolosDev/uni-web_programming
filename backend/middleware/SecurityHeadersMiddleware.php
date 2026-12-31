<?php

/** Adds headers to every API response that tell the browser to be careful with it. */
class SecurityHeadersMiddleware
{
    public static function before()
    {
        Flight::response()
            // never guess the content type: a JSON answer must not be run as HTML or JavaScript
            ->header('X-Content-Type-Options', 'nosniff')
            // the API must not be shown inside a frame on another site (clickjacking)
            ->header('X-Frame-Options', 'DENY')
            ->header('Referrer-Policy', 'no-referrer')
            // answers can contain personal data, so browsers and Cloudflare must not store them
            ->header('Cache-Control', 'no-store');
    }
}
