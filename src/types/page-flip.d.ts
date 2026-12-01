/* Minimal types for page-flip 2.0.7 (StPageFlip). The package ships no
   bundled declarations, so this covers the surface Grantha uses. */
declare module "page-flip" {
  export interface PageFlipEvent {
    data: unknown;
    object: PageFlip;
  }

  export interface PageFlipUI {
    destroy(): void;
  }

  export class PageFlip {
    constructor(element: HTMLElement, settings: Record<string, unknown>);
    loadFromHTML(items: HTMLElement[] | NodeListOf<HTMLElement>): void;
    updateFromHtml(items: HTMLElement[] | NodeListOf<HTMLElement>): void;
    clear(): void;
    destroy(): void;
    flipNext(corner?: string): void;
    flipPrev(corner?: string): void;
    flip(page: number, corner?: string): void;
    turnToPage(page: number): void;
    getCurrentPageIndex(): number;
    getPageCount(): number;
    getOrientation(): "portrait" | "landscape";
    getUI(): PageFlipUI;
    getState(): string;
    on(event: string, callback: (e: PageFlipEvent) => void): void;
  }
}
