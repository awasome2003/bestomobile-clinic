/**
 * PositionSilhouette — SVG head silhouette overlay for each scan position (Mobile).
 * Uses react-native-svg. Shows a breathing animation with Animated API.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Ellipse, Path, Rect, Text as SvgText } from 'react-native-svg';

interface Props {
  position: 'left' | 'front' | 'right' | 'tongue';
  size?: number;
}

function LeftSvg({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Ellipse cx={110} cy={85} rx={50} ry={60} fill="white" fillOpacity={0.08} stroke="white" strokeOpacity={0.2} strokeWidth={1.5} />
      <Path d="M 85 130 Q 95 155 120 150 Q 135 148 140 135" stroke="white" strokeOpacity={0.2} strokeWidth={1.5} fill="none" />
      <Ellipse cx={130} cy={120} rx={22} ry={14} fill="none" stroke="#00e5ff" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 3" />
      <Rect x={115} y={116} width={4} height={8} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={121} y={115} width={4} height={9} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={127} y={115} width={4} height={9} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={133} y={116} width={4} height={8} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={139} y={117} width={4} height={7} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Path d="M 45 85 L 30 85 M 30 85 L 38 78 M 30 85 L 38 92" stroke="#00e5ff" strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" />
      <SvgText x={100} y={185} textAnchor="middle" fill="white" fillOpacity={0.5} fontSize={12} fontWeight="500">Turn head right</SvgText>
    </Svg>
  );
}

function FrontSvg({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Ellipse cx={100} cy={80} rx={45} ry={55} fill="white" fillOpacity={0.08} stroke="white" strokeOpacity={0.2} strokeWidth={1.5} />
      <Path d="M 65 110 Q 80 150 100 155 Q 120 150 135 110" stroke="white" strokeOpacity={0.2} strokeWidth={1.5} fill="none" />
      <Ellipse cx={100} cy={120} rx={25} ry={14} fill="none" stroke="#00e5ff" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 3" />
      <Rect x={80} y={116} width={4} height={8} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={86} y={115} width={4} height={9} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={92} y={114} width={5} height={10} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={99} y={114} width={5} height={10} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={106} y={115} width={4} height={9} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={112} y={116} width={4} height={8} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <SvgText x={100} y={185} textAnchor="middle" fill="white" fillOpacity={0.5} fontSize={12} fontWeight="500">Face camera directly</SvgText>
    </Svg>
  );
}

function RightSvg({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Ellipse cx={90} cy={85} rx={50} ry={60} fill="white" fillOpacity={0.08} stroke="white" strokeOpacity={0.2} strokeWidth={1.5} />
      <Path d="M 115 130 Q 105 155 80 150 Q 65 148 60 135" stroke="white" strokeOpacity={0.2} strokeWidth={1.5} fill="none" />
      <Ellipse cx={70} cy={120} rx={22} ry={14} fill="none" stroke="#00e5ff" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 3" />
      <Rect x={55} y={117} width={4} height={7} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={61} y={116} width={4} height={8} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={67} y={115} width={4} height={9} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={73} y={115} width={4} height={9} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Rect x={79} y={116} width={4} height={8} rx={1} fill="#00e5ff" fillOpacity={0.3} />
      <Path d="M 155 85 L 170 85 M 170 85 L 162 78 M 170 85 L 162 92" stroke="#00e5ff" strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" />
      <SvgText x={100} y={185} textAnchor="middle" fill="white" fillOpacity={0.5} fontSize={12} fontWeight="500">Turn head left</SvgText>
    </Svg>
  );
}

function TongueSvg({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      {/* Head outline */}
      <Ellipse cx={100} cy={75} rx={45} ry={55} fill="white" fillOpacity={0.08} stroke="white" strokeOpacity={0.2} strokeWidth={1.5} />
      {/* Open mouth */}
      <Ellipse cx={100} cy={125} rx={22} ry={16} fill="none" stroke="#00e5ff" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 3" />
      {/* Tongue protruding */}
      <Path d="M 85 130 Q 85 165 100 170 Q 115 165 115 130" fill="#ff6b9d" fillOpacity={0.3} stroke="#ff6b9d" strokeOpacity={0.6} strokeWidth={1.5} />
      {/* Tongue center line */}
      <Path d="M 100 132 L 100 160" stroke="#ff6b9d" strokeOpacity={0.3} strokeWidth={1} />
      <SvgText x={100} y={192} textAnchor="middle" fill="white" fillOpacity={0.5} fontSize={12} fontWeight="500">Stick tongue out</SvgText>
    </Svg>
  );
}

const SVGS = { left: LeftSvg, front: FrontSvg, right: RightSvg, tongue: TongueSvg };

export default function PositionSilhouette({ position = 'front', size = 180 }: Props) {
  const breathAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(breathAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [breathAnim]);

  const translateY = breathAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });

  const Component = SVGS[position] || FrontSvg;

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY }] }]} pointerEvents="none">
      <Component size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
