export const CANVAS_GLOBAL_STYLES = `
  /*
    We don't use Tina native blocksmenu and they make page higher than document height (on the last section). So this is quick fix
  */
  [class^=BlocksMenu] {
    display: none !important;
  }

  body {
    margin: 0;
    padding: 0;
    overflow-x: hidden;
  }

  :root {
    --tina-color-primary-light: #2296fe;
    --tina-color-primary: #2296fe;
    --tina-color-primary-dark: #0574e4;
    --tina-color-error-light: #eb6337;
    --tina-color-error: #ec4815;
    --tina-color-error-dark: #dc4419;
    --tina-color-warning-light: #f5e06e;
    --tina-color-warning: #e9d050;
    --tina-color-warning-dark: #d3ba38;
    --tina-color-success-light: #57c355;
    --tina-color-success: #3cad3a;
    --tina-color-success-dark: #249a21;
    --tina-color-grey-0: #ffffff;
    --tina-color-grey-1: #f6f6f9;
    --tina-color-grey-2: #edecf3;
    --tina-color-grey-3: #e1ddec;
    --tina-color-grey-4: #b2adbe;
    --tina-color-grey-5: #918c9e;
    --tina-color-grey-6: #716c7f;
    --tina-color-grey-7: #565165;
    --tina-color-grey-8: #433e52;
    --tina-color-grey-9: #363145;
    --tina-color-grey-10: #282828;
    --tina-radius-small: 5px;
    --tina-radius-big: 24px;
    --tina-padding-small: 12px;
    --tina-padding-big: 20px;
    --tina-font-size-0: 12px;
    --tina-font-size-1: 13px;
    --tina-font-size-2: 15px;
    --tina-font-size-3: 16px;
    --tina-font-size-4: 18px;
    --tina-font-size-5: 20px;
    --tina-font-size-6: 22px;
    --tina-font-size-7: 26px;
    --tina-font-size-8: 32px;
    --tina-font-family: 'Inter', sans-serif;
    --tina-font-weight-regular: 400;
    --tina-font-weight-bold: 600;
    --tina-shadow-big: 0px 2px 3px rgba(0, 0, 0, 0.05),
      0 4px 12px rgba(0, 0, 0, 0.1);
    --tina-shadow-small: 0px 2px 3px rgba(0, 0, 0, 0.12);
    --tina-timing-short: 85ms;
    --tina-timing-medium: 150ms;
    --tina-timing-long: 250ms;
    --tina-z-index-0: 500;
    --tina-z-index-1: 1000;
    --tina-z-index-2: 1500;
    --tina-z-index-3: 2000;
    --tina-z-index-4: 2500;
    --tina-z-index-5: 3000;
    --tina-sidebar-width: 340px;
    --tina-sidebar-header-height: 60px;
    --tina-toolbar-height: 62px;
  }

  .Shopstory__ReactModal__Overlay {
    width: 100vw;
    height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .Shopstory__ReactModal__Overlay::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0.2;
    z-index: -1;
  }

  .Shopstory__ReactModal__Overlay.background-shade::before {
    background-color: black;
  }

  .Shopstory__ReactModal__Content::focus {
    border: none;
    outline: none;
  }

  .Shopstory__ReactModal__Content__Left {
    height: 100vh;
    width: 70vw;
    transition: all 350ms cubic-bezier(0.16, 1, 0.3, 1);
    transform: translateX(-100%);
  }

  .Shopstory__ReactModal__Content__Left::focus {
    border: none;
    outline: none;
  }

  .Shopstory__ReactModal__Content__Left.Shopstory__ReactModal__Content__Left--after-open {
    transform: none;
  }

  .Shopstory__ReactModal__Content__Left.Shopstory__ReactModal__Content__Left--before-close {
    transform: translateX(-100%);
  }
`;

export interface StaticCanvasClasses {
  wrapper: () => { className: string };
  dropPlaceholder: () => { className: string };
  placeholderRoot: () => { className: string };
  placeholderContent: () => { className: string };
  wrapperClassName: string;
  dropPlaceholderClassName: string;
  placeholderRootClassName: string;
  placeholderContentClassName: string;
}

const stitchesClassCache = new WeakMap<object, StaticCanvasClasses>();

