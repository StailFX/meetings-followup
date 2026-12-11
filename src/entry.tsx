import { createRoot } from 'react-dom/client'
import Screen, { type FollowupContext } from './Screen'
export const contractVersion = 1 as const
export function mount(element: HTMLElement, context?: FollowupContext) {
  const root = createRoot(element)
  root.render(<Screen context={context} />)
  return { unmount: () => root.unmount() }
}
