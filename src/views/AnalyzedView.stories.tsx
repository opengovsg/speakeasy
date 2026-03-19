import type { Meta, StoryObj } from "@storybook/react";

import { AnalyzedView } from "./AnalyzedView";

import { AppStoreProvider } from "../../.storybook/AppStoreDecorator";

const ANALYZED_TEXT = `<p>To comply with DSS and WCAG, the writer should explain each acronym the first time it appears, use shorter sentences where possible, and provide clear signposting so that readers can understand the document quickly.</p><p>Second sentence for contrast.</p>`;

const meta: Meta<typeof AnalyzedView> = {
  title: "Views/AnalyzedView",
  component: AnalyzedView,
};

export default meta;

type Story = StoryObj<typeof meta>;

export const AutoAnalyzed: Story = {
  parameters: {
    chromatic: { delay: 2500 },
  },
  render: () => (
    <AppStoreProvider
      seed={{
        text: ANALYZED_TEXT,
      }}
    >
      <AnalyzedView />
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
      <AnalyzedView />
    </AppStoreProvider>
  ),
};

