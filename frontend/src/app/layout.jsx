import "./globals.css";
import { Providers } from "@/components/ui/Providers";

export const metadata = {
  title: "Drivora · FirstGear Pune",
  description:
    "FirstGear Driving School in Pune — dual-control cars, scooter training, flexible IST scheduling, progress tracking, and licence support.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/mark.svg",
  },
};

export const viewport = {
  themeColor: "#174cea",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
