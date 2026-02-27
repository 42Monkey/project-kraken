import type { NextAuthOptions } from "next-auth";

export const authOptions: NextAuthOptions = {
  providers: [
    {
      id: "42-school",
      name: "42",
      type: "oauth",
      checks: ["state"] as any,
      clientId: process.env.FORTY_TWO_CLIENT_ID,
      clientSecret: process.env.FORTY_TWO_CLIENT_SECRET,
      authorization: "https://api.intra.42.fr/oauth/authorize?scope=public",
      token: "https://api.intra.42.fr/oauth/token",
      userinfo: "https://api.intra.42.fr/v2/me",
      profile(profile: any) {
        const allowed = process.env.ALLOWED_LOGINS?.split(",").map((l: string) => l.trim()) ?? [];
        return {
          id: String(profile.id),
          name: profile.displayname,
          email: profile.email,
          image: profile.image?.versions?.small ?? profile.image?.link,
          login: profile.login,
          isStaff: allowed.includes(profile.login),
        };
      },
    },
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.login = (user as any).login;
        token.isStaff = (user as any).isStaff;
      }
      return token;
    },
    session({ session, token }) {
      (session.user as any).login = token.login;
      (session.user as any).isStaff = token.isStaff;
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/unauthorized",
  },
};