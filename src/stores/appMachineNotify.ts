import { handleApiError } from "../lib/apiErrors";
import { sileo } from "../lib/toast";

export const toast = (title: string) => {
  sileo.error({ title });
};

// Aborts never reach here: the isAbort guard routes them away from notifyFailure.
export const reportFailure = (error: Error) => {
  if (error.name === "SchemaError") {
    toast("We couldn't read the improved text. Please try again.");

    return;
  }

  handleApiError(error, {
    tooLarge: "Your text is too long. Please shorten it and try again.",
  });
};
