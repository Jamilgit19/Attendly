import Svg, { Circle, Path, Rect, G } from 'react-native-svg';
import { View } from 'react-native';
import { art as a } from '@/theme';

export function Logo({ n = 38 }: { n?: number }) {
  return (
    <Svg width={n} height={n} viewBox="0 0 40 40">
      <Rect width="40" height="40" rx="12" fill={a.blue} />
      <Path
        d="M31 19a11.6 11.6 0 1 1-7.3-9.8M15 19l5 5L31 12"
        fill="none"
        stroke={a.white}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Sun({ n = 32 }: { n?: number }) {
  return (
    <Svg width={n} height={n} viewBox="0 0 40 40">
      <Circle cx="20" cy="20" r="10" fill={a.sun} />
      {Array.from({ length: 8 }, (_, i) => (
        <Path
          key={i}
          transform={'rotate(' + i * 45 + ' 20 20)'}
          d="M20 2v4"
          stroke={a.sunEdge}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ))}
    </Svg>
  );
}
const repeat = (count: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: count }, (_, i) => draw(i));
function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G
      transform={`translate(${x} ${y}) scale(${s})`}
      stroke={a.mid}
      strokeWidth="1.15"
      strokeLinejoin="round"
    >
      <Path
        d="M-5 -8Q-24 -12 -15 -25Q-23 -37 -11 -42Q-14 -56 -4 -57Q2 -69 9 -56Q18 -55 14 -41Q23 -35 17 -26Q26 -13 5 -8Z"
        fill={a.shadow}
      />
      <Path
        d="M0 5L1 -49M0 -24l-10 -10M1 -34l7 -8M0 -17l12 -11M-10 -16l-4 -5m11 -23l-3 -4m7 11l-6 -2M7 -14l6 -5"
        fill="none"
      />
    </G>
  );
}
function Wing({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`} stroke={a.mid} strokeWidth="1" fill={a.blue}>
      <Path d="M0 0L12 -19H104L118 0V76H0ZM-2 4H120V0H-2ZM0 31H118M0 35H118M0 64H118" />
      {repeat(27, (i) => (
        <Path key={i} d={`M${13 + i * 3.5} -17l-8 16`} stroke={a.sky} strokeWidth=".65" />
      ))}
      {repeat(8, (i) => (
        <G key={i} transform={`translate(${i * 14 + 6} 0)`}>
          <Path d="M0 27V14A4 4 0 0 1 8 14V27ZM0 59V40H8V59Z" fill={a.ink} />
          <Path d="M0 16H8M4 10V27M4 41V59M0 47H8M-1 28H9M-1 60H9" stroke={a.sky} />
        </G>
      ))}
    </G>
  );
}
export function Campus({ width = 330, opacity = 1 }: { width?: number; opacity?: number }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', bottom: 0, right: 0, width, aspectRatio: 1.68, opacity }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 336 200" fill="none">
        <Circle cx="204" cy="143" r="94" fill={a.faint} opacity=".42" />
        <G stroke={a.mid} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
          <Path
            d="M57 94h76m-65 -4q4 -10 14 -6q6 -15 20 -7q8 -4 12 4q9 -1 10 8h15M238 62h75m-66 -5q4 -9 12 -6q9 -18 25 -5q9 -4 15 6q10 0 12 5h12M40 133h42M265 92h49m-13 -4h28"
            stroke={a.sky}
          />
          <Path d="M91 45q6 -1 10 5q2 -7 9 -8M119 57q4 -1 7 3q2 -5 7 -5M245 26q5 0 8 4q2 -6 8 -7M48 115q4 -1 6 3q1 -4 6 -5" />
          <Path
            d="M0 201Q16 199 29 192Q10 175 33 166Q34 153 46 158Q52 137 69 150L78 201M320 200V102Q332 90 342 100V200"
            fill={a.shadow}
            stroke={a.sky}
          />
          <Wing x={70} y={136} />
          <Wing x={219} y={123} />
          <G fill={a.blue} stroke={a.bright}>
            <Path d="M164 121V68H218V121M161 69H221V64H161ZM165 64L191 25L217 64ZM191 25V6M192 7Q202 3 211 10V19Q201 12 192 16" />
            <Path
              d="M171 63L191 26L211 63M180 63L191 26L202 63M191 26V63M171 70V110M211 70V110"
              stroke={a.mid}
            />
            <Circle cx="191" cy="87" r="14.5" fill={a.shadow} />
            <Circle cx="191" cy="87" r="11.5" />
            <Path d="M191 79V87L197 90M161 106H221V110H161Z" />
            <Path d="M125 142L191 108L257 142ZM122 143H260V148H122ZM137 140L191 114L245 140Z" />
            <Circle cx="191" cy="129" r="6" />
            <Path
              d="M191 124V134M186 129H196M132 149V191H250V149M180 190V164Q191 149 202 164V190Z"
              fill={a.ink}
            />
            {repeat(6, (i) => (
              <Path
                key={i}
                d={`M${131 + i * 22} 149h11v4h-2v31h2v5h-11v-5h2v-31h-2ZM${136 + i * 22} 155v27`}
              />
            ))}
            <Path d="M127 190H255V194H127ZM122 194H260V198H122ZM116 198H266V202H116Z" />
          </G>
          <Tree x={56} y={202} s={0.88} />
          <Tree x={84} y={198} s={1.28} />
          <Tree x={108} y={205} s={0.74} />
          <Tree x={274} y={201} s={0.9} />
          <Tree x={306} y={198} s={1.48} />
          <Tree x={333} y={201} s={1.14} />
          <Path
            d="M8 200Q15 188 26 192Q35 178 44 190Q50 185 57 195H114M275 200Q288 185 302 194Q315 179 327 189Q331 184 338 186V202"
            fill={a.shadow}
          />
        </G>
      </Svg>
    </View>
  );
}
