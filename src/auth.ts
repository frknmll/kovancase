import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import GitHub from "next-auth/providers/github"
// import Nodemailer from "next-auth/providers/nodemailer"
import { prisma } from "./lib/prisma"

export const { handlers, auth, signIn, signOut } = (NextAuth as any)({
  adapter: PrismaAdapter(prisma),
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
    // Nodemailer({
    //   server: {
    //     host: process.env.EMAIL_SERVER_HOST!,
    //     port: parseInt(process.env.EMAIL_SERVER_PORT || "587"),
    //     auth: {
    //       user: process.env.EMAIL_SERVER_USER!,
    //       pass: process.env.EMAIL_SERVER_PASSWORD!,
    //     },
    //   },
    //   from: process.env.EMAIL_FROM,
    // }),
  ],
  pages: {
    signIn: "/auth/signin",
    signOut: "/auth/signout",
    error: "/auth/error",
  },
  callbacks: {
    async session({ session, user }: { session: any; user: any }) {
      if (session.user) {
        // user.id varsayılan tiplerde yok, bunu eklemen lazım
        (session.user as any).id = user.id
      }
      return session
    },
  },
  debug: process.env.NODE_ENV === "development",
})
