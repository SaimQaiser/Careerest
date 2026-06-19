import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar, Tooltip } from 'recharts';
import { tokens } from '../../theme/theme.js';
import { PERSONALITY_AXES } from '../../lib/constants.js';

/**
 * Personality radar over the 8 axes.
 * @param {{ scores: Record<string, number>, height?: number }} props
 */
export default function PersonalityRadar({ scores = {}, height = 320 }) {
  const data = PERSONALITY_AXES.map(({ key, label }) => ({ axis: label, value: scores[key] ?? 0 }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke={tokens.border} />
        <PolarAngleAxis dataKey="axis" tick={{ fill: '#52606D', fontSize: 12, fontWeight: 600 }} />
        <Radar
          dataKey="value"
          stroke={tokens.buttonPrimary}
          strokeWidth={2}
          fill={tokens.accent}
          fillOpacity={0.45}
          dot
        />
        <Tooltip
          formatter={(v) => [`${v}/100`, 'Score']}
          contentStyle={{ borderRadius: 12, border: `1px solid ${tokens.border}`, fontWeight: 600 }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
