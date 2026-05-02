import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        name: { label: "Name", type: "text", placeholder: "Jane Doe" },
        email: { label: "Email", type: "email", placeholder: "jane@example.com" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.name) {
          return null;
        }

        await connectToDatabase();

        let user = await User.findOne({ email: credentials.email });

        if (!user) {
          // Create new user if not exists
          user = await User.create({
            name: credentials.name,
            email: credentials.email,
            image: "https://ui-avatars.com/api/?name=" + encodeURIComponent(credentials.name) + "&background=random",
          });
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image,
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
      }
      return session;
    }
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET || "default_secret_for_learning_development_12345",
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
