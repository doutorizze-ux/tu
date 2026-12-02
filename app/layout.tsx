import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Tunix Records — Label OS",
  description:
    "Sistema corporativo da gravadora Tunix Records — gestão de catálogo, distribuição TooLost, royalties e portal exclusivo para artistas e compositores.",
  icons: {
    icon: "/brand/tunix-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
