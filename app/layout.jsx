import "./globals.css";

export const metadata = {
  title: "Surface Budget",
  description: "Text content constraint tool for UI surfaces",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
