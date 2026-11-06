import assert from "node:assert/strict"
import test from "node:test"

const baseUrl = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000"

test("la API rechaza una contraseña de registro demasiado corta", async () => {
  const response = await fetch(`${baseUrl}/api/trpc/citizens.register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Prueba", email: "prueba-invalida@ejemplo.test", password: "123" }),
  })
  const result = await response.json()
  assert.equal(response.status, 400)
  assert.equal(result.error.data.code, "BAD_REQUEST")
  assert.match(result.error.message, /password/)
})

test("la API impide consultar el CRM sin sesión", async () => {
  const response = await fetch(`${baseUrl}/api/trpc/organizations.list`)
  const result = await response.json()
  assert.equal(response.status, 401)
  assert.equal(result.error.data.code, "UNAUTHORIZED")
})

test("el login bloquea durante un minuto después de tres contraseñas incorrectas", async () => {
  const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`)
  assert.equal(csrfResponse.status, 200)
  const { csrfToken } = await csrfResponse.json()
  const cookie = csrfResponse.headers.get("set-cookie")?.split(";")[0]
  assert.ok(cookie)
  const email = `prueba-login-${Date.now()}@ejemplo.test`

  for (const expectedCode of ["invalid_2", "invalid_1", "invalid_0", "rate_limited"]) {
    const response = await fetch(`${baseUrl}/api/auth/callback/credentials`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "X-Auth-Return-Redirect": "1", cookie },
      body: new URLSearchParams({ email, password: "contraseña-incorrecta", csrfToken, callbackUrl: `${baseUrl}/login` }),
    })
    assert.equal(response.status, 200)
    const { url } = await response.json()
    assert.equal(new URL(url).searchParams.get("code"), expectedCode)
  }
})
