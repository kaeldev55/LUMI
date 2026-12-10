
export function runStartupValidation(
  validate: () => void,
): boolean {
  try {
    validate();
    return true;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unknown startup configuration error.";

    console.error(
      `[LUMI] Startup validation failed: ${message}`,
    );

    return false;
  }
}
