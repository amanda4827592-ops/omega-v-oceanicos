import React from 'react';
import { theme } from './oceanicosTheme';

/*
 * Entity body visibility surface.
 *
 * The config is read-only and comes from GET /v1/ecosystem/entities.
 * `front` renders only the entries declared FRONT. `full` renders the whole
 * body so the operator can see what is withheld and why. A missing read
 * renders nothing: an unavailable config must not invent visibility.
 */

export type EntityIntegration = 'INTEGRATED' | 'LOCAL' | 'OPTIONAL' | 'NOT_INTEGRATED';
export type EntityVisibility = 'FRONT' | 'BACKGROUND' | 'HIDDEN';

export interface EntityBodyEntry {
  id: string;
  name: string;
  family: 'environment' | 'runtime-layer';
  source: string;
  integration: EntityIntegration;
  integrationDetail: string;
  visibility: EntityVisibility;
  visibilityReason: string;
}

export interface EntityBodyContract {
  success?: boolean;
  contract?: string;
  summary?: {
    total: number;
    frontVisible: number;
    backgroundOnly: number;
    withheld: number;
    needsIntegration: number;
  };
  entities?: EntityBodyEntry[];
}

const INTEGRATION_LABEL: Record<EntityIntegration, string> = {
  INTEGRATED: 'Integrated',
  LOCAL: 'Local only',
  OPTIONAL: 'Optional',
  NOT_INTEGRATED: 'Not integrated',
};

const INTEGRATION_TONE: Record<EntityIntegration, string> = {
  INTEGRATED: theme.verified,
  LOCAL: theme.warning,
  OPTIONAL: theme.textMuted,
  NOT_INTEGRATED: theme.divergent,
};

const GROUP_LABEL: Record<EntityVisibility, string> = {
  FRONT: 'Seen in the app',
  BACKGROUND: 'Background workspace only',
  HIDDEN: 'Deliberately not shown',
};

const GROUP_ORDER: EntityVisibility[] = ['FRONT', 'BACKGROUND', 'HIDDEN'];

export function EntityBodyPanel({
  data,
  scope,
}: {
  data: EntityBodyContract | null;
  scope: 'front' | 'full';
}) {
  const entities = Array.isArray(data?.entities) ? data.entities : [];
  if (entities.length === 0) return null;

  if (scope === 'front') {
    const visible = entities.filter((entry) => entry.visibility === 'FRONT');
    if (visible.length === 0) return null;
    return (
      <section
        aria-label="Entity body seen in the app"
        style={{
          marginTop: '14px',
          paddingTop: '12px',
          borderTop: `1px solid ${theme.border}`,
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            color: theme.accent,
            fontSize: '10px',
            letterSpacing: '0.14em',
            fontWeight: 700,
          }}
        >
          ENTITY BODY · SEEN
        </span>
        {visible.map((entry) => (
          <span
            key={entry.id}
            title={`${entry.integrationDetail} ${entry.visibilityReason}`}
            style={{
              border: `1px solid ${theme.border}`,
              borderRadius: theme.radiusPill,
              padding: '3px 10px',
              fontSize: '10px',
              color: theme.textMuted,
              display: 'inline-flex',
              gap: '6px',
              alignItems: 'center',
            }}
          >
            <span style={{ color: theme.text }}>{entry.name}</span>
            <span style={{ color: INTEGRATION_TONE[entry.integration] }}>
              {INTEGRATION_LABEL[entry.integration]}
            </span>
          </span>
        ))}
      </section>
    );
  }

  const summary = data?.summary;
  return (
    <section
      aria-label="Entity body integration and visibility"
      style={{
        margin: '18px 0',
        padding: '14px 16px',
        border: `1px solid ${theme.borderBright}`,
        borderRadius: theme.radiusSmall,
        background: `${theme.surfaceDeep}cc`,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
          alignItems: 'baseline',
        }}
      >
        <div
          style={{
            color: theme.accent,
            fontSize: '11px',
            letterSpacing: '0.14em',
            fontWeight: 700,
          }}
        >
          ENTITY BODY · INTEGRATION &amp; VISIBILITY
        </div>
        {summary && (
          <div style={{ color: theme.textMuted, fontSize: '10px' }}>
            {summary.frontVisible} seen · {summary.backgroundOnly} background · {summary.withheld}{' '}
            withheld · {summary.needsIntegration} need integration
          </div>
        )}
      </div>

      {GROUP_ORDER.map((group) => {
        const groupEntries = entities.filter((entry) => entry.visibility === group);
        if (groupEntries.length === 0) return null;
        return (
          <div key={group} style={{ marginTop: '12px' }}>
            <div
              style={{
                color: theme.textDim,
                fontSize: '9px',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                marginBottom: '6px',
              }}
            >
              {GROUP_LABEL[group]}
            </div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {groupEntries.map((entry) => (
                <li
                  key={entry.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(120px, 1fr) auto',
                    gap: '4px 12px',
                    padding: '7px 0',
                    borderTop: `1px solid ${theme.border}`,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <span style={{ color: theme.text, fontSize: '12px' }}>{entry.name}</span>{' '}
                    <span style={{ color: theme.textDim, fontSize: '10px' }}>
                      {entry.family === 'environment' ? 'environment' : 'runtime layer'}
                    </span>
                    <div style={{ color: theme.textMuted, fontSize: '10px', marginTop: '2px' }}>
                      {entry.visibilityReason}
                    </div>
                  </div>
                  <div
                    style={{
                      color: INTEGRATION_TONE[entry.integration],
                      fontSize: '10px',
                      whiteSpace: 'nowrap',
                      textAlign: 'right',
                    }}
                  >
                    {INTEGRATION_LABEL[entry.integration]}
                    <div style={{ color: theme.textDim, fontSize: '9px' }}>{entry.source}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <div style={{ marginTop: '10px', color: theme.textDim, fontSize: '9px' }}>
        {data?.contract ?? 'omega.entity.body.visibility.v1'} · declaration, not observation ·
        nothing here executes
      </div>
    </section>
  );
}
