import type { Meta, StoryObj } from "@storybook/react";

import { AppStoreProvider } from "../../.storybook/AppStoreDecorator";
import { AnalyzedView } from "./AnalyzedView";

const ANALYZED_TEXT = `<p>To comply with DSS and WCAG, the writer should explain each acronym the first time it appears, use shorter sentences where possible, and provide clear signposting so that readers can understand the document quickly.</p><p>Second sentence for contrast.</p>`;

const meta: Meta<typeof AnalyzedView> = {
  component: AnalyzedView,
  title: "Views/AnalyzedView",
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
        viewStep: "analyzed",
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
