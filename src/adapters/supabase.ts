import { SteamAuth, SteamAuthOptions } from '../core/steam-auth';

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
   * @returns The Steam ID if successful, null otherwise.
   */
  public async verify(request: Request): Promise<string | null> {
    return this.steamAuth.verify(request.url);
  }
}
