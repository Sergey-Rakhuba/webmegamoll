import Link from 'next/link';
import { AdSlot } from '@/components/AdSlot';

// Тимчасова головна: повний анімований дизайн із паралаксом — наступний етап
export default function Home() {
  return (
    <div className="container" style={{ padding: '56px 20px' }}>
      <h1 style={{ fontSize: 'clamp(36px, 6vw, 72px)', margin: 0, lineHeight: 1.05 }}>
        Купуйте й продавайте
        <br />
        <span style={{ color: 'var(--gold)' }}>з гідністю</span>
      </h1>
      <p className="muted" style={{ maxWidth: 560, fontSize: 18 }}>
        Оголошення про товари та послуги в Молдові, Україні та країнах ЄС. Кожне оголошення
        перевіряє модератор.
      </p>
      <Link href="/login" className="btn">Подати оголошення</Link>
      <AdSlot zone="home-billboard" />
      <AdSlot zone="mobile-sticky" />
    </div>
  );
}
