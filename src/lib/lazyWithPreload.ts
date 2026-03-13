import { lazy } from "react";

type DefaultExport<T> = { default: T };

/**
 * Wraps React.lazy with a stable preload function so callers can:
 *
 * - Use the lazy component via `Component`
 * - Preload its chunk via `preload` on hover / focus
 */
export function lazyWithPreload<T extends React.ComponentType<any>>(
  importer: () => Promise<DefaultExport<T>>,
) {
  const Component = lazy(importer);

  const preload = () => {
    void importer();
  };

  return { Component, preload };
}
