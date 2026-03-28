import type { NextAuthOptions } from "next-auth";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  providers: [
    {
      id: "42-school",
      name: "42",
      type: "oauth",
      clientId: process.env.FORTY_TWO_CLIENT_ID,
      clientSecret: process.env.FORTY_TWO_CLIENT_SECRET,
      authorization: {
        params: { scope: "public" },
        url: "https://api.intra.42.fr/oauth/authorize",
      },
      token: "https://api.intra.42.fr/oauth/token",
      userinfo: "https://api.intra.42.fr/v2/me",
      profile(profile: any) {
        const allowed = process.env.ALLOWED_LOGINS?.split(",").map((l: string) => l.trim()) ?? [];
        return {
          id: String(profile.id),
          name: profile.displayname,
          email: profile.email,
          image: profile.image?.link,
          login: profile.login,
          isTutor: allowed.includes(profile.login),
        };
      },
    },
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.login = (user as any).login;
        token.isTutor = (user as any).isTutor;
        token.role = (user as any).isTutor ? "tutor" : "student";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).login = token.login;
        (session.user as any).isTutor = token.isTutor;
      }
      return session;
    },
  },
  pages: {
    signIn: "/",
    error: "/unauthorized",
  },
};