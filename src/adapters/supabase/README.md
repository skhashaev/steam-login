# Using Steam Login with Supabase Edge Functions

This library provides a `SupabaseSteamAuth` adapter specifically designed for Supabase Edge Functions.

## Installation

### For Deno (Supabase Edge Functions)

```typescript
import { SupabaseSteamAuth } from "npm:@skhashaev/steam-login";
```

### For Node.js

```bash
npm install @skhashaev/steam-login
```

Then import:

```typescript
import { SupabaseSteamAuth } from "@skhashaev/steam-login";
```

## Usage

### Simplified Usage (Recommended)

The `handleRequest` method automatically detects if the request is a login attempt or a callback from Steam.

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { SupabaseSteamAuth } from "npm:@skhashaev/steam-login";

const REALM = "https://your-project.functions.supabase.co";
const RETURN_URL = `${REALM}/steam-auth`;

serve(async (req) => {
  const steamAuth = new SupabaseSteamAuth({
    realm: REALM,
    returnUrl: RETURN_URL,
  });

  const result = await steamAuth.handleRequest(req);

  switch (result.type) {
    case "redirect":
      // User is being redirected to Steam
      return result.response;

    case "success":
      // Login successful! result.steamId contains the 64-bit Steam ID
      return new Response(`Login successful! Steam ID: ${result.steamId}`, {
        headers: { "Content-Type": "text/plain" },
      });

    case "error":
      // Something went wrong
      return new Response(`Error: ${result.error.message}`, { status: 401 });
  }
});
```

### Manual Usage

If you need more control over the flow, you can use `redirect()` and `verify()` manually.

```typescript
// ... setup as above

serve(async (req) => {
  const steamAuth = new SupabaseSteamAuth({
    realm: REALM,
    returnUrl: RETURN_URL,
  });
  const url = new URL(req.url);

  // 1. Redirect to Steam
  if (url.searchParams.get("action") === "login") {
    return steamAuth.redirect();
  }

  // 2. Verify Callback
  if (url.searchParams.get("openid.mode")) {
    const steamId = await steamAuth.verify(req);
    if (steamId) {
      return new Response(`Login successful! Steam ID: ${steamId}`);
    }
    return new Response("Login failed", { status: 401 });
  }

  // ... show login button
});
```
