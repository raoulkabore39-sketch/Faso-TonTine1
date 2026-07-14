import { View, ViewProps } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

type Props = ViewProps & {
  type?: 'background' | 'surface' | 'card';
};

export function ThemedView({ type = 'background', style, ...props }: Props) {
  const { theme } = useTheme();
  const bg = type === 'background' ? theme.background : type === 'surface' ? theme.surface : theme.card;

  return <View style={[{ backgroundColor: bg }, style]} {...props} />;
}
