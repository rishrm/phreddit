// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import BootstrapScreen from "./BootstrapScreen.jsx";

describe("BootstrapScreen", () => {
  it("announces the initial connection state", () => {
    render(<BootstrapScreen phase="connecting" onRetry={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Starting Phreddit" })
    ).toBeTruthy();
    expect(screen.getByRole("status").getAttribute("aria-busy")).toBe("true");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("describes a slow connection without guessing its cause", () => {
    render(<BootstrapScreen phase="waking" onRetry={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Still connecting" })
    ).toBeTruthy();
    expect(screen.getByText(/taking longer than usual/i)).toBeTruthy();
  });

  it("shows a retry action when the connection fails", () => {
    const onRetry = vi.fn();
    render(
      <BootstrapScreen
        phase="error"
        error="The connection timed out after a minute. Please try again."
        onRetry={onRetry}
      />
    );

    expect(screen.getByRole("alert").getAttribute("aria-busy")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Retry connection" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
