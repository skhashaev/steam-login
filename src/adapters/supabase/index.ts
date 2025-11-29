import { SteamAuth, SteamAuthOptions } from '../../core/steam-auth';

export type SteamAuthResult =
  | { type: 'redirect'; response: Response }
  | { type: 'success'; steamId: string }
  | { type: 'error'; error: Error };

export class SupabaseSteamAuth {
  private steamAuth: SteamAuth;

  constructor(options: SteamAuthOptions) {
    this.steamAuth = new SteamAuth(options);
  }

  /**
   * Creates a Response that redirects the user to Steam login.
   */
  public redirect(): Response {
    const url = this.steamAuth.getRedirectUrl();
    return new Response(null, {
      status: 302,
      headers: {
        Location: url,
      },
    });
  }

  /**
   * Verifies the request from Steam.
   * @param request The Request object from the Edge Function.
   * @returns The Steam ID if successful, otherwise null.
   */
  public async verify(request: Request): Promise<string | null> {
    return this.steamAuth.verify(request.url);
  }

  /**
   * Handles the incoming request and determines whether to redirect or verify.
   * This simplifies usage by abstracting the check for openid parameters.
   * 
   * @param request The Request object from the Edge Function.
   * @returns A result object indicating the action taken (redirect, success, or error).
   */
  public async handleRequest(request: Request): Promise<SteamAuthResult> {
    const url = new URL(request.url);

    // If openid.mode is present, it's a callback from Steam
    if (url.searchParams.has('openid.mode')) {
      try {
        const steamId = await this.verify(request);
        if (steamId) {
          return { type: 'success', steamId };
        }
        return { type: 'error', error: new Error('Steam authentication failed') };
      } catch (error) {
        return { type: 'error', error: error instanceof Error ? error : new Error(String(error)) };
      }
    }

    // Otherwise, treat it as a login attempt and redirect
    return { type: 'redirect', response: this.redirect() };
  }
}
