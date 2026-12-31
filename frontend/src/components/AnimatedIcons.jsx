'use client';

/**
 * Animated Font Awesome `fa-bots` icon (Font Awesome Free 6.7.2 - CC BY 4.0)
 * adapted to TradeForge's Parrot Green & dark theme with pulsing antenna
 * signal and blinking digital visor eyes.
 */
export function AnimatedBotsIcon({ className = 'h-4 w-5' }) {
  return (
    <svg
      viewBox="0 0 640 512"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 overflow-visible tf-anim-bot ${className}`}
    >
      {/* Official Font Awesome fa-brands fa-bots path */}
      <path
        fill="currentColor"
        d="M86.344,197.834a51.767,51.767,0,0,0-41.57,20.058V156.018a8.19,8.19,0,0,0-8.19-8.19H8.19A8.19,8.19,0,0,0,0,156.018V333.551a8.189,8.189,0,0,0,8.19,8.189H36.584a8.189,8.189,0,0,0,8.19-8.189v-8.088c11.628,13.373,25.874,19.769,41.573,19.769,34.6,0,61.922-26.164,61.922-73.843C148.266,225.452,121.229,197.834,86.344,197.834ZM71.516,305.691c-9.593,0-21.221-4.942-26.745-12.5V250.164c5.528-7.558,17.152-12.791,26.745-12.791,17.734,0,31.107,13.082,31.107,34.013C102.623,292.609,89.25,305.691,71.516,305.691Zm156.372-59.032a17.4,17.4,0,1,0,17.4,17.4A17.4,17.4,0,0,0,227.888,246.659ZM273.956,156.7V112.039a13.308,13.308,0,1,0-10.237,0V156.7a107.49,107.49,0,1,0,10.237,0Zm85.993,107.367c0,30.531-40.792,55.281-91.112,55.281s-91.111-24.75-91.111-55.281,40.792-55.281,91.111-55.281S359.949,233.532,359.949,264.062Zm-50.163,17.4a17.4,17.4,0,1,0-17.4-17.4h0A17.4,17.4,0,0,0,309.786,281.466ZM580.7,250.455c-14.828-2.617-22.387-3.78-22.387-9.885,0-5.523,7.268-9.884,17.735-9.884a65.56,65.56,0,0,1,34.484,10.1,8.171,8.171,0,0,0,11.288-2.468c.07-.11.138-.221.2-.333l8.611-14.886a8.2,8.2,0,0,0-2.867-11.123,99.863,99.863,0,0,0-52.014-14.138c-38.956,0-60.179,21.514-60.179,46.225,0,36.342,33.725,41.864,57.563,45.642,13.373,2.326,24.13,4.361,24.13,11.048,0,6.4-5.523,10.757-18.9,10.757-13.552,0-30.994-6.222-42.623-13.579a8.206,8.206,0,0,0-11.335,2.491c-.035.054-.069.108-.1.164l-10.2,16.891a8.222,8.222,0,0,0,2.491,11.066c15.224,10.3,37.663,16.692,59.441,16.692,40.409,0,63.957-19.769,63.957-46.515C640,260.63,604.537,254.816,580.7,250.455Zm-95.928,60.787a8.211,8.211,0,0,0-9.521-5.938,23.168,23.168,0,0,1-4.155.387c-7.849,0-12.5-6.106-12.5-14.245V240.28h20.349a8.143,8.143,0,0,0,8.141-8.143V209.466a8.143,8.143,0,0,0-8.141-8.143H458.594V171.091a8.143,8.143,0,0,0-8.143-8.143H422.257a8.143,8.143,0,0,0-8.143,8.143h0v30.232H399a8.143,8.143,0,0,0-8.143,8.143h0v22.671A8.143,8.143,0,0,0,399,240.28h15.115v63.667c0,27.037,15.408,41.282,43.9,41.282,12.183,0,21.383-2.2,27.6-5.446a8.161,8.161,0,0,0,4.145-9.278Z"
      />

      {/* Animated Parrot Green Antenna Beacon */}
      <circle
        cx="268.84"
        cy="99.8"
        r="24"
        stroke="currentColor"
        strokeWidth="12"
        className="tf-anim-bot-signal"
      />
      <circle cx="268.84" cy="99.8" r="11" fill="#bbf7d0" />

      {/* Animated Glowing Digital Visor Eyes */}
      <circle
        cx="227.89"
        cy="264.06"
        r="10"
        fill="#d9ffd0"
        className="tf-anim-bot-eye"
      />
      <circle
        cx="309.79"
        cy="264.07"
        r="10"
        fill="#d9ffd0"
        className="tf-anim-bot-eye"
      />
    </svg>
  );
}

/**
 * Animated 5-bar ascending volume + dotted trendline growth chart icon
 * colored dynamically via CSS `currentColor` for TradeForge dark/emerald theme.
 */
export function AnimatedChartIcon({ className = 'h-4 w-4' }) {
  const bars = [
    { x: 2, y: 14.5, height: 7.5, delay: '0s' },
    { x: 6.8, y: 12.2, height: 9.8, delay: '0.18s' },
    { x: 11.6, y: 8.8, height: 13.2, delay: '0.36s' },
    { x: 16.4, y: 11.4, height: 10.6, delay: '0.54s' },
    { x: 21.2, y: 6.2, height: 15.8, delay: '0.72s' },
  ];

  const nodes = [
    { cx: 3.6, cy: 10.2, peak: false },
    { cx: 8.4, cy: 8.0, peak: false },
    { cx: 13.2, cy: 4.5, peak: false },
    { cx: 18.0, cy: 6.6, peak: false },
    { cx: 22.8, cy: 2.0, peak: true },
  ];

  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      {/* 5 Animated Ascending Bars */}
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={bar.y}
          width="3.2"
          height={bar.height}
          rx="0.9"
          fill="currentColor"
          className="tf-anim-bar"
          style={{ animationDelay: bar.delay }}
        />
      ))}

      {/* Rising Trendline Path */}
      <path
        d="M3.6 10.2 L8.4 8.0 L13.2 4.5 L18.0 6.6 L22.8 2.0"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="34"
        className="tf-anim-chart-line"
      />

      {/* Trendline Circular Nodes */}
      {nodes.map((node) => (
        <circle
          key={`${node.cx}-${node.cy}`}
          cx={node.cx}
          cy={node.cy}
          r={node.peak ? 1.85 : 1.5}
          fill="currentColor"
          className={node.peak ? 'tf-anim-chart-dot' : ''}
        />
      ))}
    </svg>
  );
}

/**
 * Animated stacked cardholder / virtual wallet icon with subtle layered card
 * motion and U-shaped pocket notch matching TradeForge's Parrot Green palette.
 */
export function AnimatedWalletIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      {/* Topmost stacked card rim */}
      <path
        d="M3.5 7.5V6C3.5 4.62 4.62 3.5 6 3.5H18C19.38 3.5 20.5 4.62 20.5 6V7.5"
        className="tf-anim-wallet-card"
        style={{ animationDelay: '0s' }}
      />
      {/* Middle stacked card rim */}
      <path
        d="M3.5 10V8.5C3.5 7.12 4.62 6 6 6H18C19.38 6 20.5 7.12 20.5 8.5V10"
        className="tf-anim-wallet-card"
        style={{ animationDelay: '0.28s' }}
      />
      {/* Front card top rim */}
      <path d="M3.5 12.2V11C3.5 9.62 4.62 8.5 6 8.5H18C19.38 8.5 20.5 9.62 20.5 11V12.2" />
      {/* Wallet pocket body + U-cutout lip */}
      <path d="M3.5 12.2V18C3.5 19.38 4.62 20.5 6 20.5H18C19.38 20.5 20.5 19.38 20.5 18V12.2" />
      <path d="M3.5 12.2H8.1C8.55 12.2 8.95 12.48 9.15 12.88C9.68 13.92 10.76 14.6 12 14.6C13.24 14.6 14.32 13.92 14.85 12.88C15.05 12.48 15.45 12.2 15.9 12.2H20.5" />
    </svg>
  );
}
