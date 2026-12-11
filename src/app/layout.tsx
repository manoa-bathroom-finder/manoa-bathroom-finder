import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import 'bootstrap/dist/css/bootstrap.min.css';
import "./globals.css";
import Footer from '@/components/Footer';
import NavBar from '@/lib/Navbar';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Providers from './providers';
import "leaflet/dist/leaflet.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "manoa-bathroom-finder - Real-Time Restroom Tracker",
  description: "Real-time campus restroom directory, ratings, and cleanliness reports for UH Mānoa.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const classString = `${geistSans.variable} ${geistMono.variable} wrapper`;

  // Load the actual pending request count for administrators.
  const session = await auth();
  const userWithRole = session?.user as
    | { email?: string; role?: string; randomKey?: string }
    | undefined;
  const role = userWithRole?.role ?? userWithRole?.randomKey;
  const isAdmin = Boolean(userWithRole?.email) && role === 'ADMIN';

  const pendingCount = isAdmin
    ? await prisma.bathroomRequest.count({
        where: { status: 'PENDING' },
      })
    : 0;

  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
      </head>
      <body className={classString}>
        <Providers>
          <NavBar pendingCount={pendingCount} />
          {children}
          <Footer />
        </Providers>
      </body>
    </html>
  );
}