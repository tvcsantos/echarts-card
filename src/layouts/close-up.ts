import * as echarts from 'echarts/core';
import { closeUp } from '../series/category';

/** The option of the bar series whose columns close up in each slot */
export const CLOSE_UP = 'closeUp';

/*
  ECharts keeps a place for every stack of columns in every slot of an axis, also where a stack has no value: a series
  alone in its slot would sit off to one side. Once ECharts placed the columns of a bar chart (its series have the
  option above), those of a slot close up in the middle of it. A layout step of its own, after the bars' one, so that
  they stay ECharts' own bars, with their labels, corners and `echarts_config`.
*/
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function closeUpColumns(ecModel: any): void {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stacks = new Map<string, any[]>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ecModel.eachSeriesByType('bar', (series: any) => {
    if (!series.get(CLOSE_UP)) return;
    const stack = series.get('stack') || series.id;
    stacks.set(stack, [...(stacks.get(stack) ?? []), series.getData()]);
  });
  const all = [...stacks.values()];
  if (!all.length) return;
  const count = all[0][0].count();
  for (let slot = 0; slot < count; slot++) {
    const shifts = closeUp(
      all.map((stack) => ({
        offset: stack[0].getLayout('offset'),
        size: stack[0].getLayout('size'),
        shown: stack.some((data) => data.hasValue(slot)),
      })),
    );
    all.forEach((stack, index) =>
      stack.forEach((data) => {
        const rect = data.getItemLayout(slot);
        if (!rect || !shifts[index]) return;
        const horizontal = data.hostModel.coordinateSystem.getBaseAxis().dim === 'y';
        data.setItemLayout(slot, horizontal ? { ...rect, y: rect.y + shifts[index] } : { ...rect, x: rect.x + shifts[index] });
      }),
    );
  }
}

/** To call once, with the ECharts of the card */
export function registerCloseUp(): void {
  // After the bars' own, at 1100
  echarts.registerLayout(echarts.PRIORITY.VISUAL.PROGRESSIVE_LAYOUT + 50, { overallReset: closeUpColumns });
}
