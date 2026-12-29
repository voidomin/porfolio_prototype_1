import React, { useRef, useState } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { useFocusTrap } from "./useFocusTrap";

function TrapHarness({ initialOpen = false }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, dialogRef);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open dialog
      </button>
      {open && (
        <div ref={dialogRef} role="dialog" tabIndex={-1} aria-label="Test dialog">
          <button type="button">First control</button>
          <button type="button" onClick={() => setOpen(false)}>
            Close dialog
          </button>
        </div>
      )}
    </div>
  );
}

describe("useFocusTrap", () => {
  it("moves focus into the dialog, wraps Tab/Shift+Tab, and restores focus on close", () => {
    const rafSpy = jest.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });

    try {
      render(<TrapHarness />);

      const trigger = screen.getByRole("button", { name: "Open dialog" });
      trigger.focus();
      expect(document.activeElement).toBe(trigger);

      fireEvent.click(trigger);

      const dialog = screen.getByRole("dialog", { name: "Test dialog" });
      expect(document.activeElement).toBe(dialog);

      const first = screen.getByRole("button", { name: "First control" });
      const last = screen.getByRole("button", { name: "Close dialog" });

      // Tab from last wraps to first
      last.focus();
      fireEvent.keyDown(document, { key: "Tab" });
      expect(document.activeElement).toBe(first);

      // Shift+Tab from first wraps to last
      fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
      expect(document.activeElement).toBe(last);

      // Closing restores focus back to the trigger button
      act(() => {
        fireEvent.click(last);
      });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(document.activeElement).toBe(trigger);
    } finally {
      rafSpy.mockRestore();
    }
  });
});
