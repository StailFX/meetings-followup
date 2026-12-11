// Стили ограничены корнем модуля; React удаляет тег style при размонтировании.
export const screenStyles = `
.rf-screen {
  --rf-ink: #172e29; --rf-muted: #526961; --rf-line: #d5dfd4; --rf-pine: #103f36;
  color: var(--rf-ink); background: #f6f7f1; min-height: 100vh;
  padding: clamp(20px, 4vw, 52px); font: 15px/1.5 'Segoe UI', Arial, sans-serif;
}
.rf-screen, .rf-screen * { box-sizing: border-box; }
.rf-screen .rf-content { max-width: 1140px; margin: 0 auto; }
.rf-screen h1, .rf-screen h2, .rf-screen h3, .rf-screen p { margin: 0; }
.rf-screen .rf-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; margin-bottom: 30px; }
.rf-screen .rf-eyebrow { color: var(--rf-muted); text-transform: uppercase; letter-spacing: .12em; font-size: 11px; font-weight: 700; margin-bottom: 12px; }
.rf-screen h1 { font-size: clamp(32px, 4vw, 52px); line-height: 1.08; letter-spacing: -.045em; }
.rf-screen .rf-subtitle { color: var(--rf-muted); margin-top: 12px; }
.rf-screen .rf-demo-badge { border: 1px solid var(--rf-line); border-radius: 20px; padding: 5px 13px; font-size: 12px; color: var(--rf-muted); background: white; }
.rf-screen .rf-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 22px; }
.rf-screen .rf-metric { background: white; border: 1px solid var(--rf-line); border-radius: 14px; padding: 20px 24px; }
.rf-screen .rf-metric strong { display: block; font-size: 38px; line-height: 1.1; margin-bottom: 8px; letter-spacing: -.04em; }
.rf-screen .rf-metric span { display: block; }
.rf-screen .rf-columns { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 20px; align-items: start; }
.rf-screen .rf-stack { display: grid; gap: 18px; }
.rf-screen .rf-panel { padding: 24px; border: 1px solid var(--rf-line); border-radius: 15px; background: white; min-width: 0; }
.rf-screen .rf-panel-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
.rf-screen h2 { font-size: 23px; letter-spacing: -.035em; line-height: 1.2; }
.rf-screen h3 { font-size: 17px; line-height: 1.4; overflow-wrap: anywhere; }
.rf-screen .rf-list { list-style: none; padding: 0; margin: 0; }
.rf-screen .rf-task { padding: 18px 0; border-top: 1px solid var(--rf-line); }
.rf-screen .rf-task:last-child { padding-bottom: 0; }
.rf-screen .rf-meta { color: var(--rf-muted); font-size: 13px; margin-top: 6px; }
.rf-screen .rf-task-status { display: inline-block; font-size: 12px; color: var(--rf-muted); margin-top: 9px; }
.rf-screen .rf-badge { display: inline-flex; border-radius: 20px; padding: 4px 9px; font-size: 11px; font-weight: 700; }
.rf-screen .rf-badge-danger { background: #ffe5dd; color: #933d34; }
.rf-screen .rf-badge-wait { background: #fff0d6; color: #795214; }
.rf-screen .rf-badge-done { background: #e6f4d2; color: #375626; }
.rf-screen .rf-question { border-top: 1px solid var(--rf-line); padding: 18px 0; }
.rf-screen .rf-question h3 { margin: 12px 0 16px; }
.rf-screen .rf-button { font: 600 13px/1.4 'Segoe UI', Arial, sans-serif; background: var(--rf-pine); color: white; padding: 10px 15px; border: 1px solid var(--rf-pine); border-radius: 8px; cursor: pointer; }
.rf-screen .rf-button:hover { background: #1d574b; }
.rf-screen .rf-button:focus-visible, .rf-screen summary:focus-visible { outline: 3px solid #3779c0; outline-offset: 3px; }
.rf-screen .rf-button-secondary { background: white; color: var(--rf-pine); border-color: var(--rf-line); }
.rf-screen .rf-button-secondary:hover { background: #edf5e6; }
.rf-screen .rf-closed { border-top: 1px solid var(--rf-line); padding-top: 16px; margin-top: 8px; }
.rf-screen summary { color: var(--rf-muted); font-size: 13px; font-weight: 600; cursor: pointer; }
.rf-screen .rf-closed[open] summary { margin-bottom: 14px; }
.rf-screen .rf-empty { color: var(--rf-muted); padding: 8px 0 16px; }
.rf-screen .rf-footer { color: var(--rf-muted); font-size: 12px; margin-top: 28px; }
.rf-screen .rf-warning { background: #fff0d6; color: #795214; padding: 14px; border-radius: 8px; margin-bottom: 18px; }
.rf-screen .rf-controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 18px; margin-bottom: 24px; padding: 20px; border: 1px solid var(--rf-line); border-radius: 14px; background: white; }
.rf-screen .rf-controls label { display: grid; gap: 7px; color: var(--rf-muted); font-size: 13px; flex: 1 1 190px; min-width: 0; }
.rf-screen select { font: inherit; color: var(--rf-ink); padding: 10px 12px; background: white; border: 1px solid #9caf9f; border-radius: 8px; width: 100%; }
.rf-screen select:focus-visible, .rf-screen input:focus-visible { outline: 3px solid #3779c0; outline-offset: 3px; }
.rf-screen .rf-control-hint { color: var(--rf-muted); font-size: 13px; flex: 2 1 220px; }
.rf-screen .rf-question-meeting { color: var(--rf-muted); font-size: 12px; margin: -5px 0 16px; }
.rf-screen .rf-price { font-size: 20px; font-weight: 650; }
.rf-screen .rf-quota { margin-top: 20px; }
.rf-screen .rf-progress { display: block; width: 100%; height: 8px; margin: 12px 0 20px; accent-color: var(--rf-pine); }
.rf-screen .rf-quota-toggle { display: flex; gap: 8px; align-items: center; font-size: 13px; cursor: pointer; }
.rf-screen .rf-quota-toggle input { accent-color: var(--rf-pine); width: 17px; height: 17px; flex-shrink: 0; }
.rf-screen .rf-quota-message { background: #fff0d6; color: #795214; border-radius: 8px; padding: 12px; margin-top: 14px; font-size: 13px; }
.rf-screen .rf-demo-note { color: var(--rf-muted); font-size: 12px; margin-top: 18px; }
@media (max-width: 760px) {
  .rf-screen .rf-columns { grid-template-columns: 1fr; }
  .rf-screen .rf-panel { padding: 20px; }
  .rf-screen .rf-metric { padding: 15px 12px; }
  .rf-screen .rf-metric span { font-size: 12px; }
  .rf-screen .rf-metric strong { font-size: 30px; }
}
@media (max-width: 420px) {
  .rf-screen { padding: 20px 12px; }
  .rf-screen .rf-metrics { gap: 7px; }
  .rf-screen .rf-demo-badge { display: none; }
  .rf-screen .rf-panel { padding: 16px; }
}
`;
