import { getLandingProps } from '../../../components/landing/landing-props';
import PrototypeClient from './PrototypeClient';

export default function HeroCtaPrototypePage() {
  const landingProps = getLandingProps();

  return <PrototypeClient isPrototypePreview={true} {...landingProps} />;
}
