import "@testing-library/jest-dom";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import TaalChakraPreview from "./TaalChakraPreview";

describe("TaalChakraPreview", () => {
  it("switches notation across English, Kannada, and Devanagari scripts", () => {
    render(<TaalChakraPreview />);

    expect(screen.getByTestId("active-bol")).toHaveTextContent("Dha");

    fireEvent.click(screen.getByRole("button", { name: "ಕನ್ನಡ" }));
    expect(screen.getByTestId("active-bol")).toHaveTextContent("ಧಾ");

    fireEvent.click(screen.getByRole("button", { name: "देवनागरी" }));
    expect(screen.getByTestId("active-bol")).toHaveTextContent("धा");
  });

  it("updates active matra when clicking a beat node on the dial", () => {
    render(<TaalChakraPreview />);

    fireEvent.click(screen.getByRole("button", { name: "Matra 10: Tin" }));
    expect(screen.getByTestId("active-bol")).toHaveTextContent("Tin");
    expect(screen.getByText("Matra 10/16")).toBeInTheDocument();
  });

  it("toggles Play/Stop and updates BPM via the tempo slider", () => {
    render(<TaalChakraPreview />);

    const playBtn = screen.getByRole("button", { name: /Play Teentaal/i });
    fireEvent.click(playBtn);
    expect(screen.getByRole("button", { name: /Stop/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Stop/i }));
    expect(screen.getByRole("button", { name: /Play Teentaal/i })).toBeInTheDocument();

    const slider = screen.getByLabelText("Tempo in BPM");
    fireEvent.change(slider, { target: { value: "160" } });
    expect(screen.getByText("160 BPM")).toBeInTheDocument();
  });
});
