export const metadata = {
  title: 'StitchCircle',
  description: 'Welcome to StitchCircle',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
