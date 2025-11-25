(() => {
  const STYLE_ID = "pt-word-highlighter-styles";
  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .pt-word-highlighter {
      padding: 0 2px;
      border-radius: 2px;
      color: inherit;
      box-decoration-break: clone;
      font-weight: 600;
      transition: background 0.15s ease-out;
    }
  `;

  const target = document.head || document.documentElement;
  if (target) {
    target.appendChild(style);
  }
})();
