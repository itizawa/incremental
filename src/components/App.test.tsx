import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useGameStore } from '../store/gameStore';
import { createInitialState } from '../game/state';
import { App } from './App';

beforeEach(() => {
  vi.useFakeTimers();
  useGameStore.setState({
    game: createInitialState(Date.now()),
    offlineSummary: null,
    dialog: null,
  });
});
afterEach(() => {
  vi.useRealTimers();
});

test('初回はチュートリアルだけが表示され、学習やベンチマークは隠れている', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('GPUが足りない!');
  expect(screen.getByRole('complementary', { name: /チュートリアル/ })).toBeInTheDocument();
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  expect(screen.queryByRole('meter')).not.toBeInTheDocument();
  expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '統計' })).not.toBeInTheDocument();
});

test('チュートリアルをスキップするとすべての機能が表示される', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'スキップ' }));
  expect(screen.queryByRole('complementary', { name: /チュートリアル/ })).not.toBeInTheDocument();
  expect(screen.getAllByRole('progressbar')).toHaveLength(1);
  expect(screen.getAllByRole('meter').length).toBeGreaterThanOrEqual(6);
  expect(screen.getByRole('tab', { name: /設備/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '統計' })).toBeInTheDocument();
});

test('手動収集でデータが増える', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /データを手で集める/ }));
  expect(useGameStore.getState().game.resources.data.toNumber()).toBeGreaterThan(0);
});

test('キーボードショートカット C で収集できる', () => {
  render(<App />);
  fireEvent.keyDown(window, { key: 'c' });
  expect(useGameStore.getState().game.persistent.lifetime.clicks).toBe(1);
});

test('ゲームループで時間が進む', () => {
  render(<App />);
  const before = useGameStore.getState().game.stats.genTime;
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(useGameStore.getState().game.stats.genTime).toBeGreaterThan(before);
});

test('ヘルプダイアログを開いて Esc で閉じる', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'ヘルプ' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
