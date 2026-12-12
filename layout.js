import './globals.css';

export const metadata = { title: 'Portal de Capacitación – Recepción' };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <header className="top">Portal de Capacitación · Recepción</header>
        <main>{children}</main>
      </body>
    </html>
  );
}
