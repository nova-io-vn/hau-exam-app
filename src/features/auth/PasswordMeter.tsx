import { Text, View } from 'react-native';
import { useThemeColors } from '@/src/theme/useThemeColors';
export const passwordHelp = "Từ 12 ký tự, ít nhất 8 ký tự khác nhau và 3 trong 4 nhóm chữ thường a–z, chữ hoa A–Z, số, ký hiệu. Tối đa 72 byte.";
export function passwordLevel(value = "") {
  const groups = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^\p{L}\p{N}\s]/u].filter(rule => rule.test(value)).length;
  const length = Array.from(value).length;
  if (!length) return 0;
  const bytes = Array.from(value).reduce((total, ch) => {
    const n = ch.codePointAt(0) || 0;
    return total + (n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4);
  }, 0);
  if (bytes > 72) return 1;
  if (length >= 12 && new Set(value).size >= 8 && groups >= 3) return 3;
  return length >= 8 && groups >= 2 ? 2 : 1;
}
export const strengthLabels = ["", "Yếu", "Trung bình", "Mạnh"];
export const strengthColors = ["#8492a6", "#d03838", "#bf7300", "#168354"];

export function PasswordMeter({value}: {value:string}) {
  const colors = useThemeColors();
  const level = passwordLevel(value);
  return <View style={{gap:6}}>
    <View style={{flexDirection:"row",gap:4}}>{[1,2,3].map(i => <View key={i} style={{flex:1,height:5,borderRadius:4,backgroundColor:i<=level?strengthColors[level]:colors.border}}/>)}</View>
    {level>0 && <Text style={{color:strengthColors[level]}}>Độ mạnh mật khẩu · {strengthLabels[level]}</Text>}
    <Text style={{color:colors.textSecondary,fontSize:13}}>{passwordHelp}</Text>
  </View>;
}
