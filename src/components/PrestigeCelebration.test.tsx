import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useGameStore } from '../store/gameStore';
import { PrestigeCelebration } from './PrestigeCelebration';

describe('PrestigeCelebration', () => {
  it('演出を表示し、Escape でスキップできる', () => {
    render(<PrestigeCelebration />);
    expect(screen.queryByRole('status')).toBeNull();
    act(() => useGameStore.getState().startPrestigeCelebration(3, 12));
    expect(screen.getByRole('status').textContent).toContain('第3世代が始まりました');
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(screen.queryByRole('status')).toBeNull();
  });
});
