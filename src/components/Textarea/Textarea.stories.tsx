import type { Meta, StoryObj } from "@storybook/react";
import { Textarea } from "./Textarea";

const meta: Meta<typeof Textarea> = {
  title: "Components/Textarea",
  component: Textarea,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof Textarea>;

export const Default: Story = {
  args: { label: "Notas", placeholder: "Observaciones…" },
};

export const ConError: Story = {
  name: "Con error",
  args: { label: "Notas", error: "Campo requerido", required: true },
};

export const ConHint: Story = {
  name: "Con hint",
  args: { label: "Notas", hint: "El cliente no ve este texto." },
};

export const Cargando: Story = {
  name: "Estado de carga",
  args: { label: "Notas", loading: true },
};
