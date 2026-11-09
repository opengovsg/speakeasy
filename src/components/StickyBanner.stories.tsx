import type { Meta, StoryObj } from "@storybook/react";

import { StickyBanner } from "./StickyBanner";

const meta: Meta<typeof StickyBanner> = {
  component: StickyBanner,
  title: "Components/StickyBanner",
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <StickyBanner />,
};
