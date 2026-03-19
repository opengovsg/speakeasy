import type { Meta, StoryObj } from "@storybook/react";

import { DEMO_TEXT } from "../constants/demoContent";
import { DefaultView } from "./DefaultView";

import { AppStoreProvider } from "../../.storybook/AppStoreDecorator";

const meta: Meta<typeof DefaultView> = {
  title: "Views/DefaultView",
  component: DefaultView,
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

