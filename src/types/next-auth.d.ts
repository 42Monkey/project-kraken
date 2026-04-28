import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      login?: string;
      role?: string; 
      isTutor?: boolean;
      is_pisciner?: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    login?: string;
    role?: string;
    isTutor?: boolean;
    is_pisciner?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    login?: string;
    role?: string;
    isTutor?: boolean;
    is_pisciner?: boolean;
  }
}