# Using Steam Login with Supabase Edge Functions

This library provides a `SupabaseSteamAuth` adapter specifically designed for Supabase Edge Functions.

## Installation

Since this is a local library, you can copy the `src` folder to your Supabase functions shared directory or publish it to a private registry.
If you are using Deno (Supabase Edge Functions default), you might need to adjust imports or use a bundler, but the code is standard TypeScript.

## Usage

1. Import `SupabaseSteamAuth`.
2. Initialize it with your Realm (your site URL) and Return URL (where Steam redirects back to).
3. Handle the redirect and verification.

### Example Edge Function

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// Adjust the import path to where you placed the library files
// For example, if you put them in a 'shared' folder:
import { SupabaseSteamAuth } from "../shared/steam-login/adapters/supabase.ts";

const REALM = "https://your-project.functions.supabase.co";
// The return URL must match the URL of this function (or the specific route)
const RETURN_URL = `${REALM}/steam-auth`;

serve(async (req) => {
  const steamAuth = new SupabaseSteamAuth({
    realm: REALM,
    returnUrl: RETURN_URL,
  });

  const url = new URL(req.url);

  // 1. Redirect to Steam
  // Example: GET /steam-auth?action=login
  if (url.searchParams.get("action") === "login") {
    return steamAuth.redirect();
  }

  // 2. Verify Callback
  // Steam redirects back with openid parameters
  if (url.searchParams.get("openid.mode")) {
    const steamId = await steamAuth.verify(req);
    if (steamId) {
      // Login successful!
      // Here you would typically create a Supabase session or JWT for the user
      return new Response(`Login successful! Steam ID: ${steamId}`, {
        headers: { "Content-Type": "text/plain" },
      });
    } else {
      return new Response("Login failed", { status: 401 });
    }
  }

  return new Response(
    `
    <h1>Steam Auth</h1>
    <a href="?action=login">Login with Steam</a>
  `,
    {
      headers: { "Content-Type": "text/html" },
      status: 200,
    }
  );
});
```

## Notes

- Ensure your `returnUrl` matches exactly what you send to Steam.
- Supabase Edge Functions run on Deno, so ensure the library code is compatible (this library uses standard Web APIs like `fetch`, `Request`, `Response`, `URL` which are supported).
