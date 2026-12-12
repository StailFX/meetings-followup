// Стили ограничены корнем модуля; React удаляет тег style при размонтировании.
const SELECT_CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16' fill='none'%3E%3Cpath d='M4 6l4 4 4-4' stroke='%23103f36' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

const DETAILS_CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14' fill='none'%3E%3Cpath d='M5 3.25L8.75 7 5 10.75' stroke='%23526961' stroke-width='1.65' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

export const screenStyles = `
.rf-screen {
  --rf-ink: #172e29;
  --rf-muted: #526961;
  --rf-line: rgba(16, 63, 54, 0.10);
  --rf-line-strong: rgba(16, 63, 54, 0.18);
  --rf-pine: #103f36;
  --rf-pine-hover: #185448;
  --rf-coral: #c94a3d;
  --rf-amber: #c8841d;
  --rf-surface: #ffffff;
  --rf-surface-soft: #fafbf8;
  --rf-shadow-sm: 0 1px 2px rgba(16, 63, 54, 0.04), 0 6px 18px -6px rgba(16, 63, 54, 0.07);
  --rf-shadow-md: 0 1px 2px rgba(16, 63, 54, 0.04), 0 10px 26px -10px rgba(16, 63, 54, 0.09);
  --rf-shadow-hover: 0 2px 6px rgba(16, 63, 54, 0.06), 0 12px 28px -10px rgba(16, 63, 54, 0.14);
  color: var(--rf-ink);
  background: #f6f7f1;
  min-height: 100vh;
  padding: clamp(18px, 3.6vw, 48px);
  font: 15px/1.5 Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  overflow-x: clip;
}
.rf-screen.rf-embedded {
  min-height: 0;
  background: transparent;
  padding: 0;
}
.rf-screen, .rf-screen * { box-sizing: border-box; }
.rf-screen .rf-content { max-width: 1180px; margin: 0 auto; width: 100%; }
.rf-screen.rf-embedded .rf-content { max-width: none; }
.rf-screen h1, .rf-screen h2, .rf-screen h3, .rf-screen p { margin: 0; }

.rf-screen .rf-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Standalone Replica Top Link Bar */
.rf-screen .rf-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  flex-wrap: wrap;
  padding: 10px 14px;
  margin-bottom: 24px;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid var(--rf-line);
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(16, 63, 54, 0.03);
}
.rf-screen .rf-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: var(--rf-ink);
  text-decoration: none;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.02em;
  padding: 4px 6px;
  margin: -4px -6px;
  border-radius: 8px;
  transition: background-color 150ms ease, color 150ms ease;
}
.rf-screen .rf-brand:hover {
  background: rgba(16, 63, 54, 0.06);
  color: var(--rf-pine);
}
.rf-screen .rf-brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: var(--rf-pine);
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0;
  flex-shrink: 0;
}
.rf-screen .rf-topnav {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.rf-screen .rf-topnav-link {
  display: inline-flex;
  align-items: center;
  padding: 6px 11px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  color: var(--rf-muted);
  text-decoration: none;
  transition: background-color 150ms ease, color 150ms ease;
}
.rf-screen .rf-topnav-link:hover {
  background: rgba(16, 63, 54, 0.07);
  color: var(--rf-ink);
}
.rf-screen .rf-topnav-link.rf-topnav-active {
  background: #edf4ec;
  color: var(--rf-pine);
}

/* Header */
.rf-screen .rf-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px 16px;
  margin-bottom: 22px;
  flex-wrap: wrap;
}
.rf-screen .rf-eyebrow {
  color: var(--rf-muted);
  text-transform: uppercase;
  letter-spacing: 0.11em;
  font-size: 11px;
  font-weight: 700;
  margin-bottom: 8px;
}
.rf-screen h1 {
  font-size: clamp(28px, 3.8vw, 44px);
  font-weight: 750;
  line-height: 1.08;
  letter-spacing: -0.045em;
  color: var(--rf-ink);
}
.rf-screen .rf-subtitle {
  color: var(--rf-muted);
  margin-top: 8px;
  font-size: 14px;
}
.rf-screen .rf-demo-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid var(--rf-line-strong);
  border-radius: 999px;
  padding: 6px 13px;
  font-size: 12px;
  font-weight: 600;
  color: var(--rf-ink);
  background: var(--rf-surface);
  white-space: nowrap;
  box-shadow: 0 1px 2px rgba(16, 63, 54, 0.04);
}
.rf-screen .rf-demo-badge::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--rf-pine);
  flex-shrink: 0;
}
.rf-screen .rf-demo-badge-sandbox::before {
  background: var(--rf-amber);
}
.rf-screen .rf-demo-badge-demo::before {
  background: #7c948b;
}

/* Control Toolbar */
.rf-screen .rf-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 14px 16px;
  margin-bottom: 20px;
  padding: 16px 18px;
  border: 1px solid var(--rf-line);
  border-radius: 15px;
  background: var(--rf-surface);
  box-shadow: var(--rf-shadow-sm);
  animation: rfFadeUp 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.rf-screen .rf-controls label {
  display: grid;
  gap: 6px;
  color: var(--rf-muted);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.01em;
  flex: 1 1 200px;
  min-width: 0;
}
.rf-screen select {
  appearance: none;
  -webkit-appearance: none;
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.35;
  color: var(--rf-ink);
  min-height: 42px;
  padding: 9px 38px 9px 13px;
  width: 100%;
  background-color: var(--rf-surface-soft);
  background-image: ${SELECT_CHEVRON};
  background-repeat: no-repeat;
  background-position: right 12px center;
  background-size: 16px 16px;
  border: 1.5px solid #cfd9d2;
  border-radius: 10px;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
}
.rf-screen select:hover:not(:disabled) {
  background-color: var(--rf-surface);
  border-color: #9cb3a6;
}
.rf-screen select:focus {
  outline: none;
  background-color: var(--rf-surface);
  border-color: var(--rf-pine);
  box-shadow: 0 0 0 3.5px rgba(16, 63, 54, 0.12);
}
.rf-screen select:disabled {
  opacity: 0.62;
  cursor: not-allowed;
  background-color: #f2f4ef;
}
.rf-screen .rf-control-hint {
  color: var(--rf-muted);
  font-size: 13px;
  line-height: 1.45;
  flex: 2 1 220px;
  align-self: center;
  padding-top: 16px;
}

/* KPI Metric Tiles */
.rf-screen .rf-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 22px;
  animation: rfFadeUp 220ms cubic-bezier(0.22, 1, 0.36, 1) 40ms both;
}
.rf-screen .rf-metric {
  position: relative;
  overflow: hidden;
  background: var(--rf-surface);
  border: 1px solid var(--rf-line);
  border-radius: 15px;
  padding: 20px 22px 18px;
  min-width: 0;
  box-shadow: var(--rf-shadow-sm);
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease, border-color 180ms ease;
}
.rf-screen .rf-metric::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: #d5dfd4;
  transition: background-color 200ms ease;
}
.rf-screen .rf-metric-danger::before {
  background: var(--rf-coral);
}
.rf-screen .rf-metric-pine::before {
  background: var(--rf-pine);
}
.rf-screen .rf-metric-warn::before {
  background: var(--rf-amber);
}
.rf-screen .rf-metric:hover {
  transform: translateY(-2px);
  border-color: var(--rf-line-strong);
  box-shadow: var(--rf-shadow-hover);
}
.rf-screen .rf-metric strong {
  display: block;
  font-size: clamp(28px, 3vw, 36px);
  font-weight: 700;
  line-height: 1.08;
  margin-bottom: 6px;
  letter-spacing: -0.05em;
  font-variant-numeric: tabular-nums;
  color: var(--rf-ink);
}
.rf-screen .rf-metric-danger strong {
  color: #b0372b;
}
.rf-screen .rf-metric-pine strong {
  color: var(--rf-pine);
}
.rf-screen .rf-metric-warn strong {
  color: #966010;
}
.rf-screen .rf-metric span {
  display: block;
  color: var(--rf-muted);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  overflow-wrap: break-word;
}

/* Main Columns & Panels */
.rf-screen .rf-columns {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
  animation: rfFadeUp 220ms cubic-bezier(0.22, 1, 0.36, 1) 80ms both;
}
.rf-screen .rf-stack {
  display: grid;
  gap: 18px;
  min-width: 0;
}
.rf-screen .rf-panel {
  padding: 22px;
  border: 1px solid var(--rf-line);
  border-radius: 16px;
  background: var(--rf-surface);
  box-shadow: var(--rf-shadow-md);
  min-width: 0;
}
.rf-screen .rf-panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.rf-screen h2 {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.2;
}
.rf-screen h3 {
  font-size: 15.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--rf-ink);
  overflow-wrap: anywhere;
}
.rf-screen .rf-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.rf-screen .rf-task,
.rf-screen .rf-question {
  padding: 15px 10px;
  margin: 0 -10px;
  border-top: 1px solid rgba(16, 63, 54, 0.08);
  border-radius: 11px;
  transition: background-color 150ms ease;
}
.rf-screen .rf-task:hover,
.rf-screen .rf-question:hover {
  background: rgba(16, 63, 54, 0.03);
}
.rf-screen .rf-task:last-child,
.rf-screen .rf-question:last-child {
  padding-bottom: 12px;
}
.rf-screen .rf-meta {
  color: var(--rf-muted);
  font-size: 13px;
  margin-top: 5px;
  overflow-wrap: anywhere;
}
.rf-screen .rf-task-foot,
.rf-screen .rf-question-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-top: 12px;
}
.rf-screen .rf-task-status {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: #edf4ec;
  border: 1px solid rgba(16, 63, 54, 0.12);
  color: var(--rf-pine);
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
}
.rf-screen .rf-link {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--rf-pine);
  font-size: 13px;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: rgba(16, 63, 54, 0.34);
  text-underline-offset: 3px;
  padding: 4px 8px;
  margin: -4px -8px;
  border-radius: 7px;
  transition: background-color 150ms ease, color 150ms ease, text-decoration-color 150ms ease;
}
.rf-screen .rf-link:hover {
  background: rgba(16, 63, 54, 0.07);
  color: #0b2f28;
  text-decoration-color: var(--rf-pine);
}
.rf-screen .rf-badge {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1.2;
}
.rf-screen .rf-badge-danger {
  background: #fdeceb;
  color: #9c342b;
  border: 1px solid rgba(201, 74, 61, 0.20);
}
.rf-screen .rf-badge-wait {
  background: #fef4e2;
  color: #8a560f;
  border: 1px solid rgba(200, 132, 29, 0.22);
}
.rf-screen .rf-badge-done {
  background: #eaf5e1;
  color: #2b5424;
  border: 1px solid rgba(16, 63, 54, 0.14);
}
.rf-screen .rf-question h3 {
  margin: 9px 0 6px;
}
.rf-screen .rf-question-meeting {
  color: var(--rf-muted);
  font-size: 12px;
  margin: 0 0 8px;
}

/* Tactile Buttons */
.rf-screen .rf-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.35;
  min-height: 38px;
  background: var(--rf-pine);
  color: #ffffff;
  padding: 8px 15px;
  border: 1px solid var(--rf-pine);
  border-radius: 10px;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(16, 63, 54, 0.14);
  transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 150ms ease, box-shadow 150ms ease, border-color 150ms ease;
}
.rf-screen .rf-button:hover:not(:disabled) {
  background: var(--rf-pine-hover);
  border-color: var(--rf-pine-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px -2px rgba(16, 63, 54, 0.24);
}
.rf-screen .rf-button:active:not(:disabled) {
  transform: scale(0.985);
  box-shadow: 0 1px 2px rgba(16, 63, 54, 0.14);
}
.rf-screen .rf-button:disabled {
  opacity: 0.6;
  cursor: wait;
}
.rf-screen .rf-button-secondary {
  background: var(--rf-surface);
  color: var(--rf-pine);
  border-color: var(--rf-line-strong);
  box-shadow: 0 1px 2px rgba(16, 63, 54, 0.04);
}
.rf-screen .rf-button-secondary:hover:not(:disabled) {
  background: #f1f6ee;
  border-color: rgba(16, 63, 54, 0.32);
  box-shadow: 0 4px 10px -3px rgba(16, 63, 54, 0.12);
}

/* Focus rings */
.rf-screen .rf-button:focus-visible,
.rf-screen summary:focus-visible,
.rf-screen .rf-link:focus-visible,
.rf-screen .rf-brand:focus-visible,
.rf-screen .rf-topnav-link:focus-visible,
.rf-screen input:focus-visible {
  outline: 2.5px solid var(--rf-pine);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(16, 63, 54, 0.14);
}

/* Closed Questions Details */
.rf-screen .rf-closed {
  border-top: 1px solid rgba(16, 63, 54, 0.08);
  padding-top: 12px;
  margin-top: 8px;
}
.rf-screen .rf-closed > summary {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  list-style: none;
  color: var(--rf-muted);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 7px 10px;
  margin: 0 -10px;
  border-radius: 9px;
  transition: background-color 150ms ease, color 150ms ease;
}
.rf-screen .rf-closed > summary::-webkit-details-marker {
  display: none;
}
.rf-screen .rf-closed > summary::before {
  content: '';
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  background-image: ${DETAILS_CHEVRON};
  background-repeat: no-repeat;
  background-position: center;
  background-size: 14px 14px;
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.rf-screen .rf-closed[open] > summary::before {
  transform: rotate(90deg);
}
.rf-screen .rf-closed > summary:hover {
  background: rgba(16, 63, 54, 0.05);
  color: var(--rf-ink);
}
.rf-screen .rf-closed[open] > summary {
  margin-bottom: 10px;
  color: var(--rf-ink);
}

/* Empty, Warning, Footer */
.rf-screen .rf-empty {
  color: var(--rf-muted);
  font-size: 14px;
  padding: 6px 0 4px;
}
.rf-screen .rf-footer {
  color: var(--rf-muted);
  font-size: 12px;
  margin-top: 24px;
  line-height: 1.5;
}
.rf-screen .rf-warning {
  background: #fef4e2;
  color: #8a560f;
  border: 1px solid rgba(200, 132, 29, 0.24);
  padding: 13px 16px;
  border-radius: 12px;
  margin-bottom: 18px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13.5px;
}

/* Tariff & Quota Card */
.rf-screen .rf-price {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--rf-ink);
}
.rf-screen .rf-quota {
  margin-top: 14px;
  font-size: 14px;
  color: var(--rf-ink);
  font-variant-numeric: tabular-nums;
}
.rf-screen .rf-progress-track {
  width: 100%;
  height: 9px;
  margin: 12px 0 16px;
  background: #e9efe7;
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid rgba(16, 63, 54, 0.06);
}
.rf-screen .rf-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--rf-pine);
  transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease;
}
.rf-screen .rf-progress-fill-full {
  background: var(--rf-coral);
}
.rf-screen .rf-quota-toggle {
  display: inline-flex;
  gap: 9px;
  align-items: center;
  font-size: 13px;
  font-weight: 500;
  color: var(--rf-ink);
  cursor: pointer;
  min-height: 36px;
  padding: 4px 8px;
  margin: 0 -8px;
  border-radius: 8px;
  transition: background-color 150ms ease;
}
.rf-screen .rf-quota-toggle:hover {
  background: rgba(16, 63, 54, 0.05);
}
.rf-screen .rf-quota-toggle input {
  accent-color: #103f36;
  width: 17px;
  height: 17px;
  flex-shrink: 0;
  cursor: pointer;
}
.rf-screen .rf-quota-message {
  background: #fef4e2;
  color: #8a560f;
  border: 1px solid rgba(200, 132, 29, 0.22);
  border-radius: 10px;
  padding: 11px 13px;
  margin-top: 14px;
  font-size: 13px;
  line-height: 1.45;
}
.rf-screen .rf-demo-note {
  color: var(--rf-muted);
  font-size: 12px;
  margin-top: 14px;
  line-height: 1.45;
}

/* Error State Card */
.rf-screen .rf-error-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}

/* Animated Shimmer Skeleton */
.rf-screen .rf-skeleton-block {
  display: block;
  border-radius: 8px;
  background: linear-gradient(90deg, #eaece6 25%, #f5f7f2 50%, #eaece6 75%);
  background-size: 200% 100%;
  animation: rfShimmer 1.4s ease-in-out infinite;
}
.rf-screen .rf-skeleton-num {
  width: 48px;
  height: 34px;
  margin-bottom: 10px;
  border-radius: 9px;
}
.rf-screen .rf-skeleton-label {
  width: 72%;
  height: 13px;
}
.rf-screen .rf-skeleton-title {
  width: 44%;
  height: 22px;
  margin-bottom: 18px;
}
.rf-screen .rf-skeleton-item {
  padding: 15px 0;
  border-top: 1px solid rgba(16, 63, 54, 0.08);
  display: grid;
  gap: 9px;
}
.rf-screen .rf-skeleton-item:last-child {
  padding-bottom: 2px;
}
.rf-screen .rf-skeleton-line-lg { width: 82%; height: 16px; }
.rf-screen .rf-skeleton-line-md { width: 58%; height: 13px; }
.rf-screen .rf-skeleton-line-sm { width: 34%; height: 22px; border-radius: 999px; }

/* Animations */
@keyframes rfFadeUp {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes rfShimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* Responsive Breakpoints */
@media (max-width: 900px) {
  .rf-screen .rf-columns { grid-template-columns: minmax(0, 1fr); }
  .rf-screen .rf-control-hint { padding-top: 0; }
}
@media (max-width: 760px) {
  .rf-screen .rf-panel { padding: 18px; }
  .rf-screen .rf-controls { padding: 14px; }
  .rf-screen select { font-size: 16px; }
  .rf-screen .rf-metric { padding: 15px 14px; }
  .rf-screen .rf-metric span { font-size: 12px; }
  .rf-screen .rf-metric strong { font-size: 28px; }
  .rf-screen .rf-task,
  .rf-screen .rf-question {
    margin: 0 -6px;
    padding: 14px 6px;
  }
  .rf-screen .rf-closed > summary {
    margin: 0 -6px;
    padding: 7px 6px;
  }
}
@media (max-width: 520px) {
  .rf-screen:not(.rf-embedded) { padding: 14px 12px 24px; }
  .rf-screen .rf-topbar { padding: 9px 11px; margin-bottom: 18px; }
  .rf-screen .rf-topnav-link { padding: 5px 9px; font-size: 12.5px; }
  .rf-screen .rf-controls label { flex: 1 1 100%; }
  .rf-screen .rf-metrics { gap: 8px; }
  .rf-screen .rf-metric { padding: 13px 10px; border-radius: 13px; }
  .rf-screen .rf-metric strong { font-size: 25px; }
  .rf-screen .rf-metric span { font-size: 11.5px; }
  .rf-screen .rf-panel { padding: 15px; border-radius: 14px; }
}

@media (prefers-reduced-motion: reduce) {
  .rf-screen *,
  .rf-screen *::before,
  .rf-screen *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
  .rf-screen .rf-metric:hover,
  .rf-screen .rf-button:hover:not(:disabled),
  .rf-screen .rf-button:active:not(:disabled) {
    transform: none !important;
  }
}
`;
