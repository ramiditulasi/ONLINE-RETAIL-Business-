import './globals.css';
import type { Metadata } from 'next';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import Header from '@/components/Header';
import Logo from '@/components/Logo';

export const metadata: Metadata = {
  title: 'Gentry – Menswear in Hyderabad',
  description: 'Men’s clothing delivered across Hyderabad. Cash on delivery.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Manrope:wght@400;500;600;700&family=Jost:wght@400;600&display=swap" />
      </head>
      <body>
        <AuthProvider>
          <CartProvider>
            <div className="announce">Delivery across Hyderabad · Cash on delivery</div>
            <Header />
            <main className="container page">{children}</main>
            <footer className="foot">
              <div className="container">
                <Logo color="#ffffff" height={44} />
                <span>Menswear delivered across Hyderabad · Pay when it arrives</span>
                <nav className="footlinks" aria-label="Help">
                  <a href="/about">About</a><a href="/contact">Contact</a><a href="/returns">Returns</a><a href="/privacy">Privacy</a>
                </nav>
              </div>
            </footer>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
