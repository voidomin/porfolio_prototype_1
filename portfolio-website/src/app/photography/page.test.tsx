import "@testing-library/jest-dom";
import React from "react";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import PhotographyGalleryPage from "./page";
import { galleryImages } from "@/data/portfolio";

// Mock motion/react to bypass animations and render static components
jest.mock("motion/react", () => {
  const MockDiv = React.forwardRef<HTMLDivElement, any>(({ children, ...props }, ref) => {
    // Remove motion props to avoid React warnings in console
    const { initial, animate, exit, transition, ...rest } = props;
    return (
      <div ref={ref} {...rest}>
        {children}
      </div>
    );
  });
  MockDiv.displayName = "MockDiv";

  const MockButton = React.forwardRef<HTMLButtonElement, any>(({ children, ...props }, ref) => {
    const { initial, animate, exit, transition, ...rest } = props;
    return (
      <button ref={ref} {...rest}>
        {children}
      </button>
    );
  });
  MockButton.displayName = "MockButton";

  return {
    motion: {
      div: MockDiv,
      button: MockButton,
    },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

// Mock next/image to render standard img tags
jest.mock("next/image", () => {
  const MockImage = ({ priority, unoptimized, fill, blurDataURL, placeholder, ...props }: any) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  };
  MockImage.displayName = "MockImage";
  return MockImage;
});

// Mock next/link to render standard a tags
jest.mock("next/link", () => {
  const MockLink = ({ children, href, ...props }: any) => {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  };
  MockLink.displayName = "MockLink";
  return MockLink;
});

// Mock HTMLCanvasElement getContext
const originalGetContext = globalThis.HTMLCanvasElement.prototype.getContext;
const originalClipboard = navigator.clipboard;

describe("PhotographyGalleryPage", () => {
  beforeAll(() => {
    globalThis.HTMLCanvasElement.prototype.getContext = jest.fn().mockReturnValue({
      drawImage: jest.fn(),
      getImageData: jest.fn().mockReturnValue({
        data: new Uint8ClampedArray(400),
      }),
    });

    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: jest.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });
  });

  afterAll(() => {
    globalThis.HTMLCanvasElement.prototype.getContext = originalGetContext;
    Object.defineProperty(navigator, "clipboard", {
      value: originalClipboard,
      writable: true,
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders the photography page with titles and basic filters", () => {
    render(<PhotographyGalleryPage />);

    expect(screen.getByText("Golden Hour Gallery")).toBeInTheDocument();
    expect(screen.getByText("Chapter VI Exhibition")).toBeInTheDocument();

    // Check presence of category filter buttons
    expect(screen.getByText("All Explorations")).toBeInTheDocument();
    expect(screen.getByText("Nature")).toBeInTheDocument();
    expect(screen.getByText("Portrait")).toBeInTheDocument();
    expect(screen.getByText("Street")).toBeInTheDocument();
    expect(screen.getByText("Architecture")).toBeInTheDocument();
  });

  test("category filters update active photography display list", () => {
    render(<PhotographyGalleryPage />);

    // Click 'Street' category
    const streetBtn = screen.getByRole("button", { name: "Street" });
    fireEvent.click(streetBtn);

    // Verify only 'street' category images are rendered in grid
    const streetImages = galleryImages.filter((img) => img.category === "street");
    const otherImages = galleryImages.filter((img) => img.category !== "street");

    streetImages.forEach((img) => {
      if (img.title) {
        expect(screen.getByText(img.title)).toBeInTheDocument();
      }
    });

    // Check that some other category image title is NOT in the document
    const nonStreetFeatured = otherImages.find((img) => img.title && img.featured);
    if (nonStreetFeatured?.title) {
      expect(screen.queryByText(nonStreetFeatured.title)).not.toBeInTheDocument();
    }
  });

  test("search query filters images correctly", () => {
    render(<PhotographyGalleryPage />);

    const searchInput = screen.getByPlaceholderText(/Search by title, location, camera body.../i);

    // Pick the first gallery image with a title to search for
    const targetImage = galleryImages.find((img) => Boolean(img.title));
    expect(targetImage?.title).toBeDefined();
    const targetTitle = targetImage!.title!;

    // Search for a specific image
    fireEvent.change(searchInput, { target: { value: targetTitle } });

    // The searched image should be visible
    expect(screen.getByText(targetTitle)).toBeInTheDocument();

    // Other images should be filtered out
    const otherImage = galleryImages.find((img) => img.title && img.title !== targetTitle);
    if (otherImage?.title) {
      expect(screen.queryByText(otherImage.title)).not.toBeInTheDocument();
    }
  });

  test("camera select dropdown renders and defaults to showing every photo", () => {
    // gallery.json currently carries no real EXIF data (the placeholder
    // stock photos' fabricated camera/lens/location metadata was
    // deliberately stripped — see CHANGELOG), so this only exercises the
    // dropdown's base behavior rather than asserting specific camera
    // values, which would just reintroduce fake data into the test.
    render(<PhotographyGalleryPage />);

    const cameraDropdown = screen.getAllByRole("combobox")[0];
    expect(within(cameraDropdown).getByText("All Cameras")).toBeInTheDocument();

    const someFeatured = galleryImages.find((img) => img.featured && img.title);
    expect(someFeatured).toBeDefined();
    if (someFeatured?.title) {
      expect(screen.getByText(someFeatured.title)).toBeInTheDocument();
    }
  });

  test("opens lightbox modal and shows details when a photo card is clicked", () => {
    render(<PhotographyGalleryPage />);

    // Click on the first featured photo card in the grid
    const firstFeaturedImage = galleryImages.find((img) => img.featured && img.title);
    expect(firstFeaturedImage).toBeDefined();

    if (firstFeaturedImage?.title) {
      const searchTitle = firstFeaturedImage.title;
      // Find button corresponding to this image. We can search by text of the title or get the button
      const imageButton = screen
        .getAllByRole("button")
        .find((btn) => btn.textContent?.includes(searchTitle));
      expect(imageButton).toBeDefined();

      if (imageButton) {
        fireEvent.click(imageButton);
      }

      // Lightbox should be open now. Check that modal elements exist
      const dialog = screen.getByRole("dialog");
      expect(dialog).toBeInTheDocument();
      expect(screen.getByLabelText("Close lightbox")).toBeInTheDocument();

      // Check title and EXIF data presence in the lightbox
      expect(within(dialog).getByText(firstFeaturedImage.title)).toBeInTheDocument();
      if (firstFeaturedImage.exif?.camera) {
        expect(within(dialog).getByText(firstFeaturedImage.exif.camera)).toBeInTheDocument();
      }
    }
  });

  test("lightbox modal allows copy, next/prev navigation and closes", async () => {
    render(<PhotographyGalleryPage />);

    // "Copy Specs" copies whatever details are available (title, and any
    // EXIF fields present) — it doesn't require EXIF specifically, so this
    // just needs any featured photo with a title, not one carrying (fake)
    // camera metadata.
    const featuredImages = galleryImages.filter((img) => img.featured && img.title);
    expect(featuredImages.length).toBeGreaterThan(1);

    const firstImage = featuredImages[0];

    if (firstImage.title) {
      const searchTitle = firstImage.title;
      // Open lightbox for the first image
      const imageButton = screen
        .getAllByRole("button")
        .find((btn) => btn.textContent?.includes(searchTitle));
      expect(imageButton).toBeDefined();
      if (imageButton) {
        fireEvent.click(imageButton);
      }

      const dialog = screen.getByRole("dialog");
      expect(dialog).toBeInTheDocument();

      // Test Copy technical specs functionality on the EXIF-equipped first image
      const copyBtn = screen.getByLabelText("Copy camera details");
      await act(async () => {
        fireEvent.click(copyBtn);
      });
      expect(navigator.clipboard.writeText).toHaveBeenCalled();

      // Test navigation to Next photo
      const nextBtn = screen.getByLabelText("Next photo");
      fireEvent.click(nextBtn);

      // Verify next photo's title heading (inside the modal) is loaded
      const modalHeading = within(dialog).getByRole("heading", { level: 3 });
      expect(modalHeading).toBeInTheDocument();

      // Test closing the lightbox
      const closeBtn = screen.getByLabelText("Close dialog");
      fireEvent.click(closeBtn);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    }
  });

  test("grid view theme switching works", () => {
    render(<PhotographyGalleryPage />);

    const matteBtn = screen.getByRole("button", { name: "Museum Matte" });
    fireEvent.click(matteBtn);

    // Check that Minimal button exists and can be clicked to switch back
    const minimalBtn = screen.getByRole("button", { name: "Minimal" });
    expect(minimalBtn).toBeInTheDocument();
    fireEvent.click(minimalBtn);
  });

  test("cinematic filmstrip view switching works", () => {
    render(<PhotographyGalleryPage />);

    const filmstripBtn = screen.getByRole("button", { name: "Cinematic Filmstrip" });
    fireEvent.click(filmstripBtn);

    // Verify it renders the filmstrip tracks / elements
    expect(screen.getByText("Exhibition Track")).toBeInTheDocument();

    // Switch back to Grid
    const gridBtn = screen.getByRole("button", { name: "Grid View" });
    fireEvent.click(gridBtn);
    expect(screen.queryByText("Exhibition Track")).not.toBeInTheDocument();
  });

  test("groups stacked photos into a single card with inline sliding and lightbox stack tray", () => {
    render(<PhotographyGalleryPage />);

    // Both Kanyakumari bridge frames share stackId, so Path Into Silence shows on top
    // and Luminous Mist Path is tucked inside the stack until slid to.
    expect(screen.getByText("Path Into Silence")).toBeInTheDocument();
    expect(screen.queryByText("Luminous Mist Path")).not.toBeInTheDocument();

    // Slide to the second frame inside the stacked card
    const nextInStackBtn = screen.getByRole("button", { name: "Next photo in stack" });
    fireEvent.click(nextInStackBtn);
    expect(screen.getByText("Luminous Mist Path")).toBeInTheDocument();

    // Open Lightbox on the active stacked frame and verify the stack picker tray appears
    const stackedTitleBtn = screen
      .getAllByRole("button")
      .find((btn) => btn.textContent?.includes("Luminous Mist Path"));
    expect(stackedTitleBtn).toBeDefined();
    fireEvent.click(stackedTitleBtn!);

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("Photo stack selector")).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Select stack photo 1/i)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Select stack photo 2/i)).toBeInTheDocument();
  });
});
