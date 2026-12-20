import type { ViewStep } from "./appMachineTypes";

export const screenOf = (snapshot: {
  matches: (value: ViewStep | "generating") => boolean;
}): ViewStep => {
  if (snapshot.matches("improved")) {
    return "improved";
  }

  if (snapshot.matches("default")) {
    return "default";
  }

  return "analyzed";
};
