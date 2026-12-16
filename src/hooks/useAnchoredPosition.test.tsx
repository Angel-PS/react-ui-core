import { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { useAnchoredPosition } from './useAnchoredPosition';

const Host = ({ isOpen }: { isOpen: boolean }) => {
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useAnchoredPosition({ isOpen, anchorRef, panelRef });
  return (
    <div data-testid="dialog">
      <div ref={anchorRef} data-testid="anchor" />
      <div ref={panelRef} data-testid="panel" style={{ position: 'fixed' }} />
    </div>
  );
};

const rect = (top: number, left: number) =>
  ({ top, left, width: 200, height: 40, bottom: top + 40, right: left + 200 }) as DOMRect;

describe('useAnchoredPosition', () => {
  it('se recoloca cuando el diálogo termina de entrar', () => {
    // While the dialog slides in, its transform offsets `position: fixed`.
    let offset = 850;
    const { rerender } = render(<Host isOpen={false} />);
    const anchor = screen.getByTestId('anchor');
    const panel = screen.getByTestId('panel');
    anchor.getBoundingClientRect = () => rect(100, 876);
    panel.getBoundingClientRect = () =>
      rect(parseFloat(panel.style.top), parseFloat(panel.style.left) + offset);

    rerender(<Host isOpen />);
    expect(panel.style.left).toBe('26px');

    offset = 0;
    fireEvent.animationEnd(screen.getByTestId('dialog'));
    expect(panel.style.left).toBe('876px');
  });

  it('deja de escuchar al cerrarse', () => {
    const { rerender } = render(<Host isOpen />);
    const anchor = screen.getByTestId('anchor');
    const panel = screen.getByTestId('panel');
    rerender(<Host isOpen={false} />);
    const before = panel.style.left;
    anchor.getBoundingClientRect = () => rect(10, 10);
    fireEvent.animationEnd(screen.getByTestId('dialog'));
    expect(panel.style.left).toBe(before);
  });
});
