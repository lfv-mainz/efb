import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ZoomableImage } from './ZoomableImage';

const show = () => render(<ZoomableImage src="/a.png" alt="Bild" />);
const open = () => fireEvent.click(screen.getByRole('button', { name: 'Bild vergrößern' }));

it('opens the picture full screen and closes it with the button', () => {
  show();
  expect(screen.queryByRole('dialog')).toBeNull();
  open();
  expect(screen.getByRole('dialog', { name: 'Bild' })).toBeVisible();
  expect(screen.getAllByRole('img', { name: 'Bild' })).toHaveLength(2);
  const close = screen.getByRole('button', { name: 'Schließen' });
  expect(close).toHaveTextContent('');
  expect(close.querySelector('svg')).not.toBeNull();
  fireEvent.click(close);
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('closes with the Escape key', () => {
  show();
  open();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('zooms in and out in steps, within limits', () => {
  show();
  open();
  const picture = () => screen.getByRole('dialog').querySelector('img')!;
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  expect(picture().style.width).toBe('100%');
  expect(screen.getByRole('button', { name: 'Verkleinern' })).toBeDisabled();
  press('Vergrößern');
  expect(picture().style.width).toBe('150%');
  press('Verkleinern');
  expect(picture().style.width).toBe('100%');
  for (let i = 0; i < 10; i++) press('Vergrößern');
  expect(picture().style.width).toBe('500%');
  expect(screen.getByRole('button', { name: 'Vergrößern' })).toBeDisabled();
});
