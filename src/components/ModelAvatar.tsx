interface Props {
  /** 平均スコア(0〜100) */
  score: number;
  training: boolean;
}

/** モデルの見た目。能力が上がるとロボットが育つ */
export function ModelAvatar({ score, training }: Props) {
  const stage =
    score >= 90 ? 5 : score >= 70 ? 4 : score >= 50 ? 3 : score >= 25 ? 2 : score >= 5 ? 1 : 0;
  const colors = ['#9aa3b5', '#6c8cff', '#33b38a', '#f0a030', '#e0559a', '#ffd23f'];
  const body = colors[stage];
  const size = 40 + stage * 6;
  const x = 60 - size / 2;
  const y = 70 - size / 2;
  const labels = ['ひよっこ', '見習い', '一人前', '秀才', '天才', 'AGI'];
  return (
    <figure className="avatar" aria-label={`モデルの姿: ${labels[stage]}`}>
      <svg viewBox="0 0 120 120" width="96" height="96" role="img" aria-hidden="true">
        {/* アンテナ(段階ごとに増える) */}
        {Array.from({ length: Math.max(1, Math.min(3, stage)) }).map((_, i, arr) => {
          const ax = 60 + (i - (arr.length - 1) / 2) * 16;
          return (
            <g key={i}>
              <line x1={ax} y1={y} x2={ax} y2={y - 14} stroke={body} strokeWidth="3" />
              <circle
                cx={ax}
                cy={y - 16}
                r="4"
                fill={training ? '#ff5d5d' : body}
                className={training ? 'blink' : undefined}
              />
            </g>
          );
        })}
        <rect x={x} y={y} width={size} height={size} rx="10" fill={body} />
        {/* 目 */}
        <rect
          x={60 - size / 4 - 5}
          y={y + size / 3}
          width="10"
          height={stage >= 3 ? 10 : 6}
          rx="3"
          fill="#fff"
        />
        <rect
          x={60 + size / 4 - 5}
          y={y + size / 3}
          width="10"
          height={stage >= 3 ? 10 : 6}
          rx="3"
          fill="#fff"
        />
        {/* 口 */}
        {stage >= 2 ? (
          <path
            d={`M ${60 - size / 5} ${y + size * 0.7} Q 60 ${y + size * 0.85} ${60 + size / 5} ${y + size * 0.7}`}
            stroke="#fff"
            strokeWidth="3"
            fill="none"
          />
        ) : (
          <line
            x1={60 - size / 6}
            y1={y + size * 0.72}
            x2={60 + size / 6}
            y2={y + size * 0.72}
            stroke="#fff"
            strokeWidth="3"
          />
        )}
        {/* 王冠(AGI) */}
        {stage === 5 && (
          <path d="M40 18 L48 6 L60 16 L72 6 L80 18 Z" fill="#ffd23f" stroke="#c99a00" />
        )}
      </svg>
      <figcaption>{labels[stage]}</figcaption>
    </figure>
  );
}
