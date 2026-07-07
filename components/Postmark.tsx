import type { CountryConfig } from "@/lib/countries";

export default function Postmark({
  country,
  size = 104,
}: {
  country: CountryConfig;
  size?: number;
}) {
  const cx = 60;
  const cy = 60;
  const rOuter = 54;
  const rInner = 45;
  const arcPath = `M ${cx - rOuter} ${cy} A ${rOuter} ${rOuter} 0 1 1 ${cx + rOuter} ${cy}`;

  return (
    <div
      key={country.code}
      className="postmark shrink-0"
      style={{ transform: "rotate(-6deg)" }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <defs>
          <path id="postmark-arc" d={arcPath} fill="none" />
        </defs>
        <circle
          cx={cx}
          cy={cy}
          r={rOuter}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth={1.5}
        />
        <circle
          cx={cx}
          cy={cy}
          r={rInner}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth={1}
          strokeDasharray="2 3"
        />
        <text
          fill="var(--color-ink)"
          fontFamily="var(--font-mono)"
          fontSize="8.5"
          letterSpacing="2.5"
        >
          <textPath href="#postmark-arc" startOffset="50%" textAnchor="middle">
            PAR AVION · JOBLETTER
          </textPath>
        </text>
        <text
          x={cx}
          y={cy + 6}
          textAnchor="middle"
          fill="var(--color-airmail-blue)"
          fontFamily="var(--font-mono)"
          fontWeight="700"
          fontSize="26"
        >
          {country.code}
        </text>
        <text
          x={cx}
          y={cy + 22}
          textAnchor="middle"
          fill="var(--color-ink-soft)"
          fontFamily="var(--font-mono)"
          fontSize="7"
          letterSpacing="1.5"
        >
          {country.label.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}
