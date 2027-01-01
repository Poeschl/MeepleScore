<!-- Same drawing as public/favicon.svg. Inline, so the dark blue part can follow the text color in the dark theme. -->
<template>
  <svg
    class="app-logo"
    viewBox="145 148 964 964"
    aria-hidden="true"
  >
    <g class="app-logo-shape">
      <path
        stroke-width="22"
        stroke-linejoin="round"
        d="M646.5 169.4A471 460.5 0 0 1 1084.9 522.7L1027.6 532.5A413 402.5 0 0 0 646.5 227.5ZM1092.2 559.0A471 460.5 0 0 1 1070.7 783.2L1016.8 761.7A413 402.5 0 0 0 1035.1 569.3ZM1056.1 818.7A471 460.5 0 0 1 646.5 1089.6L646.5 1020.1A413 391 0 0 0 1000.0 796.8ZM607.0 169.4A471 460.5 0 0 0 168.6 522.7L225.9 532.5A413 402.5 0 0 1 607.0 227.5ZM161.3 559.0A471 460.5 0 0 0 182.8 783.2L236.7 761.7A413 402.5 0 0 1 218.4 569.3ZM197.4 818.7A471 460.5 0 0 0 607.0 1089.6L607.0 1020.1A413 391 0 0 1 253.5 796.8Z"
      />
      <path
        stroke="none"
        d="M498 515C420 537 333 575 333 627C333 660 362 684 398 685L449 686L371 832C358 864 376 900 412 900L552 900C570 900 580 888 587 873L607 827C617 801 637 801 647 827L668 873C676 890 686 900 705 900L843 900C880 900 897 864 883 835L806 686L857 685C894 684 921 659 921 628C921 576 838 537 755 513C758 500 760 486 760 470C760 397 700 337 627 337C553 337 494 397 494 470C494 486 495 501 498 515Z"
      />
    </g>
    <circle
      class="app-logo-gap"
      cx="958.5"
      cy="330.5"
      r="96"
    />
    <circle
      cx="958.5"
      cy="330.5"
      r="81"
      fill="#448e8f"
    />
  </svg>
</template>

<style scoped>
.app-logo {
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
}

.app-logo-shape {
  fill: #981515;
  stroke: #981515;
}

.app-logo-gap {
  fill: var(--bulma-scheme-main);
}

[data-theme='dark'] .app-logo-shape {
  fill: var(--bulma-text-strong);
  stroke: var(--bulma-text-strong);
}
</style>
