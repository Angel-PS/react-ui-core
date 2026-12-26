import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { PhoneInput } from "./PhoneInput";
import type { PhoneInputProps } from "./PhoneInput.types";

const meta: Meta<typeof PhoneInput> = {
  title: "Components/PhoneInput",
  component: PhoneInput,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof PhoneInput>;

const Controlled = ({ value: initial = "", ...props }: Partial<PhoneInputProps>) => {
  const [value, setValue] = useState(initial ?? "");
  return (
    <PhoneInput
      name="phone"
      label="Teléfono"
      value={value}
      onChange={setValue}
      countryCodes={[
        { value: "+1", label: "🇩🇴 +1" },
        { value: "+34", label: "🇪🇸 +34" },
      ]}
      labels={{ countryCode: "Código de país" }}
      {...props}
    />
  );
};

export const Default: Story = { render: () => <Controlled /> };

export const ConValor: Story = {
  name: "Con valor guardado",
  render: () => <Controlled value="+18095551234" />,
};

export const ConError: Story = {
  name: "Con error",
  render: () => <Controlled required error="Teléfono requerido" />,
};

export const Cargando: Story = {
  name: "Estado de carga",
  render: () => <Controlled loading />,
};
