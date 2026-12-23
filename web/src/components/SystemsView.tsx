import { CreateButton } from './CreateButton';
import type { SystemItem, Task } from '../lib/types';
import { isPlaceholderUrl } from '../lib/url';
import { useI18n } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';

export function SystemsSection({
  systems,
  tasks,
  onNewSystem,
  onEditSystem,
  onDeleteSystem,
}: {
  systems: SystemItem[];
  tasks: Task[];
  onNewSystem: () => void;
  onEditSystem: (system: SystemItem) => void;
  onDeleteSystem: (system: SystemItem) => void;
}) {
  const { t, taskCount, language } = useI18n();
  return (
    <section className="settings-section" aria-label={t('systems.title')}>
      <div className="settings-section-head">
        <h3>{t('systems.title')}</h3>
        <span className="toolbar-count">{new Intl.NumberFormat(language).format(systems.length)}</span>
        <CreateButton label={t('form.newSystem')} onClick={onNewSystem} />
      </div>
      <p className="settings-hint">{t('systems.hint')}</p>
      {systems.length === 0 ? (
        <div className="empty-state">
          <h2>{t('systems.noneYet')}</h2>
          <p>{t('systems.addFirst')}</p>
        </div>
      ) : (
        <div className="systems-list">
          {systems.map((system) => {
            const count = tasks.filter((task) => task.systemId === system.id).length;
            const envs: [MessageKey, string | null][] = [
              ['env.dev', system.devUrl],
              ['env.staging', system.stagingUrl],
              ['env.production', system.productionUrl],
            ];
            return (
              <article key={system.id} className="system-row">
                <div className="system-main">
                  <h3>{system.name}</h3>
                  <span className="muted">{taskCount(count)}</span>
                </div>
                <div className="env-links">
                  {envs.map(([labelKey, url]) => { const label = t(labelKey); return (
                    url && !isPlaceholderUrl(url) ? (
                      <a key={label} href={url} target="_blank" rel="noreferrer" className="env-link" title={url}>
                        {label}
                      </a>
                    ) : (
                      <span
                        key={label}
                        className={`env-link${url ? '' : ' env-link-off'}`}
                        title={url ? t('systems.sampleEnv', { env: label }) : t('systems.envNotSet', { env: label })}
                      >
                        {label}
                      </span>
                    )
                  ); })}
                </div>
                <div className="system-actions">
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => onEditSystem(system)}>
                    {t('common.edit')}
                  </button>
                  <button type="button" className="btn btn-danger-ghost btn-small" onClick={() => onDeleteSystem(system)}>
                    {t('common.delete')}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
