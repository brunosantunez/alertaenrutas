import NextAuth, { CredentialsSignin } from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { authenticateUser, clearLoginFailures, consumeRateLimit, lockLoginFailures, readLoginFailures } from "@alerta/api"
import { z } from "zod"

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

class LoginRateLimited extends CredentialsSignin {
  code = "rate_limited"
}

class LoginInvalid extends CredentialsSignin {
  code: string
  constructor(remaining: number) {
    super()
    this.code = `invalid_${remaining}`
  }
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials)
        if (!parsed.success) return null
        const globalLimit = await consumeRateLimit("login-global", "all", 300, 15 * 60 * 1000)
        if (!globalLimit.allowed) throw new LoginRateLimited("Login limit reached globally; retry after the current 15 minute window")
        const failures = await readLoginFailures(parsed.data.email)
        if (failures.count >= 3) throw new LoginRateLimited("Esperá un minuto antes de volver a intentar.")
        const actor = await authenticateUser(parsed.data.email, parsed.data.password)
        if (!actor) {
          await consumeRateLimit("login-failure", parsed.data.email, 3, 60 * 1000)
          if (failures.count === 2) await lockLoginFailures(parsed.data.email)
          throw new LoginInvalid(2 - failures.count)
        }
        await clearLoginFailures(parsed.data.email)
        return { id: actor.id, name: actor.name, email: actor.email }
      },
    }),
  ],
  callbacks: {
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub
      return session
    },
  },
})
