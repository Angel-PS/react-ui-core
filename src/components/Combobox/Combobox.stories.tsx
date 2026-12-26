import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Combobox } from "./Combobox";
import { Modal } from "../Modal";
import type { ComboboxProps } from "./Combobox.types";

const meta: Meta<typeof Combobox> = {
  title: "Components/Combobox",
  component: Combobox,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof Combobox>;

const options = [
  { value: "a", label: "Ana Pérez" },
  { value: "b", label: "José Martínez" },
  { value: "c", label: "Pedro Gómez" },
];

const es: ComboboxProps["labels"] = {
  clear: "Limpiar",
  noResults: "Sin resultados",
  searching: "Buscando…",
  loadingMore: "Cargando más…",
  resultCount: (count) => `${count} resultados`,
};

const Controlled = (props: Partial<ComboboxProps>) => {
  const [value, setValue] = useState<string | number>("");
  return (
    <Combobox
      name="customer"
      label="Cliente"
      options={options}
      value={value}
      onChange={setValue}
      labels={es}
      {...props}
    />
  );
};

export const Default: Story = { render: () => <Controlled /> };

export const Requerido: Story = {
  render: () => <Controlled required placeholder="Busca un cliente" />,
};

export const ConError: Story = {
  name: "Con error",
  render: () => <Controlled required error="Selecciona un cliente" />,
};

export const Seleccionado: Story = {
  render: () => <Controlled value="b" />,
};

export const SoloLectura: Story = {
  name: "Solo lectura",
  render: () => <Controlled value="b" readOnly />,
};

export const Cargando: Story = {
  name: "Estado de carga",
  render: () => <Controlled loading />,
};

/** The selected record is not on the loaded page of a server search. */
export const ValorFueraDeLaPagina: Story = {
  name: "Valor fuera de la página",
  render: () => (
    <Controlled
      value="z"
      selectedOption={{ value: "z", label: "Zoila Reyes" }}
      onSearch={() => {}}
    />
  ),
};

/** The list is rendered inside the dialog, so `aria-modal` does not hide it. */
export const DentroDeModal: Story = {
  name: "Dentro de un Modal",
  render: () => (
    <Modal title="Nueva reserva" size="sm" closeLabel="Cerrar">
      <Controlled />
    </Modal>
  ),
};
