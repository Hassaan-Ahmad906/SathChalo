declare module '*.svg' {
  import type { FunctionComponent } from 'react';
  import type { SvgProps } from 'react-native-svg';

  const SvgAsset: FunctionComponent<SvgProps>;
  export default SvgAsset;
}
