import { lazy } from "react";

interface DefaultExport<T> {
  default: T;
}

export function lazyWithPreload<Props extends Record<string, unknown>>(
  importer: () => Promise<DefaultExport<React.ComponentType<Props>>>
) {
  const Component = lazy(importer);

  const preload = (): void => {
    void importer();
  };

  return { Component, preload };
}
