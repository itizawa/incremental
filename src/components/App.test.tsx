import { render, screen } from '@testing-library/react';
import { App } from './App';

test('renders title', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('GPUが足りない!');
});
