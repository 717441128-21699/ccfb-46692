// 模拟海图：SVG 绘制海区与船位（无地图 Key 依赖，Web/真机一致）
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { Colors, Radius } from '@/constants/theme';
import type { Filing, SeaZone } from '@/domain/types';

interface BoatDot {
  filing: Filing;
  lat: number;
  lng: number;
}

/** 把经纬度按所有海区的经纬度范围线性映射到 SVG 百分比坐标 */
function project(lat: number, lng: number, zones: SeaZone[]) {
  const lats = zones.map((z) => z.lat);
  const lngs = zones.map((z) => z.lng);
  const minLat = Math.min(...lats) - 0.12;
  const maxLat = Math.max(...lats) + 0.12;
  const minLng = Math.min(...lngs) - 0.15;
  const maxLng = Math.max(...lngs) + 0.15;
  const x = ((lng - minLng) / (maxLng - minLng)) * 92 + 4;
  const y = (1 - (lat - minLat) / (maxLat - minLat)) * 88 + 6;
  return { x, y };
}

export function SeaChart({
  zones,
  boats,
  height = 230,
  typhoonActive,
}: {
  zones: SeaZone[];
  boats: BoatDot[];
  height?: number;
  typhoonActive?: boolean;
}) {
  const projected = useMemo(
    () => boats.map((b) => ({ ...b, ...project(b.lat, b.lng, zones) })),
    [boats, zones],
  );

  return (
    <View style={[styles.wrap, { height }]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        {/* 海岸线 */}
        <Line x1="0" y1="92" x2="100" y2="88" stroke={Colors.seaDeep} strokeWidth="0.6" strokeDasharray="2 1.5" />
        {zones.map((z) => (
          <Circle
            key={z.id}
            cx={z.x}
            cy={z.y}
            r={z.r}
            fill={z.bannedInMoratorium ? Colors.banned : Colors.sea}
            fillOpacity={z.bannedInMoratorium ? 0.55 : 0.7}
            stroke={z.bannedInMoratorium ? Colors.danger : Colors.primary}
            strokeWidth={0.5}
            strokeDasharray={z.bannedInMoratorium ? '1.5 1' : undefined}
          />
        ))}
        {zones.map((z) => (
          <SvgText
            key={`t-${z.id}`}
            x={z.x}
            y={z.y + 1.2}
            fontSize={3.1}
            fontWeight="700"
            fill={z.bannedInMoratorium ? Colors.danger : Colors.primaryDark}
            textAnchor="middle"
          >
            {z.id}
          </SvgText>
        ))}
        {projected.map((b) => {
          const danger = b.filing.status === 'search_rescue' || b.filing.escalation !== 'normal';
          const color = b.filing.status === 'search_rescue'
            ? Colors.danger
            : typhoonActive
              ? Colors.danger
              : danger
                ? Colors.warning
                : Colors.success;
          return (
            <Circle key={b.filing.id} cx={b.x} cy={b.y} r={1.9} fill={color} stroke="#fff" strokeWidth={0.5} />
          );
        })}
      </Svg>
      <View style={styles.legend}>
        <LegendDot color={Colors.success} label="正常" />
        <LegendDot color={Colors.warning} label="超时" />
        <LegendDot color={Colors.danger} label="搜救/台风" />
      </View>
      <Text style={styles.coast}>陆岸</Text>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: '#f7fbfd',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  legend: {
    position: 'absolute',
    left: 8,
    top: 8,
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: Colors.textSub, fontWeight: '600' },
  coast: { position: 'absolute', right: 10, bottom: 6, fontSize: 11, color: Colors.textMuted, fontWeight: '700' },
});
