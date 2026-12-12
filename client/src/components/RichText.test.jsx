// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import RichText from "./RichText.jsx";

afterEach(cleanup);

describe("RichText", () => {
  it("renders Markdown links and strips inline styles and event handlers", () => {
    render(
      <RichText
        text={'[Read more](https://example.com/news) <strong style="color:red" onclick="ignored()">News</strong>'}
      />
    );
    const link = screen.getByRole("link", { name: "Read more" });
    expect(link.href).toBe("https://example.com/news");
    expect(link.target).toBe("_blank");
    expect(link.relList.contains("noopener")).toBe(true);
    expect(link.relList.contains("noreferrer")).toBe(true);
    const strong = screen.getByText("News");
    expect(strong.tagName).toBe("STRONG");
    expect(strong.hasAttribute("style")).toBe(false);
    expect(strong.hasAttribute("onclick")).toBe(false);
  });

  it("only includes images when enabled and applies the image privacy settings", () => {
    const text = "![Photograph](https://example.com/photo.jpg)";
    const { rerender } = render(<RichText text={text} />);
    expect(screen.queryByRole("img")).toBeNull();

    rerender(<RichText text={text} allowImages />);
    const image = screen.getByRole("img", { name: "Photograph" });
    expect(image.src).toBe("https://example.com/photo.jpg");
    expect(image.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(image.getAttribute("loading")).toBe("lazy");
  });
});
