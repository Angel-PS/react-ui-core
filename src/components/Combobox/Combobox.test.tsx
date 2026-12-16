import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { Combobox } from './Combobox';
import { Modal } from '../Modal';
import type { ComboboxProps } from './Combobox.types';
import type { Option } from '../../types';

const options: Option[] = [
  { value: 'a', label: 'Ana Pérez' },
  { value: 'b', label: 'José Martínez' },
  { value: 'c', label: 'Pedro Gómez' },
];

type HostProps = Partial<ComboboxProps> & { initial?: string | number | null };

/** Controlled host: what a react-hook-form `Controller` does. */
const Host = ({ initial = '', onChange, ...props }: HostProps) => {
  const [value, setValue] = useState<string | number | null>(initial);
  return (
    <Combobox
      name="customerId"
      label="Cliente"
      options={options}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
      {...props}
    />
  );
};

const input = () => screen.getByRole('combobox', { name: 'Cliente' }) as HTMLInputElement;
const optionsShown = () => screen.queryAllByRole('option').map((o) => o.textContent);

/** Runs the deferred (setTimeout 0) close that blur schedules. */
const flushBlur = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 5)));

describe('Combobox', () => {
  it('muestra la descripción de cada opción y también busca por ella', () => {
    render(
      <Host
        options={[
          { value: 'a', label: 'Ferretería', description: '101000100' },
          { value: 'b', label: 'Farmacia', description: '101020374' },
        ]}
      />,
    );
    fireEvent.focus(input());
    expect(optionsShown()).toEqual(['Ferretería101000100', 'Farmacia101020374']);
    fireEvent.change(input(), { target: { value: '20374' } });
    expect(optionsShown()).toEqual(['Farmacia101020374']);
    fireEvent.click(screen.getByRole('option'));
    expect(input()).toHaveValue('Farmacia');
  });

  describe('etiqueta y estado del campo', () => {
    it('asocia el label al input con htmlFor + id', () => {
      render(<Host />);
      expect(screen.getByLabelText('Cliente')).toBe(input());
      expect(input()).toHaveAttribute('id', 'customerId');
    });

    it('marca el campo como obligatorio (asterisco y aria-required)', () => {
      render(<Host required />);
      const field = screen.getByRole('combobox');
      expect(screen.getByText('*')).toBeInTheDocument();
      expect(field).toHaveAttribute('aria-required', 'true');
    });

    it('enlaza el error por aria-describedby y lo anuncia', () => {
      render(<Host error="Cliente requerido" aria-describedby="extra" hint="Busca por nombre" />);
      expect(input()).toHaveAttribute('aria-invalid', 'true');
      expect(input()).toHaveAttribute(
        'aria-describedby',
        'extra customerId-error customerId-hint',
      );
      expect(screen.getByRole('alert')).toHaveTextContent('Cliente requerido');
    });

    it('con showError=false sigue inválido pero no pinta el texto', () => {
      render(<Host error="Cliente requerido" showError={false} />);
      expect(input()).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('desactiva el autocompletado del navegador', () => {
      render(<Host />);
      expect(input()).toHaveAttribute('autocomplete', 'off');
    });

    it('muestra un skeleton mientras carga', () => {
      const { container } = render(<Host loading />);
      expect(container.querySelector('.skeleton')).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });

    it('reenvía el ref al input', () => {
      const ref = createRef<HTMLInputElement>();
      render(<Combobox ref={ref} name="x" label="Cliente" options={options} />);
      expect(ref.current).toBe(input());
    });
  });

  describe('apertura', () => {
    it('abre la lista al enfocar', () => {
      render(<Host />);
      fireEvent.focus(input());
      expect(optionsShown()).toEqual(['Ana Pérez', 'José Martínez', 'Pedro Gómez']);
      expect(input()).toHaveAttribute('aria-expanded', 'true');
      expect(input()).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    });

    it.each([
      ['deshabilitado', { disabled: true }],
      ['de solo lectura', { readOnly: true }],
      ['con un valor', { initial: 'a' }],
    ])('no abre la lista si está %s', (_caso, props) => {
      render(<Host {...props} />);
      fireEvent.focus(input());
      fireEvent.click(input());
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it.each([undefined, null, ''])('trata %s como vacío, no como preseleccionado', (empty) => {
      render(<Combobox name="x" label="Cliente" options={options} value={empty} />);
      fireEvent.focus(input());
      expect(input()).not.toHaveAttribute('readonly');
      expect(optionsShown()).toHaveLength(3);
    });

    it('acepta 0 como un valor real', () => {
      render(
        <Combobox name="x" label="Cliente" value={0} options={[{ value: 0, label: 'Ninguno' }]} />,
      );
      expect(input()).toHaveValue('Ninguno');
    });

    it('filtra sin distinguir acentos ni mayúsculas', () => {
      render(<Host />);
      fireEvent.change(input(), { target: { value: 'jose mar' } });
      expect(optionsShown()).toEqual(['José Martínez']);
    });
  });

  describe('toques en móvil', () => {
    it('presionar la lista o una opción no le quita el foco al input', () => {
      render(<Host />);
      fireEvent.focus(input());
      const option = screen.getByRole('option', { name: 'Ana Pérez' });
      const panel = screen.getByRole('listbox').parentElement!;

      for (const target of [option, panel]) {
        const pointer = createEvent.pointerDown(target);
        fireEvent(target, pointer);
        expect(pointer.defaultPrevented).toBe(true);

        const mouse = createEvent.mouseDown(target);
        fireEvent(target, mouse);
        expect(mouse.defaultPrevented).toBe(true);
      }
    });

    it('el blur cierra la lista en el siguiente tick, no de inmediato', async () => {
      render(<Host />);
      fireEvent.focus(input());
      fireEvent.blur(input());
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      await flushBlur();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('si el blur llega antes que el click, la opción igual se selecciona', () => {
      const onChange = vi.fn();
      render(<Host onChange={onChange} />);
      fireEvent.focus(input());
      const option = screen.getByRole('option', { name: 'Pedro Gómez' });
      fireEvent.blur(input());
      fireEvent.click(option);
      expect(onChange).toHaveBeenCalledWith('c');
      expect(input()).toHaveValue('Pedro Gómez');
    });

    it('el blur nunca borra el valor', async () => {
      const onChange = vi.fn();
      render(<Host initial="b" onChange={onChange} />);
      fireEvent.focus(input());
      fireEvent.blur(input());
      await flushBlur();
      expect(onChange).not.toHaveBeenCalled();
      expect(input()).toHaveValue('José Martínez');
    });

    it('tras elegir con el dedo suelta el foco, para que se oculte el teclado', () => {
      render(<Host />);
      act(() => input().focus());
      const option = screen.getByRole('option', { name: 'Ana Pérez' });
      const press = createEvent.pointerDown(option);
      Object.defineProperty(press, 'pointerType', { value: 'touch' });
      fireEvent(option, press);
      fireEvent.click(option);
      expect(input()).not.toHaveFocus();
    });

    it('tras elegir con el mouse conserva el foco', () => {
      render(<Host />);
      act(() => input().focus());
      const option = screen.getByRole('option', { name: 'Ana Pérez' });
      fireEvent.pointerDown(option);
      fireEvent.click(option);
      expect(input()).toHaveFocus();
    });

    it('un toque fuera cierra la lista aunque no haya blur (iOS)', () => {
      render(
        <>
          <Host />
          <p>Fuera</p>
        </>,
      );
      fireEvent.focus(input());
      fireEvent.pointerDown(screen.getByText('Fuera'));
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  it('una flecha avisa de que hay una lista, hasta que se elige', () => {
    const { container } = render(<Host />);
    const arrow = () => container.querySelector('.fa-chevron-down');
    expect(arrow()).toHaveAttribute('aria-hidden', 'true');
    expect(arrow()).toHaveClass('pointer-events-none');
    expect(arrow()).not.toHaveClass('rotate-180');
    fireEvent.focus(input());
    expect(arrow()).toHaveClass('rotate-180');
    fireEvent.click(screen.getByRole('option', { name: 'Ana Pérez' }));
    expect(arrow()).toBeNull();
  });

  describe('selección y limpieza', () => {
    it('elegir cierra la lista, bloquea el texto y avisa', () => {
      const onChange = vi.fn();
      const onSelectOption = vi.fn();
      render(<Host onChange={onChange} onSelectOption={onSelectOption} />);
      fireEvent.focus(input());
      fireEvent.click(screen.getByRole('option', { name: 'Ana Pérez' }));
      expect(onChange).toHaveBeenCalledWith('a');
      expect(onSelectOption).toHaveBeenCalledWith(options[0]);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(input()).toHaveValue('Ana Pérez');
      expect(input()).toHaveAttribute('readonly');
      expect(input()).not.toBeDisabled();
    });

    it('el botón de limpiar es enfocable, tiene nombre y devuelve el foco al input', () => {
      const onChange = vi.fn();
      const onClear = vi.fn();
      render(<Host initial="a" onChange={onChange} onClear={onClear} labels={{ clear: 'Limpiar' }} />);
      const clear = screen.getByRole('button', { name: 'Limpiar Cliente' });
      expect(clear).toHaveAttribute('type', 'button');
      fireEvent.click(clear);
      expect(onChange).toHaveBeenCalledWith('');
      expect(onClear).toHaveBeenCalledTimes(1);
      expect(input()).toHaveFocus();
      expect(input()).toHaveValue('');
    });

    it.each([{ disabled: true }, { readOnly: true }])(
      'no ofrece limpiar con %o',
      (props) => {
        render(<Host initial="a" {...props} />);
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
      },
    );

    it('limpia el texto escrito cuando el valor se borra desde afuera', () => {
      const { rerender } = render(
        <Combobox name="x" label="Cliente" options={options} value="" />,
      );
      fireEvent.change(input(), { target: { value: 'ana' } });
      rerender(<Combobox name="x" label="Cliente" options={options} value="a" />);
      rerender(<Combobox name="x" label="Cliente" options={options} value="" />);
      expect(input()).toHaveValue('');
    });

    it('muestra selectedOption cuando el valor no está en la página cargada', () => {
      render(
        <Combobox
          name="x"
          label="Cliente"
          options={options}
          value="z"
          selectedOption={{ value: 'z', label: 'Zoila Reyes' }}
        />,
      );
      expect(input()).toHaveValue('Zoila Reyes');
    });

    it('recuerda la opción elegida aunque la búsqueda cambie las opciones', () => {
      const { rerender } = render(<Host />);
      fireEvent.focus(input());
      fireEvent.click(screen.getByRole('option', { name: 'Ana Pérez' }));
      rerender(<Host options={[{ value: 'q', label: 'Otra' }]} />);
      expect(input()).toHaveValue('Ana Pérez');
    });
  });

  describe('teclado', () => {
    it('recorre las opciones con las flechas y da la vuelta', () => {
      render(<Host />);
      fireEvent.focus(input());
      const active = () => document.getElementById(input().getAttribute('aria-activedescendant')!);

      fireEvent.keyDown(input(), { key: 'ArrowDown' });
      expect(active()).toHaveTextContent('Ana Pérez');
      expect(active()).toHaveAttribute('aria-selected', 'true');
      fireEvent.keyDown(input(), { key: 'ArrowUp' });
      expect(active()).toHaveTextContent('Pedro Gómez');
      fireEvent.keyDown(input(), { key: 'ArrowDown' });
      expect(active()).toHaveTextContent('Ana Pérez');
    });

    it('Enter elige la opción activa y no envía el formulario', () => {
      const onChange = vi.fn();
      render(<Host onChange={onChange} />);
      fireEvent.focus(input());
      fireEvent.keyDown(input(), { key: 'ArrowDown' });
      const enter = createEvent.keyDown(input(), { key: 'Enter' });
      fireEvent(input(), enter);
      expect(onChange).toHaveBeenCalledWith('a');
      expect(enter.defaultPrevented).toBe(true);
    });

    it('flecha abajo abre la lista cerrada', () => {
      render(<Host />);
      fireEvent.focus(input());
      fireEvent.keyDown(input(), { key: 'Escape' });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      fireEvent.keyDown(input(), { key: 'ArrowDown' });
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('Escape cierra la lista antes que el Modal que la contiene', () => {
      const onHide = vi.fn();
      render(
        <Modal title="Reserva" onHide={onHide}>
          <Host />
        </Modal>,
      );
      fireEvent.focus(input());
      fireEvent.keyDown(input(), { key: 'Escape' });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(onHide).not.toHaveBeenCalled();
      fireEvent.keyDown(input(), { key: 'Escape' });
      expect(onHide).toHaveBeenCalledTimes(1);
    });
  });

  describe('dónde vive la lista', () => {
    it('dentro del Modal: aria-modal oculta todo lo que queda fuera', () => {
      render(
        <Modal title="Reserva">
          <Host />
        </Modal>,
      );
      fireEvent.focus(input());
      expect(screen.getByRole('dialog')).toContainElement(screen.getByRole('listbox'));
    });

    it('en document.body cuando no hay Modal', () => {
      const { container } = render(<Host />);
      fireEvent.focus(input());
      expect(container).not.toContainElement(screen.getByRole('listbox'));
    });
  });

  describe('búsqueda en el servidor', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('avisa una sola vez, después del debounce', () => {
      const onSearch = vi.fn();
      render(<Host onSearch={onSearch} searchDebounceMs={200} />);
      fireEvent.change(input(), { target: { value: 'a' } });
      fireEvent.change(input(), { target: { value: 'an' } });
      expect(onSearch).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(200));
      expect(onSearch).toHaveBeenCalledTimes(1);
      expect(onSearch).toHaveBeenCalledWith('an');
    });

    it('no filtra en el cliente: el servidor pudo coincidir por teléfono', () => {
      render(<Host onSearch={vi.fn()} searchDebounceMs={0} />);
      fireEvent.change(input(), { target: { value: '809555' } });
      act(() => vi.advanceTimersByTime(1));
      expect(optionsShown()).toHaveLength(3);
    });

    it('oculta las opciones viejas mientras busca', () => {
      render(<Host onSearch={vi.fn()} isSearching labels={{ searching: 'Buscando…' }} />);
      fireEvent.focus(input());
      expect(optionsShown()).toEqual([]);
      expect(screen.getByRole('status')).toHaveTextContent('Buscando…');
    });

    it('también las oculta durante el debounce', () => {
      render(<Host onSearch={vi.fn()} searchDebounceMs={200} />);
      fireEvent.change(input(), { target: { value: 'x' } });
      expect(optionsShown()).toEqual([]);
      act(() => vi.advanceTimersByTime(200));
      expect(optionsShown()).toHaveLength(3);
    });

    it('limpiar cancela la búsqueda pendiente y busca vacío', () => {
      const onSearch = vi.fn();
      const { rerender } = render(
        <Combobox name="x" label="Cliente" options={options} value="" onSearch={onSearch} />,
      );
      fireEvent.change(input(), { target: { value: 'ana' } });
      rerender(<Combobox name="x" label="Cliente" options={options} value="a" onSearch={onSearch} />);
      fireEvent.click(screen.getByRole('button', { name: 'Clear Cliente' }));
      act(() => vi.advanceTimersByTime(1000));
      expect(onSearch.mock.calls).toEqual([['']]);
    });

    it('pide más al llegar al final de la lista', () => {
      const onScrollEnd = vi.fn();
      render(<Host onSearch={vi.fn()} hasMore onScrollEnd={onScrollEnd} />);
      fireEvent.focus(input());
      fireEvent.scroll(screen.getByRole('listbox'));
      expect(onScrollEnd).toHaveBeenCalled();
    });

    it('no pide más si ya está cargando', () => {
      const onScrollEnd = vi.fn();
      render(<Host onSearch={vi.fn()} hasMore isLoadingMore onScrollEnd={onScrollEnd} />);
      fireEvent.focus(input());
      fireEvent.scroll(screen.getByRole('listbox'));
      expect(onScrollEnd).not.toHaveBeenCalled();
    });

    it('un debounce pendiente no se dispara tras desmontar', () => {
      const onSearch = vi.fn();
      const { unmount } = render(<Host onSearch={onSearch} />);
      fireEvent.change(input(), { target: { value: 'a' } });
      unmount();
      act(() => vi.advanceTimersByTime(1000));
      expect(onSearch).not.toHaveBeenCalled();
    });
  });

  describe('anuncios', () => {
    it('anuncia cuántos resultados hay', () => {
      render(<Host labels={{ resultCount: (n) => `${n} resultados` }} />);
      fireEvent.focus(input());
      expect(screen.getByRole('status')).toHaveTextContent('3 resultados');
    });

    it('anuncia que no hay coincidencias', () => {
      render(<Host labels={{ noResults: 'Sin resultados' }} />);
      fireEvent.change(input(), { target: { value: 'zzz' } });
      expect(screen.getByRole('status')).toHaveTextContent('Sin resultados');
    });
  });
});
