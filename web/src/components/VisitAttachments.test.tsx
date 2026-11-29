import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { VisitAttachments } from './VisitAttachments';
import type { Attachments } from '../visitAttachments';
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const photo = 'data:image/jpeg;base64,/9j/2Q==';
it('previews/removes a photo and ignores an older preparation after removal', async () => {
  let resolve: (value: string) => void = () => {};
  const prepare = vi.fn(() => new Promise<string>((r) => { resolve = r; }));
  function Form() { const [value,onChange] = useState<Attachments>({}); return <VisitAttachments value={value} onChange={onChange} onBusy={() => {}} lang="en" prepare={prepare} />; }
  render(<Form />);
  await userEvent.upload(screen.getByLabelText('Photo (optional)'), new File(['test'], 'test.jpg', { type: 'image/jpeg' }));
  await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
  resolve(photo);
  await Promise.resolve();
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
it('requests location only on demand and supports declining permission', async () => {
  const get = vi.fn((_: PositionCallback, fail: PositionErrorCallback) => fail({ code: 1 } as GeolocationPositionError));
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: get } });
  render(<VisitAttachments value={{}} onChange={() => {}} onBusy={() => {}} lang="en" />);
  expect(get).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Attach my location once' }));
  expect(get).toHaveBeenCalledOnce();
  expect(screen.getByRole('status')).toHaveTextContent('save without it');
});
