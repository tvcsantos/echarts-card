import { ActionConfig, ActionsConfig } from '../types/types-config';

// An action of the card's own, not Home Assistant's: hides the series in the chart, or shows it again
export const TOGGLE_SERIES = 'toggle-series';
// Shows only that series in the chart, or every series again when it already is the only one shown
export const ISOLATE_SERIES = 'isolate-series';
export const SHOW_SERIES = 'show-series';
export const HIDE_SERIES = 'hide-series';

export type Gesture = 'tap' | 'hold' | 'double_tap';

// The action a gesture runs. Undefined when none is set: Home Assistant then runs its default
export function gestureAction(actions: ActionsConfig | undefined, gesture: Gesture): ActionConfig | undefined {
  return actions?.[`${gesture}_action`];
}
