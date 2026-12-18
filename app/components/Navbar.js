'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useCart } from '../context/CartContext';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { signInWithGoogleAction, signOutAction } from '../auth-actions';
import styles from './Navbar.module.css';

export function Navbar() {
  const { data: session, status: sessionStatus } = useSession();
  const { totalItems, setIsCartOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const navLinks = (
    <>
      <li><Link href="/" onClick={() => setMobileOpen(false)}>Home</Link></li>
      <li><Link href="/shop" onClick={() => setMobileOpen(false)}>Shop</Link></li>
      <li><Link href="/collections" onClick={() => setMobileOpen(false)}>Collections</Link></li>
      <li><Link href="/aromapick" onClick={() => setMobileOpen(false)}>AromaPick</Link></li>
      <li><Link href="/about" onClick={() => setMobileOpen(false)}>About</Link></li>
      <li><Link href="/contact" onClick={() => setMobileOpen(false)}>Contact</Link></li>
      {sessionStatus === 'authenticated' ? (
        <>
          <li className={styles.signInItem}>
            <Link href="/account" onClick={() => setMobileOpen(false)}>My orders</Link>
          </li>
          {session.user?.isAdmin && (
            <li className={styles.signInItem}>
              <Link href="/admin" onClick={() => setMobileOpen(false)}>Admin dashboard</Link>
            </li>
          )}
          <li className={styles.signInItem}>
            <form action={signOutAction}>
              <button type="submit" className={styles.accountButton}>
                Sign out
              </button>
            </form>
          </li>
        </>
      ) : (
        <li className={styles.signInItem}>
          <form action={signInWithGoogleAction}>
            <button type="submit" className={styles.googleSignIn} id="nav-google-sign-in">
              <svg aria-hidden="true" viewBox="0 0 48 48" width="18" height="18">
                <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
                <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
                <path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z" />
                <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z" />
              </svg>
              <span>Sign in with Google</span>
            </button>
          </form>
        </li>
      )}
    </>
  );

  return (
    <>
      <header
        ref={navRef}
        className={`${styles.header} ${scrolled ? styles.scrolled : styles.translucent}`}
        id="main-header"
      >
        <nav className={`${styles.nav} container`}>
          <Link href="/" className={styles.logo} id="nav-logo">
            <Image
              src="/logonew.png"
              alt="Deo Exotic Perfumers royal emblem logo"
              width={51}
              height={54}
              className={styles.logoImg}
              priority
            />
            <span className={styles.logoText}>Deo Exotic Perfumers</span>
          </Link>

          <ul className={styles.links}>
            {navLinks}
          </ul>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className={styles.cartBtn}
              id="nav-cart"
              aria-label="View shopping cart drawer"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 01-8 0"/>
              </svg>
              {totalItems > 0 && (
                <span key={totalItems} className={styles.cartBadge} aria-label={`${totalItems} items in cart`}>
                  {totalItems}
                </span>
              )}
            </button>

            <button
              type="button"
              className={`${styles.burger} ${mobileOpen ? styles.burgerOpen : ''}`}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              id="nav-burger"
            >
              <span /><span /><span />
            </button>
          </div>
        </nav>
      </header>

      {/* Rendered outside <header> so backdrop-filter does not trap position: fixed */}
      <div
        className={`${styles.mobileDrawer} ${mobileOpen ? styles.mobileDrawerOpen : ''}`}
        aria-hidden={!mobileOpen}
      >
        <ul className={styles.mobileLinks}>
          {navLinks}
        </ul>
      </div>
      {mobileOpen && <div className={styles.overlay} onClick={() => setMobileOpen(false)} />}

      <CartDrawer />
    </>
  );
}
