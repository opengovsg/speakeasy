import type { Meta, StoryObj } from "@storybook/react";

import { AppStoreProvider } from "../../.storybook/AppStoreDecorator";
import { DEMO_TEXT } from "../constants/demoContent";
import { DefaultView } from "./DefaultView";

const meta: Meta<typeof DefaultView> = {
  component: DefaultView,
  title: "Views/DefaultView",
};

export default meta;

type Story = StoryObj<typeof meta>;

export const WithSampleText: Story = {
  parameters: {
    chromatic: { delay: 1000 },
  },
  render: () => (
    <AppStoreProvider
      seed={{
        text: DEMO_TEXT,
      }}
    >
      <DefaultView />
    </AppStoreProvider>
  ),
};

export const EmptyText: Story = {
  parameters: {
    chromatic: { delay: 500 },
  },
  render: () => (
    <AppStoreProvider
      seed={{
        text: "",
      }}
    >
      <DefaultView />
    </AppStoreProvider>
  ),
};
