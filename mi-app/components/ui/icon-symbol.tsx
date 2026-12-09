// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolWeight, SymbolViewProps } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

type IconMapping = Partial<Record<SymbolViewProps['name'], ComponentProps<typeof MaterialIcons>['name']>>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * Equivalencias SF Symbols (iOS) -> Material Icons (Android y web).
 * Todo ícono que se use en la app tiene que estar aquí; si no, en Android sale vacío.
 * - Material Icons: https://icons.expo.fyi
 * - SF Symbols: app SF Symbols de Apple.
 */
const MAPPING = {
  calendar: 'calendar-today',
  'checkmark.circle.fill': 'check-circle',
  'list.bullet': 'format-list-bulleted',
  'bell.fill': 'notifications',
  'gearshape.fill': 'settings',
  'chevron.right': 'chevron-right',
} satisfies IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
