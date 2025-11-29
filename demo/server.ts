import { createServer, IncomingMessage, ServerResponse } from 'http';
import { exec } from 'child_process';
import { SteamAuth } from '../src/core/steam-auth';

const PORT = 3000;
const REALM = `http://localhost:${PORT}`;
const RETURN_URL = `http://localhost:${PORT}/auth/steam/callback`;

const steamAuth = new SteamAuth({
  realm: REALM,
  returnUrl: RETURN_URL,
});

const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);

  if (url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <html>
      <head>
        <title>Steam Login Demo</title>
        <style>
          body { font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background-color: #1b2838; color: white; }
          .container { text-align: center; padding: 2rem; background: #171a21; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); }
          h1 { margin-bottom: 2rem; }
          a { color: #66c0f4; text-decoration: none; }
          a:hover { text-decoration: underline; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Steam Login Demo</h1>
          <a href="/auth/steam"><img src="https://community.cloudflare.steamstatic.com/public/images/signinthroughsteam/sits_01.png" alt="Sign in through Steam" /></a>
        </div>
      </body>
      </html>
    `);
  } else if (url.pathname === '/auth/steam') {
    const redirectUrl = steamAuth.getRedirectUrl();
    res.writeHead(302, { Location: redirectUrl });
    res.end();
  } else if (url.pathname === '/auth/steam/callback') {
    try {
      const steamId = await steamAuth.verify(url.toString());
      if (steamId) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <html>
          <head>
            <title>Login Successful</title>
            <style>
              body { font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background-color: #1b2838; color: white; }
              .container { text-align: center; padding: 2rem; background: #171a21; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); }
              h1 { color: #a4d007; }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Login Successful!</h1>
              <p>Your Steam ID is: <strong>${steamId}</strong></p>
              <p><a href="/" style="color: #66c0f4;">Go back</a></p>
            </div>
          </body>
          </html>
        `);
      } else {
        res.writeHead(401, { 'Content-Type': 'text/html' });
        res.end(`
          <html>
          <body style="background-color: #1b2838; color: white; font-family: sans-serif; text-align: center; padding-top: 50px;">
            <h1>Login Failed</h1>
            <a href="/" style="color: #66c0f4;">Go back</a>
          </body>
          </html>
        `);
      }
    } catch (error) {
      console.error(error);
      res.writeHead(500, { 'Content-Type': 'text/html' });
      res.end(`<h1>Error</h1><p>${error}</p>`);
    }
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  const start = (process.platform == 'darwin'? 'open': process.platform == 'win32'? 'start': 'xdg-open');
  exec(`${start} http://localhost:${PORT}`);
});
