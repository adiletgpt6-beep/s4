export default function Wreath() {
  return (
    <svg className="branch" viewBox="-150 -150 300 300" aria-hidden>
      <defs>
        <radialGradient id="lemon" cx=".32" cy=".3">
          <stop stopColor="#fff6af" />
          <stop offset=".6" stopColor="#ffd046" />
          <stop offset="1" stopColor="#d58b1c" />
        </radialGradient>
        <linearGradient id="olive">
          <stop stopColor="#64652a" />
          <stop offset="1" stopColor="#b6b65d" />
        </linearGradient>
        <g id="sprig" strokeWidth=".5" stroke="#87843c">
          <path
            fill="url(#olive)"
            d="M0 -119Q10 -142 30 -136Q20 -117 0 -119M12 -120Q23 -103 40 -111Q27 -125 12 -120"
          />
          <path fill="none" d="M0 -119L27 -135M12 -120L37 -111" />
        </g>
        <g id="blossom">
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse
              key={r}
              transform={"rotate(" + r + ")"}
              rx="4"
              ry="7"
              cy="-6"
              stroke="#d8ae73"
              strokeWidth=".5"
              fill="#fffdf4"
            />
          ))}
          <circle r="3" fill="#e8a128" />
        </g>
      </defs>
      <circle
        r="118"
        fill="#fffae9"
        fillOpacity=".75"
        stroke="#ac8b41"
        strokeWidth="2"
      />
      <circle r="106" fill="none" stroke="#c5a664" strokeWidth=".5" />
      {Array.from({ length: 24 }, (_, i) => (
        <g key={i} transform={"rotate(" + i * 15 + ")"}>
          <use href="#sprig" />
          {i % 4 === 1 && (
            <ellipse
              transform="translate(3 -121) rotate(50)"
              rx="11"
              ry="16"
              fill="url(#lemon)"
            />
          )}
          {i % 3 === 0 && <use href="#blossom" y="-123" />}
        </g>
      ))}
    </svg>
  );
}
