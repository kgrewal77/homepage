// No-JavaScript fallback. The pre-rendered text in #root is already a usable
// page without JavaScript; this adds styles for it and hides the spinner.
export function noscriptHead(): string {
  return `<noscript><style>
      html[data-loading] #root { visibility: visible; }
      html[data-loading] body::after { display: none; }
      #root a { color: #7cc4a4; }
    </style></noscript>`;
}
