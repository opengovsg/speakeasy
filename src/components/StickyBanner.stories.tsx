import type { Meta, StoryObj } from "@storybook/react";

import { StickyBanner } from "./StickyBanner";

const meta: Meta<typeof StickyBanner> = {
  title: "Components/StickyBanner",
  component: StickyBanner,
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <StickyBanner />,
};

