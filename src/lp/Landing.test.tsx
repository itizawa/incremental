import { render, screen } from '@testing-library/react';
import { Landing } from './Landing';
import { ja } from '../i18n/ja';

describe('Landing', () => {
  it('遊ぶボタンがゲーム(/play/)へのリンクになっている', () => {
    render(<Landing />);
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    for (const a of links) expect(a).toHaveAttribute('href', '/play/');
  });

  it('特徴をすべて表示し、パロディの注記がある', () => {
    render(<Landing />);
    for (const f of ja.landing.features) expect(screen.getByText(f.title)).toBeInTheDocument();
    expect(screen.getByText(ja.landing.parodyNote)).toBeInTheDocument();
  });
});