export function getStaticCanvasClasses(stitches: any): StaticCanvasClasses {
  const cached = stitchesClassCache.get(stitches);
  if (cached) return cached;

  const wrapper = stitches.css({
    position: "relative",
    display: "grid",
    "&[data-children-selection-disabled=true] *": {
      pointerEvents: "none !important",
      userSelect: "none !important",
    },
    "&[data-draggable-active=false]::after": {
      content: "''",
      boxSizing: "border-box",
      display: "block",
      position: "absolute",
      left: 0,
      top: 0,
      width: "100%",
      height: "100%",
      border: "1px solid var(--tina-color-primary)",
      opacity: 0,
      pointerEvents: "none",
      userSelect: "none",
      transition: "opacity 100ms ease",
      boxShadow: "var(--tina-shadow-big)",
      zIndex: "var(--tina-z-index-2)",
    },
    "&[data-active=true]::after": {
      opacity: 1,
    },
    "&:hover::after": {
      opacity: 0.5,
    },
    "&[data-active=true]:hover::after": {
      opacity: 1,
    },
    "&[data-draggable-over=true]::before": {
      position: "absolute",
      display: "block",
      content: "''",
      backgroundColor: "#2296fe",
      zIndex: 9999999,
      left: 0,
      right: 0,
      width: "100%",
      height: "4px",
    },
    "&[data-direction=vertical][data-insert-pos=before][data-draggable-over=true]::before":
      {
        top: "0px",
      },
    "&[data-direction=vertical][data-insert-pos=after][data-draggable-over=true]::before":
      {
        bottom: "0px",
      },
    "&[data-direction=horizontal][data-draggable-over=true]::before": {
      top: 0,
      bottom: 0,
      height: "100%",
      width: "4px",
    },
    "&[data-direction=horizontal][data-insert-pos=before][data-draggable-over=true]::before":
      {
        left: "0px",
        right: "auto",
      },
    "&[data-direction=horizontal][data-insert-pos=after][data-draggable-over=true]::before":
      {
        right: "0px",
        left: "auto",
      },
    "&[data-draggable-active=true]": {
      opacity: 0.5,
    },
    "&[data-draggable-dragging=true]": {
      cursor: "grabbing",
    },
  });

  const dropPlaceholder = stitches.css({
    position: "absolute",
    height: "100%",
    background: "transparent",
    width: "100%",
    "&[data-direction=vertical][data-position=before]": {
      top: "-100%",
      left: 0,
    },
    "&[data-direction=vertical][data-position=after]": {
      bottom: "-100%",
      left: 0,
    },
    "&[data-direction=horizontal][data-position=before]": {
      left: "-100%",
      top: 0,
    },
    "&[data-direction=horizontal][data-position=after]": {
      right: "-100%",
      top: 0,
    },
    "&::before": {
      display: "block",
      content: "''",
      backgroundColor: "#2296fe",
      zIndex: 9999999,
      position: "absolute",
      opacity: 0,
    },
    "&[data-draggable-over=true]::before": {
      opacity: 1,
      left: 0,
      right: 0,
      width: "100%",
      height: "4px",
    },
    "&[data-direction=vertical][data-insert-pos=before][data-draggable-over=true]::before":
      {
        top: "0px",
      },
    "&[data-direction=vertical][data-insert-pos=after][data-draggable-over=true]::before":
      {
        bottom: "0px",
      },
    "&[data-direction=horizontal][data-draggable-over=true]::before": {
      top: 0,
      bottom: 0,
      height: "100%",
      width: "4px",
    },
    "&[data-direction=horizontal][data-insert-pos=before][data-draggable-over=true]::before":
      {
        left: "0px",
        right: "auto",
      },
    "&[data-direction=horizontal][data-insert-pos=after][data-draggable-over=true]::before":
      {
        right: "0px",
        left: "auto",
      },
  });

  const placeholderRoot = stitches.css({
    border: "1px dashed #2296fe",
    position: "relative",
    height: "auto",
    transition: "all 0.1s",
  });

  const placeholderContent = stitches.css({
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    display: "flex",
    color: "#2296fe",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 500,
    fontFamily: "Inter, system-ui, sans-serif",
    "&:hover": {
      backgroundColor: "rgba(34, 150, 254, 0.1)",
    },
    "&[data-draggable-over=true]": {
      backgroundColor: "rgba(34, 150, 254, 0.1)",
    },
    "&[data-draggable-dragging=true]": {
      cursor: "grabbing",
    },
  });

  const bundle: StaticCanvasClasses = {
    wrapper,
    dropPlaceholder,
    placeholderRoot,
    placeholderContent,
    wrapperClassName: wrapper().className,
    dropPlaceholderClassName: dropPlaceholder().className,
    placeholderRootClassName: placeholderRoot().className,
    placeholderContentClassName: placeholderContent().className,
  };
  stitchesClassCache.set(stitches, bundle);
  return bundle;
}
