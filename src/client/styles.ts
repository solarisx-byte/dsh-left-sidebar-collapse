const collapsedSidebar = '[data-sidebar-collapsed]:not([data-sidebar-drawer]) [data-slot="sidebar"]'
const sidebarSettings = '[data-slot="sidebar.settings"]'
export const RAIL = `${collapsedSidebar} > div:not(:has([data-sidebar-scrollport]))`
export const sidebarMoreTrigger = `${sidebarSettings} button[aria-haspopup="menu"]`

export function moreMenuStyles(anchor: string) {
  return `
    body:has(${collapsedSidebar} ${sidebarSettings} [style*="anchor-name: ${anchor};"] button[aria-expanded="true"])
      > [data-anchor-side][style*="position-anchor: ${anchor};"] {
      left: max(12px, calc(anchor(right) + 4px));
      right: 12px;
      top: var(--dsh-menu-window-top, 12px);
      bottom: max(6px, anchor(bottom));
      justify-self: start;
      align-self: end;
      position-try-fallbacks: --dslsc-more-window, --dsh-menu-wide-window;
    }
    @position-try --dslsc-more-window {
      left: 12px;
    }
  `
}

export const styles = `
  html[data-windows-titlebar]:has(.dslsc-caption-history) [data-windows-menu] {
    --dsh-windows-menu-start: 100px;
  }
  .dslsc-caption-history {
    position: fixed;
    inset: calc((var(--dsh-windows-titlebar-height) - 28px) / 2) auto auto 44px;
    z-index: 30;
    display: flex;
    gap: 4px;
    pointer-events: auto;
    -webkit-app-region: no-drag;
  }
  .dslsc-caption-history button {
    display: grid;
    place-items: center;
    inline-size: 24px;
    block-size: 28px;
    padding: 0;
    border: 0;
    border-radius: var(--dsw-radius-sm, 6px);
    background: transparent;
    color: var(--dsw-alias-label-secondary);
    cursor: pointer;
    -webkit-app-region: no-drag;
  }
  .dslsc-caption-history button:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, #80808020);
    color: var(--dsw-alias-label-primary);
  }
  .dslsc-caption-history button:focus-visible {
    outline: 2px solid var(--dsw-alias-state-business-primary, #487df5);
    outline-offset: -2px;
  }
  .dslsc-caption-history button:disabled {
    color: var(--dsw-alias-label-caption, GrayText);
    opacity: .42;
    cursor: default;
  }

  .dslsc-icon-button {
    display: inline-grid;
    place-items: center;
    flex: none;
    box-sizing: border-box;
    inline-size: 36px;
    block-size: 36px;
    padding: 0;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-decoration: none;
    cursor: pointer;
    -webkit-app-region: no-drag;
  }
  .dslsc-icon-button:hover { background: var(--dsw-alias-interactive-bg-hover, #80808020); }
  .dslsc-icon-button:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #487df5); outline-offset: -2px; }
  .dslsc-icon-button:disabled { opacity: .6; cursor: wait; }
  .dslsc-workspace-switcher { display: none; }
  .dslsc-sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  @scope (${RAIL}) {
    :scope {
      overflow: auto;
      scrollbar-width: none;
    }
    [data-sidebar-workspace-header]::before {
      content: "";
      display: block;
      inline-size: 24px;
      block-size: 1px;
      margin: 2px 6px 8px;
      background: var(--dsw-alias-border-l3, #80808055);
      flex: none;
    }
    [data-sidebar-workspace-header] {
      flex-direction: column;
      align-items: center;
      inline-size: 36px;
    }
    [data-slot="sidebar.settings"] button:not([role="menuitem"]) svg:first-child,
    [data-slot="sidebar.footer.action"] button > svg,
    [data-slot="sidebar.session.action"] button svg:first-child,
    [data-slot="sidebar.workspaces"] button > svg,
    nav button > span:first-child > svg,
    nav button > span:first-child > [data-slot] svg {
      inline-size: 18px;
      block-size: 18px;
      flex-shrink: 0;
    }
    :scope > div:has([data-slot="sidebar.workspaces"]),
    div:has(> nav + div > [data-slot="sidebar.workspaces"]),
    div:has(> div > [data-slot="sidebar.workspaces"]),
    nav:has(+ div > [data-slot="sidebar.workspaces"]) {
      display: contents !important;
    }
    div:has(> [data-slot="sidebar.workspaces"]) {
      display: flex !important;
      flex: none;
    }
    nav:has(+ div > [data-slot="sidebar.workspaces"]) > *,
    div:has(> [data-slot="sidebar.workspaces"]) {
      margin-block-end: 8px;
    }
    nav:has(+ div > [data-slot="sidebar.workspaces"]) button {
      min-inline-size: 36px;
    }
    :scope > div:has(> div > [data-slot="sidebar.footer.action"]) {
      display: flex !important;
      margin-block-start: auto;
      align-items: flex-start;
    }
    :scope > div:has(> div > [data-slot="sidebar.footer.action"] .dslsc-update) {
      gap: 4px;
    }
  }

  /* The Windows caption composition normally collapses its left track to
     zero. Reserve 56px of frame space while retaining the native tracks. */
  html[data-windows-titlebar] [data-sidebar-collapsed]:not([data-sidebar-drawer]):has(> [data-shell-overlay]) {
    padding-inline-start: 56px;
    --dsh-windows-sidebar-width: 56px !important;
  }
  @media (prefers-reduced-motion: no-preference) {
    html[data-windows-titlebar] [data-animating]:not([data-dragging]):has(> [data-shell-overlay]) {
      transition-property: grid-template-columns, padding-inline-start;
    }
  }
  html[data-windows-titlebar] [data-sidebar-collapsed]:not([data-sidebar-drawer]) > div:has(> [data-slot="sidebar"]) {
    inline-size: 56px;
    margin-inline-start: -56px;
  }
  @scope (html[data-windows-titlebar] ${RAIL}) {
    :scope {
      position: relative;
      inline-size: 56px;
      padding: 48px 10px 6px !important;
    }
    .dslsc-workspace-switcher {
      display: inline-grid;
      position: absolute;
      inset-block-start: 6px;
      inset-inline-start: 10px;
    }
    [data-slot="sidebar.session.action"] button {
      position: static !important;
      inline-size: 36px !important;
      block-size: 36px !important;
      border-radius: 10px;
    }
  }

  .dslsc-workspace-trigger {
    anchor-name: --dslsc-workspace-trigger;
    cursor: default;
  }
  .dslsc-project-card {
    position: fixed;
    position-anchor: --dslsc-workspace-trigger;
    inset: max(8px, anchor(top)) auto auto calc(anchor(right) + 8px);
    margin: 0;
    box-sizing: border-box;
    inline-size: min(300px, calc(100vw - 62px));
    max-block-size: min(460px, calc(100dvh - 64px));
    min-block-size: 0;
    padding: 8px;
    overflow: visible;
    border: 1px solid var(--dsw-alias-border-l3, #80808055);
    border-radius: 14px;
    background: var(--dsw-alias-bg-base, Canvas);
    color: var(--dsw-alias-label-primary, CanvasText);
    box-shadow: 0 10px 32px #0003;
    font: inherit;
    -webkit-app-region: no-drag;
  }
  .dslsc-project-card:popover-open {
    display: flex;
    flex-direction: column;
  }
  /* Keep the short crossing from the whale to the floating list interactive. */
  .dslsc-project-card::before {
    content: "";
    position: absolute;
    inset: 0 100% 0 auto;
    inline-size: 9px;
  }
  .dslsc-project-heading,
  .dslsc-project-status {
    flex: none;
    margin: 0;
    padding: 6px 8px;
    color: var(--dsw-alias-label-secondary, GrayText);
    font-size: 13px;
  }
  .dslsc-project-list {
    min-block-size: 0;
    overflow: hidden auto;
    overscroll-behavior: contain;
    /* Match the expanded sidebar without inheriting its idle transparency. */
    --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
    --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  }
  .dslsc-project-groups,
  .dslsc-project-conversations {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .dslsc-project-group + .dslsc-project-group { margin-block-start: 6px; }
  .dslsc-project,
  .dslsc-project-session {
    display: block;
    inline-size: 100%;
    min-block-size: 32px;
    padding: 5px 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    text-align: start;
    cursor: pointer;
  }
  .dslsc-project {
    display: grid;
    grid-template-columns: 18px minmax(0, 1fr);
    align-items: center;
    gap: 8px;
  }
  .dslsc-project-session {
    padding-inline-start: 34px;
    color: var(--dsw-alias-label-secondary, GrayText);
  }
  .dslsc-project:hover,
  .dslsc-project-session:hover,
  .dslsc-project[aria-current="true"],
  .dslsc-project-session[aria-current="true"] {
    background: var(--dsw-alias-interactive-bg-hover, #80808020);
    color: var(--dsw-alias-label-primary, CanvasText);
  }
  .dslsc-project:focus-visible,
  .dslsc-project-session:focus-visible {
    outline: 2px solid var(--dsw-alias-state-business-primary, #487df5);
    outline-offset: -2px;
  }
  .dslsc-project:disabled,
  .dslsc-project-session:disabled { cursor: wait; opacity: .65; }
  .dslsc-project-title,
  .dslsc-project-session {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dslsc-dialog {
    --dslsc-dialog-max-height: min(640px, calc(100dvh - 32px));
    position: fixed;
    width: min(620px, calc(100vw - 32px));
    max-width: none;
    max-height: var(--dslsc-dialog-max-height);
    box-sizing: border-box;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--dsw-alias-border-l3, #80808055);
    border-radius: 18px;
    background: var(--dsw-alias-bg-base, Canvas);
    color: var(--dsw-alias-label-primary, CanvasText);
    box-shadow: 0 16px 64px #0003;
    font: inherit;
  }
  .dslsc-dialog::backdrop { background: #161b3050; backdrop-filter: blur(3px); }
  .dslsc-dialog-body {
    display: flex;
    flex-direction: column;
    max-height: calc(var(--dslsc-dialog-max-height) - 2px);
  }
  .dslsc-searchbar {
    flex: none;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding: 12px 14px 12px 18px;
    border-block-end: 1px solid var(--dsw-alias-border-l3, #80808055);
  }
  .dslsc-searchbar input {
    padding: 7px 0;
    border: none;
    outline: none;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 16px;
  }
  .dslsc-searchbar input::-webkit-search-cancel-button { display: none; }
  .dslsc-searchbar:focus-within { border-block-end-color: var(--dsw-alias-state-business-primary, #487df5); }
  .dslsc-close { font-size: 23px; line-height: 1; }
  .dslsc-results {
    min-block-size: 0;
    max-block-size: 480px;
    padding: 10px 10px 12px;
    box-sizing: border-box;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-gutter: stable;
    overscroll-behavior: contain;
  }
  .dslsc-result-heading,
  .dslsc-status {
    padding: 6px 10px;
    color: var(--dsw-alias-label-secondary, GrayText);
    font-size: 13px;
  }
  .dslsc-result {
    display: grid;
    grid-template-columns: 18px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    padding: 6px 10px;
    border-radius: 8px;
    box-sizing: border-box;
    font-size: 14px;
    cursor: pointer;
  }
  .dslsc-result[aria-selected="true"],
  .dslsc-result:hover {
    background-color: var(--dsw-alias-interactive-bg-hover, #80808020);
  }
  .dslsc-result-text { display: grid; gap: 2px; }
  .dslsc-title,
  .dslsc-snippet {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dslsc-snippet,
  .dslsc-time {
    color: var(--dsw-alias-label-secondary, GrayText);
    font-size: 12px;
  }
`
