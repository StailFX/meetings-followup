// Стили ограничены корнем модуля; React удаляет тег style при размонтировании.
export const screenStyles = `
.rf-screen {
  --rf-ink: #172e29; --rf-muted: #526961; --rf-line: #d5dfd4; --rf-pine: #103f36;
  color: var(--rf-ink); background: #f6f7f1; min-height: 100vh;
  padding: clamp(20px, 4vw, 52px); font: 15px/1.5 Inter, 'Segoe UI', Arial, sans-serif;
}
.rf-screen.rf-embedded {
  min-height: 0; background: transparent; padding: 0;
}
.rf-screen, .rf-screen * { box-sizing: border-box; }
.rf-screen .rf-content { max-width: 1180px; margin: 0 auto; }
.rf-screen.rf-embedded .rf-content { max-width: none; }
.rf-screen h1, .rf-screen h2, .rf-screen h3, .rf-screen p { margin: 0; }
.rf-screen .rf-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
.rf-screen .rf-eyebrow { color: var(--rf-muted); text-transform: uppercase; letter-spacing: .12em; font-size: 11px; font-weight: 700; margin-bottom: 10px; }
.rf-screen h1 { font-size: clamp(28px, 4vw, 48px); line-height: 1.08; letter-spacing: -.045em; }
.rf-screen .rf-subtitle { color: var(--rf-muted); margin-top: 10px; }
.rf-screen .rf-demo-badge { border: 1px solid var(--rf-line); border-radius: 20px; padding: 5px 13px; font-size: 12px; color: var(--rf-muted); background: white; white-space: nowrap; }
.rf-screen .rf-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 22px; }
.rf-screen .rf-metric { background: white; border: 1px solid var(--rf-line); border-radius: 14px; padding: 18px 22px; min-width: 0; }
.rf-screen .rf-metric strong { display: block; font-size: clamp(28px, 3vw, 38px); line-height: 1.1; margin-bottom: 6px; letter-spacing: -.04em; }
.rf-screen .rf-metric span { display: block; color: var(--rf-muted); font-size: 13px; }
.rf-screen .rf-columns { display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 20px; align-items: start; }
.rf-screen .rf-stack { display: grid; gap: 18px; min-width: 0; }
.rf-screen .rf-panel { padding: 22px; border: 1px solid var(--rf-line); border-radius: 15px; background: white; min-width: 0; }
.rf-screen .rf-panel-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
.rf-screen h2 { font-size: 21px; letter-spacing: -.035em; line-height: 1.2; }
.rf-screen h3 { font-size: 16px; line-height: 1.4; overflow-wrap: anywhere; }
.rf-screen .rf-list { list-style: none; padding: 0; margin: 0; }
.rf-screen .rf-task { padding: 16px 0; border-top: 1px solid var(--rf-line); }
.rf-screen .rf-task:last-child { padding-bottom: 0; }
.rf-screen .rf-meta { color: var(--rf-muted); font-size: 13px; margin-top: 5px; overflow-wrap: anywhere; }
.rf-screen .rf-task-foot, .rf-screen .rf-question-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: 12px; }
.rf-screen .rf-task-status { display: inline-flex; align-items: center; border-radius: 999px; background: #edf3ea; color: var(--rf-pine); padding: 3px 9px; font-size: 12px; font-weight: 600; }
.rf-screen .rf-link { color: var(--rf-pine); font-size: 13px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.rf-screen .rf-link:hover { color: #205b4f; }
.rf-screen .rf-badge { display: inline-flex; border-radius: 20px; padding: 4px 9px; font-size: 11px; font-weight: 700; }
.rf-screen .rf-badge-danger { background: #ffe5dd; color: #933d34; }
.rf-screen .rf-badge-wait { background: #fff0d6; color: #795214; }
.rf-screen .rf-badge-done { background: #e6f4d2; color: #375626; }
.rf-screen .rf-question { border-top: 1px solid var(--rf-line); padding: 16px 0; }
.rf-screen .rf-question h3 { margin: 10px 0 8px; }
.rf-screen .rf-button { font: 600 13px/1.4 Inter, 'Segoe UI', Arial, sans-serif; min-height: 38px; background: var(--rf-pine); color: white; padding: 8px 14px; border: 1px solid var(--rf-pine); border-radius: 8px; cursor: pointer; }
.rf-screen .rf-button:hover:not(:disabled) { background: #1d574b; }
.rf-screen .rf-button:disabled { opacity: .6; cursor: wait; }
.rf-screen .rf-button:focus-visible, .rf-screen summary:focus-visible, .rf-screen .rf-link:focus-visible { outline: 3px solid #3779c0; outline-offset: 3px; }
.rf-screen .rf-button-secondary { background: white; color: var(--rf-pine); border-color: var(--rf-line); }
.rf-screen .rf-button-secondary:hover:not(:disabled) { background: #edf5e6; }
.rf-screen .rf-closed { border-top: 1px solid var(--rf-line); padding-top: 16px; margin-top: 8px; }
.rf-screen summary { color: var(--rf-muted); font-size: 13px; font-weight: 600; cursor: pointer; }
.rf-screen .rf-closed[open] summary { margin-bottom: 12px; }
.rf-screen .rf-empty { color: var(--rf-muted); padding: 8px 0 12px; }
.rf-screen .rf-footer { color: var(--rf-muted); font-size: 12px; margin-top: 24px; }
.rf-screen .rf-warning { background: #fff0d6; color: #795214; padding: 14px; border-radius: 10px; margin-bottom: 18px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.rf-screen .rf-controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 14px; margin-bottom: 20px; padding: 18px; border: 1px solid var(--rf-line); border-radius: 14px; background: white; }
.rf-screen .rf-controls label { display: grid; gap: 6px; color: var(--rf-muted); font-size: 13px; flex: 1 1 190px; min-width: 0; }
.rf-screen select { font: inherit; color: var(--rf-ink); min-height: 40px; padding: 8px 12px; background: white; border: 1px solid #9caf9f; border-radius: 8px; width: 100%; }
.rf-screen select:focus-visible, .rf-screen input:focus-visible { outline: 3px solid #3779c0; outline-offset: 3px; }
.rf-screen .rf-control-hint { color: var(--rf-muted); font-size: 13px; flex: 2 1 220px; }
.rf-screen .rf-question-meeting { color: var(--rf-muted); font-size: 12px; margin: 0 0 10px; }
.rf-screen .rf-price { font-size: 20px; font-weight: 650; }
.rf-screen .rf-quota { margin-top: 16px; }
.rf-screen .rf-progress { display: block; width: 100%; height: 8px; margin: 12px 0 18px; accent-color: var(--rf-pine); }
.rf-screen .rf-quota-toggle { display: flex; gap: 8px; align-items: center; font-size: 13px; cursor: pointer; min-height: 36px; }
.rf-screen .rf-quota-toggle input { accent-color: var(--rf-pine); width: 18px; height: 18px; flex-shrink: 0; }
.rf-screen .rf-quota-message { background: #fff0d6; color: #795214; border-radius: 8px; padding: 12px; margin-top: 14px; font-size: 13px; }
.rf-screen .rf-demo-note { color: var(--rf-muted); font-size: 12px; margin-top: 16px; }
@media (max-width: 900px) {
  .rf-screen .rf-columns { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 760px) {
  .rf-screen .rf-panel { padding: 18px; }
  .rf-screen .rf-controls { padding: 14px; }
  .rf-screen select { font-size: 16px; }
  .rf-screen .rf-metric { padding: 14px 12px; }
  .rf-screen .rf-metric span { font-size: 12px; }
  .rf-screen .rf-metric strong { font-size: 28px; }
}
@media (max-width: 440px) {
  .rf-screen:not(.rf-embedded) { padding: 16px 12px; }
  .rf-screen .rf-metrics { gap: 8px; }
  .rf-screen .rf-demo-badge { display: none; }
  .rf-screen .rf-panel { padding: 15px; }
}
`;
