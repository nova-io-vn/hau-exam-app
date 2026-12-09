import { useAppTheme } from './ThemePreferenceProvider';
import { colors, darkColors } from './tokens';

export function createThemedStyles<Styles>(create: (palette: typeof colors | typeof darkColors) => Styles) {
  const styles = { light: create(colors), dark: create(darkColors) };

  return function useStyles() {
    return styles[useAppTheme().resolved];
  };
}
