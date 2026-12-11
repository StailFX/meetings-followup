import { createRoot } from 'react-dom/client'
import Screen from './Screen'
export const contractVersion = 1 as const
export function mount(element: HTMLElement, context: { basePath: string; mode?: 'demo' | 'stand' }) {
  const root = createRoot(element)
  root.render(<Screen mode={context.mode ?? 'stand'} />)
  return { unmount: () => root.unmount() }
}
