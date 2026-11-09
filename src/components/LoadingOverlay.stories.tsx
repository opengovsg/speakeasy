import type { Meta, StoryObj } from "@storybook/react";

import { LoadingOverlay } from "./LoadingOverlay";

const meta: Meta<typeof LoadingOverlay> = {
  component: LoadingOverlay,
  title: "Components/LoadingOverlay",
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: {
    chromatic: { delay: 2500 },
  },
  render: () => <LoadingOverlay />,
};
