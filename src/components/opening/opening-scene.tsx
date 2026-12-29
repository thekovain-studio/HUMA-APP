import {
  Canvas,
  Fill,
  FilterMode,
  Group,
  ImageShader,
  LinearGradient,
  MipmapMode,
  Shader,
  Text,
  useFont,
  useImage,
  vec,
  type SkFont,
} from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { energyShader } from './energy-shader';
import type { SceneProps } from './scene-props';
import {
  BRAND,
  BRAND_START,
  brandOpacity,
  doorGlow,
  doorRise,
  lineOpacity,
  LINES,
  pourProgress,
  rushDistance,
  surge,
  wordsDuringLaunch,
} from './timeline';

const INK = '#2B2A35';
const SHEEN = [INK, INK, '#E58FC4', '#7FB2F5', '#F0C27A', INK, INK];
const SHEEN_STOPS = [0, 0.32, 0.43, 0.5, 0.57, 0.68, 1];
/** Where the text block is centred, as a fraction of screen height: the empty space above the door. */
const TEXT_CENTER = 0.2;
const BRAND_TRACKING = 14;

export function OpeningScene({ time, touch, pull, launch, onReady }: SceneProps) {
  const { width, height } = useWindowDimensions();
  const image = useImage(require('@/assets/images/opening-portal.png'));
  const fontSize = Math.min(44, width * 0.107);
  const lineFont = useFont(
    require('@expo-google-fonts/outfit/200ExtraLight/Outfit_200ExtraLight.ttf'),
    fontSize
  );
  const brandFont = useFont(
    require('@expo-google-fonts/outfit/100Thin/Outfit_100Thin.ttf'),
    fontSize * 1.8
  );

  const ready = !!image && !!lineFont && !!brandFont;
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);

  const artWidth = image?.width() ?? 1;
  const artHeight = image?.height() ?? 1;
  const scale = Math.max(width / artWidth, height / artHeight);
  const uniforms = useDerivedValue(() => ({
    artSize: vec(artWidth, artHeight),
    origin: vec((width - artWidth * scale) / 2, (height - artHeight * scale) / 2),
    scale,
    // The flow inside the artwork picks up speed along with the door.
    time: time.get() + 1.2 * launch.get() * launch.get(),
    pour: pourProgress(time.get()),
    glow: doorGlow(time.get()),
    surge: surge(time.get()),
    touch: vec(touch.get().x, touch.get().y),
    pull: pull.get(),
    launch: launch.get(),
    rise: doorRise(launch.get()),
    rush: rushDistance(launch.get()),
  }));
  const wordsOpacity = useDerivedValue(() => wordsDuringLaunch(launch.get()));

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {ready && (
        <>
          <Fill>
            <Shader source={energyShader} uniforms={uniforms}>
              <ImageShader
                image={image}
                fit="none"
                tx="clamp"
                ty="clamp"
                sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.None }}
              />
            </Shader>
          </Fill>
          <Group opacity={wordsOpacity}>
            {LINES.map((line) => (
              <Line
                key={line.text[0]}
                line={line}
                font={lineFont}
                time={time}
                width={width}
                height={height}
              />
            ))}
            <Brand font={brandFont} time={time} width={width} height={height} />
          </Group>
        </>
      )}
    </Canvas>
  );
}

type TextProps = { font: SkFont; time: SharedValue<number>; width: number; height: number };

function Line({ line, font, time, width, height }: TextProps & { line: (typeof LINES)[number] }) {
  const { start, end, text } = line;
  const lineHeight = font.getSize() * 1.2;
  const top = height * TEXT_CENTER - ((text.length - 1) * lineHeight) / 2;
  const opacity = useDerivedValue(() => lineOpacity(time.get(), start, end));
  const transform = useDerivedValue(() => {
    const progress = Math.min(Math.max((time.get() - start) / (end - start), 0), 1);
    return [{ translateY: 8 - 12 * progress }];
  });

  return (
    <Group opacity={opacity} transform={transform}>
      {text.map((row, i) => (
        <Text
          key={row}
          text={row}
          font={font}
          x={(width - font.measureText(row).width) / 2}
          y={top + i * lineHeight + font.getSize() * 0.35}>
          <Sheen time={time} width={width} start={start} duration={end - start} />
        </Text>
      ))}
    </Group>
  );
}

function Brand({ font, time, width, height }: TextProps) {
  const opacity = useDerivedValue(() => brandOpacity(time.get()));
  const letters = [...BRAND];
  const widths = letters.map((letter) => font.getGlyphWidths(font.getGlyphIDs(letter))[0]);
  const total = widths.reduce((sum, w) => sum + w, 0) + BRAND_TRACKING * (letters.length - 1);
  const left = (width - total) / 2;

  return (
    <Group opacity={opacity}>
      {letters.map((letter, i) => (
        <Text
          key={letter}
          text={letter}
          font={font}
          x={left + widths.slice(0, i).reduce((sum, w) => sum + w + BRAND_TRACKING, 0)}
          y={height * TEXT_CENTER + font.getSize() * 0.35}>
          <Sheen time={time} width={width} start={BRAND_START} duration={2.4} />
        </Text>
      ))}
    </Group>
  );
}

/** A band of the river's colours that sweeps once across the ink. */
function Sheen({
  time,
  width,
  start,
  duration,
}: {
  time: SharedValue<number>;
  width: number;
  start: number;
  duration: number;
}) {
  const shift = useDerivedValue(() => {
    const progress = Math.min(Math.max((time.get() - start) / duration, 0), 1);
    return (progress * 2 - 1) * width;
  });
  const from = useDerivedValue(() => vec(shift.get(), 0));
  const to = useDerivedValue(() => vec(shift.get() + width, width * 0.25));
  return <LinearGradient start={from} end={to} colors={SHEEN} positions={SHEEN_STOPS} />;
}
