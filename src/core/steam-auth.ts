export interface SteamAuthOptions {
  realm: string;
  returnUrl: string;
}

export class SteamAuth {
  private realm: string;
  private returnUrl: string;

  constructor(options: SteamAuthOptions) {
    this.realm = options.realm;
    this.returnUrl = options.returnUrl;
  }

  /**
   * Generates the Steam OpenID login URL.
   */
  public getRedirectUrl(): string {
    const params = new URLSearchParams({
      'openid.ns': 'http://specs.openid.net/auth/2.0',
      'openid.mode': 'checkid_setup',
      'openid.return_to': this.returnUrl,
      'openid.realm': this.realm,
      'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
      'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
    });
    return `https://steamcommunity.com/openid/login?${params.toString()}`;
  }

  /**
   * Verifies the Steam OpenID assertion.
   * @param requestUrl The full URL that the user was redirected back to (including query params).
   * @returns The Steam ID (64-bit integer as string) if successful, or null if verification fails.
   */
  public async verify(requestUrl: string): Promise<string | null> {
    // Parse the URL to get query parameters
    // We assume requestUrl is the full URL. If it's just the search string, we might need to handle that.
    // To be safe, if it doesn't start with http, we can prepend a dummy base.
    let url: URL;
    try {
      url = new URL(requestUrl);
    } catch (e) {
      // If it fails, maybe it's just the path + query or just query
      // Try adding a dummy base
      try {
        url = new URL(requestUrl, 'http://dummy.com');
      } catch (e2) {
        throw new Error('Invalid URL provided for verification');
      }
    }

    const params = url.searchParams;

    if (params.get('openid.mode') !== 'id_res') {
      return null;
    }

    // Validate parameters
    // We need to send back all parameters with mode set to check_authentication
    const validationParams = new URLSearchParams();
    params.forEach((value, key) => {
      validationParams.append(key, value);
    });
    validationParams.set('openid.mode', 'check_authentication');

    try {
      const response = await fetch('https://steamcommunity.com/openid/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: validationParams.toString(),
      });

      if (!response.ok) {
        return null;
      }

      const text = await response.text();
      
      // Check for is_valid:true
      // The response format is key:value\nkey:value
      if (text.includes('is_valid:true')) {
        // Extract Steam ID from claimed_id
        // http://steamcommunity.com/openid/id/76561198000000000
        const claimedId = params.get('openid.claimed_id');
        if (claimedId) {
          const matches = claimedId.match(/https?:\/\/steamcommunity\.com\/openid\/id\/(\d+)/);
          if (matches && matches[1]) {
            return matches[1];
          }
        }
      }
    } catch (error) {
      console.error('Steam OpenID verification failed:', error);
      return null;
    }

    return null;
  }
}
