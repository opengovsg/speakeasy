import "@tiptap/core";

declare module "@tiptap/core" {
  interface ChainedCommands {
    setParagraph: () => ChainedCommands;
    toggleHeading: (attributes: { level: number }) => ChainedCommands;
  }
}
