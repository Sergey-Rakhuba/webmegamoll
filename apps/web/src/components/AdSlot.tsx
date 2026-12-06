import styles from './AdSlot.module.css';

/**
 * Рекламна зона з фіксованими граничними розмірами.
 * Місце резервується заздалегідь, тому верстка не «стрибає»,
 * навіть якщо банер ще не завантажився або його немає.
 * На мобільних широкі формати автоматично замінюються меншими.
 */
export type AdZone =
  | 'home-billboard'   // 970×250 → mobile 320×100
  | 'home-leaderboard' // 728×90  → mobile 320×100
  | 'catalog-sidebar'  // 300×600 (лише десктоп)
  | 'listing-inline'   // 728×90 / 300×250
  | 'mobile-sticky';   // 320×50

export function AdSlot({ zone }: { zone: AdZone }) {
  return (
    <aside className={`${styles.slot} ${styles[zone]}`} data-ad-zone={zone} aria-label="Реклама">
      <span className={styles.label}>Реклама</span>
    </aside>
  );
}
