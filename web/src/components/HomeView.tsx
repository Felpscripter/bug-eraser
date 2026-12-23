import { Logo } from './Logo';
import { useI18n } from '../lib/i18n';

export function HomeView({
  onGoBoard,
  onGoSettings,
}: {
  onGoBoard: () => void;
  onGoSettings: () => void;
}) {
  const { t } = useI18n();

  return (
    <section className="home">
      <div className="home-logo" aria-hidden="true">
        <Logo />
      </div>
      <h2 className="home-title">{t('home.welcome')}</h2>
      <p className="home-description">{t('home.description')}</p>
      <div className="home-actions">
        <button type="button" className="btn btn-primary home-cta" onClick={onGoBoard}>
          {t('home.ctaBoard')}
        </button>
        <button type="button" className="btn btn-ghost home-cta" onClick={onGoSettings}>
          {t('home.ctaSettings')}
        </button>
      </div>
    </section>
  );
}
