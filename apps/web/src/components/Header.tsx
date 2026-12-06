import Link from 'next/link';
import styles from './Header.module.css';

export function Header() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.logo} aria-label="webmegamoll — на головну">
          web<span>mega</span>moll
        </Link>
        <nav className={styles.nav} aria-label="Головне меню">
          <Link href="/">Каталог</Link>
          <Link href="/cabinet">Мій кабінет</Link>
          <Link href="/login" className="btn">Подати оголошення</Link>
        </nav>
      </div>
    </header>
  );
}
