import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Webcam } from './Webcam';

const URL_AT = 'https://edfz.de/wp-content/uploads/2023/Kamera/current.jpg?upd=';
const reload = () => userEvent.click(screen.getByRole('button', { name: 'Webcam neu laden' }));
const picture = () => screen.getByRole('img', { name: 'Webcam Flugplatz Mainz-Finthen' });

it('shows a fresh picture right away', () => {
  render(<Webcam now={() => new Date(1000)} />);
  expect(picture()).toHaveAttribute('src', `${URL_AT}1000`);
});
it('offers reload as a symbol on the picture, without an age note', () => {
  render(<Webcam />);
  const button = screen.getByRole('button', { name: 'Webcam neu laden' });
  expect(button.querySelector('svg')).not.toBeNull();
  expect(button).toHaveTextContent('');
  expect(button.parentElement).toContainElement(picture());
  expect(screen.queryByText(/Alter des Bildes/)).toBeNull();
});
it('asks for a new picture on reload, with the time in the address', async () => {
  let time = 1000;
  render(<Webcam now={() => new Date(time)} />);
  time = 2000;
  await reload();
  expect(picture()).toHaveAttribute('src', `${URL_AT}2000`);
});
it('fetches a new picture every minute, and keeps an enlarged view open', () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  let time = 1000;
  render(<Webcam now={() => new Date(time)} />);
  fireEvent.click(screen.getByRole('button', { name: 'Webcam Flugplatz Mainz-Finthen vergrößern' }));
  time = 61_000;
  act(() => vi.advanceTimersByTime(60_000));
  // The picture on the page and the enlarged one.
  for (const image of screen.getAllByRole('img', { name: 'Webcam Flugplatz Mainz-Finthen' })) {
    expect(image).toHaveAttribute('src', `${URL_AT}61000`);
  }
  expect(screen.getByRole('dialog', { name: 'Webcam Flugplatz Mainz-Finthen' })).toBeVisible();
  vi.useRealTimers();
});
it('says when the picture cannot be loaded and lets the pilot retry', async () => {
  let time = 1000;
  render(<Webcam now={() => new Date(time)} />);
  fireEvent.error(picture());
  expect(screen.getByText('Webcam nicht erreichbar')).toBeVisible();
  time = 2000;
  await reload();
  expect(picture()).toBeVisible();
});
it('opens the webcam picture full screen', () => {
  render(<Webcam />);
  fireEvent.click(screen.getByRole('button', { name: 'Webcam Flugplatz Mainz-Finthen vergrößern' }));
  expect(screen.getByRole('dialog', { name: 'Webcam Flugplatz Mainz-Finthen' })).toBeVisible();
});

it('tries again by itself when the connection comes back', () => {
  let time = 1000;
  render(<Webcam now={() => new Date(time)} />);
  fireEvent.error(picture());
  time = 2000;
  act(() => void window.dispatchEvent(new Event('online')));
  expect(picture()).toHaveAttribute('src', `${URL_AT}2000`);
});
