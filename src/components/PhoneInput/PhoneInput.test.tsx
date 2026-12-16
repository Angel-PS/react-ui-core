import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { PhoneInput } from './PhoneInput';
import { splitPhone } from './splitPhone';
import type { PhoneInputProps } from './PhoneInput.types';

const countryCodes = [
  { value: '+1', label: 'RD +1' },
  { value: '+34', label: 'ES +34' },
];

const Host = ({ initial = '', onChange, ...props }: Partial<PhoneInputProps> & { initial?: string }) => {
  const [value, setValue] = useState(initial);
  return (
    <PhoneInput
      name="phone"
      label="Teléfono"
      countryCodes={countryCodes}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
      {...props}
    />
  );
};

const number = () => screen.getByLabelText('Teléfono') as HTMLInputElement;
const country = () => screen.getByRole('combobox') as HTMLSelectElement;

describe('PhoneInput', () => {
  it('el label apunta al input visible', () => {
    render(<Host />);
    expect(number()).toHaveAttribute('type', 'tel');
    expect(number()).toBeVisible();
  });

  it('el select del país tiene nombre accesible traducible', () => {
    render(<Host labels={{ countryCode: 'Código de país' }} />);
    expect(country()).toHaveAccessibleName('Teléfono: Código de país');
  });

  it('expone obligatorio, inválido y el error en el input visible', () => {
    render(<Host required error="Teléfono requerido" label={undefined} id="phone" />);
    const field = document.getElementById('phone')!;
    expect(field).toHaveAttribute('aria-required', 'true');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Teléfono requerido');
  });

  it('permite el autocompletado de teléfono', () => {
    render(<Host />);
    expect(number()).toHaveAttribute('autocomplete', 'tel-national');
  });

  it('el ref es el input visible, para enfocarlo al fallar la validación', () => {
    const ref = createRef<HTMLInputElement>();
    render(<PhoneInput ref={ref} name="phone" label="Teléfono" />);
    expect(ref.current).toBe(number());
  });

  it('emite el código y los dígitos en un solo texto', () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    fireEvent.change(number(), { target: { value: '8095551234' } });
    expect(onChange).toHaveBeenLastCalledWith('+18095551234');
  });

  it('muestra el número con la máscara y emite solo los dígitos', () => {
    const onChange = vi.fn();
    render(<Host initial="+18095551234" mask="(___) ___-____" onChange={onChange} />);
    expect(number()).toHaveValue('(809) 555-1234');
    fireEvent.change(number(), { target: { value: '(809) 555-' } });
    expect(onChange).toHaveBeenLastCalledWith('+1809555');
    expect(number()).toHaveValue('(809) 555');
  });

  it('emite vacío cuando no quedan dígitos', () => {
    const onChange = vi.fn();
    render(<Host initial="+18095551234" onChange={onChange} />);
    fireEvent.change(number(), { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('muestra un valor guardado separado en sus partes', () => {
    render(<Host initial="+34612345678" />);
    expect(country()).toHaveValue('+34');
    expect(number()).toHaveValue('612345678');
  });

  it('no vuelve a interpretar lo que él mismo emitió', () => {
    const parse = vi.fn(() => ({ countryCode: '+1', number: 'nunca' }));
    render(<Host parse={parse} />);
    fireEvent.change(number(), { target: { value: '809' } });
    fireEvent.change(number(), { target: { value: '8095' } });
    expect(parse).not.toHaveBeenCalled();
    expect(number()).toHaveValue('8095');
  });

  it('conserva el país elegido aunque todavía no haya número', () => {
    render(<Host />);
    fireEvent.change(country(), { target: { value: '+34' } });
    expect(country()).toHaveValue('+34');
    fireEvent.change(number(), { target: { value: '6' } });
    expect(country()).toHaveValue('+34');
  });

  it('cambiar el país re-emite el mismo número', () => {
    const onChange = vi.fn();
    render(<Host initial="+18095551234" onChange={onChange} />);
    fireEvent.change(country(), { target: { value: '+34' } });
    expect(onChange).toHaveBeenLastCalledWith('+348095551234');
  });

  it('se vacía cuando el formulario se reinicia', () => {
    const { rerender } = render(
      <PhoneInput name="phone" label="Teléfono" value="+18095551234" countryCodes={countryCodes} />,
    );
    rerender(<PhoneInput name="phone" label="Teléfono" value="" countryCodes={countryCodes} />);
    expect(number()).toHaveValue('');
  });

  it('muestra un código guardado que la app no ofrece', () => {
    render(
      <Host
        initial="+525512345678"
        parse={() => ({ countryCode: '+52', number: '5512345678' })}
      />,
    );
    expect(country()).toHaveValue('+52');
  });
});

describe('splitPhone', () => {
  const codes = ['+1', '+1809', '+34'];

  it('usa el código conocido más largo', () => {
    expect(splitPhone('+18095551234', codes, '+1')).toEqual({
      countryCode: '+1809',
      number: '5551234',
    });
  });

  it('trata un número sin + como nacional', () => {
    expect(splitPhone('809-555-1234', codes, '+1')).toEqual({
      countryCode: '+1',
      number: '8095551234',
    });
  });

  it('conserva los dígitos de un código desconocido', () => {
    expect(splitPhone('+525512345678', codes, '+1')).toEqual({
      countryCode: '+1',
      number: '525512345678',
    });
  });
});
