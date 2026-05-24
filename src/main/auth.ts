import { shell } from 'electron'
import { OAuth2Client } from 'google-auth-library'
import * as http from 'http'
import * as net from 'net'
import * as url from 'url'
import { saveAuth, clearAuth, getStoredAuth } from './store'
import { GOOGLE_CLIENT_ID as CLIENT_ID, GOOGLE_CLIENT_SECRET as CLIENT_SECRET } from './credentials'

const SCOPES = [
  'https://www.googleapis.com/auth/tasks',
  'openid',
  'email',
  'profile',
]

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address()
      srv.close()
      if (addr && typeof addr === 'object') {
        resolve(addr.port)
      } else {
        reject(new Error('Could not get free port'))
      }
    })
  })
}

export async function login(): Promise<{
  email: string
  photoUrl: string
  displayName: string
  client: OAuth2Client
}> {
  const port = await getFreePort()
  const redirectUri = `http://127.0.0.1:${port}`
  const client = new OAuth2Client({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET, redirectUri })

  const authUrl = client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  })

  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      const parsed = url.parse(req.url ?? '', true)
      const code = parsed.query['code'] as string | undefined
      const error = parsed.query['error'] as string | undefined

      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end('<html><body><h2>You can close this tab and return to Pomodoro.</h2></body></html>')
      server.close()

      if (error || !code) {
        reject(new Error(error ?? 'No code received'))
        return
      }

      try {
        const { tokens } = await client.getToken(code)
        client.setCredentials(tokens)

        // Fetch user profile
        const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        })
        const info = await infoRes.json() as { email: string; picture: string; name: string }

        saveAuth({
          refreshToken: tokens.refresh_token ?? '',
          email: info.email,
          photoUrl: info.picture,
          displayName: info.name,
        })

        resolve({ email: info.email, photoUrl: info.picture, displayName: info.name, client })
      } catch (err) {
        reject(err)
      }
    })

    server.listen(port, '127.0.0.1', () => {
      shell.openExternal(authUrl)
    })

    server.on('error', reject)
    // Timeout after 5 minutes
    setTimeout(() => { server.close(); reject(new Error('Auth timeout')) }, 5 * 60 * 1000)
  })
}

export async function restoreSession(): Promise<OAuth2Client | null> {
  const stored = getStoredAuth()
  if (!stored?.refreshToken) return null

  const client = new OAuth2Client({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET })
  client.setCredentials({ refresh_token: stored.refreshToken })

  try {
    await client.getAccessToken()
    return client
  } catch (err: any) {
    // Only clear stored auth for definitive "token is invalid" errors.
    // Don't clear on transient network errors or server errors.
    const isInvalidGrant =
      err?.response?.data?.error === 'invalid_grant' ||
      err?.message?.includes('invalid_grant')
    if (isInvalidGrant) clearAuth()
    return null
  }
}

export function logout() {
  clearAuth()
}
