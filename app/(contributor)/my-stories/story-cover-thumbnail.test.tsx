import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { mintMock } = vi.hoisted(() => ({
  mintMock: vi.fn(async (mediaIds: string[]) =>
    Object.fromEntries(
      mediaIds.map((id) => [
        id,
        { url: `https://example.test/signed/${id}.jpg` },
      ]),
    ),
  ),
}));
vi.mock("@/app/(contributor)/stories/[id]/media-actions", () => ({
  mintPreviewUrlsAction: mintMock,
}));

import { StoryCoverThumbnail } from "./story-cover-thumbnail";

describe("StoryCoverThumbnail", () => {
  it("holds a shimmer, not a spinner, until the photo itself has loaded", async () => {
    // A mediaId no other test uses, so the module-level URL cache is cold.
    render(<StoryCoverThumbnail mediaId="cover-a" altText="A red van" />);

    const shimmer = screen.getByRole("status", { name: "Loading image" });
    expect(shimmer).toHaveClass("nf-skeleton");
    expect(shimmer.querySelector("svg")).toBeNull();

    // The URL arrives first; the shimmer stays while the bytes download.
    const img = await screen.findByRole("img", { name: "A red van" });
    expect(img).toHaveAttribute(
      "src",
      "https://example.test/signed/cover-a.jpg",
    );
    expect(img).toHaveClass("opacity-0");
    expect(
      screen.getByRole("status", { name: "Loading image" }),
    ).toBeInTheDocument();

    fireEvent.load(img);

    expect(
      screen.queryByRole("status", { name: "Loading image" }),
    ).not.toBeInTheDocument();
    expect(img).toHaveClass("opacity-100");
    // Fills its frame, cropped rather than letterboxed.
    expect(img).toHaveClass("h-full", "w-full", "object-cover");
    // The resolve motion collapses for reduced-motion users.
    expect(img).toHaveClass("motion-reduce:transition-none");
  });

  it("shows the story cover fallback when there is no cover at all", () => {
    mintMock.mockClear();
    render(<StoryCoverThumbnail mediaId={null} altText={null} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(mintMock).not.toHaveBeenCalled();
  });

  it("asks the photo proxy for the small card copy of a Drive photo", async () => {
    mintMock.mockImplementationOnce(async (ids: string[]) =>
      Object.fromEntries(ids.map((id) => [id, { url: `/media/${id}` }])),
    );
    render(
      <StoryCoverThumbnail
        mediaId="drive-b"
        altText="A hut"
        fallbackSizes="80px"
      />,
    );
    const img = await screen.findByRole("img", { name: "A hut" });
    expect(img).toHaveAttribute("src", "/media/drive-b?w=640");
    expect(img).toHaveAttribute(
      "srcset",
      "/media/drive-b?w=640 640w, /media/drive-b?w=1080 1080w",
    );
    expect(img).toHaveAttribute("sizes", "80px");
  });

  it("asks for every thumbnail on screen in one batched call", async () => {
    mintMock.mockClear();
    render(
      <>
        <StoryCoverThumbnail mediaId="batch-1" altText="One" />
        <StoryCoverThumbnail mediaId="batch-2" altText="Two" />
        <StoryCoverThumbnail mediaId="batch-3" altText="Three" />
      </>,
    );
    await screen.findByRole("img", { name: "Three" });
    expect(mintMock).toHaveBeenCalledTimes(1);
    expect(mintMock).toHaveBeenCalledWith(["batch-1", "batch-2", "batch-3"]);
  });
});
