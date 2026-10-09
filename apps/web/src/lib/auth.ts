import NextAuth, { CredentialsSignin } from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { authenticateUser, consumeRateLimit } from "@alerta/api"
import { z } from "zod"

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

class LoginRateLimited extends CredentialsSignin {
  code = "rate_limited"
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
        const accountLimit = await consumeRateLimit("login-email", parsed.data.email, 10, 15 * 60 * 1000)
        if (!accountLimit.allowed) throw new LoginRateLimited(`Login limit reached for ${parsed.data.email}; retry after the current 15 minute window`)
        const actor = await authenticateUser(parsed.data.email, parsed.data.password)
        if (!actor) return null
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
