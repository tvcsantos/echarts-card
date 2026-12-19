import { describe, expect, it } from 'vitest';
import { BRUSH_HEIGHT, brushPixels } from './chart-options';

describe('brushPixels, the height of the brush', () => {
  it('is 120px without the option', () => {
    expect(BRUSH_HEIGHT).toBe(120);
    expect(brushPixels(undefined)).toBe(120);
    expect(brushPixels({})).toBe(120);
    expect(brushPixels({ height: '' })).toBe(120);
  });

  it.each([
    [200, 200],
    ['200', 200],
    ['80.5px', 80.5],
  ])('reads %s', (height, pixels) => {
    expect(brushPixels({ height })).toBe(pixels);
  });

  it('is at least 60px, which leaves a brush to drag above its time labels', () => {
    expect(brushPixels({ height: 60 })).toBe(60);
    expect(brushPixels({ height: 10 })).toBe(60);
    expect(brushPixels({ height: 0 })).toBe(60);
  });

  it.each(['20vh', '50%', 'auto', '-20', 'calc(10px + 1em)'])('is not known for %s', (height) => {
    expect(brushPixels({ height })).toBeNaN();
  });
});
