import { getLandingProps } from '../components/landing/landing-props';
import { StructuredData } from '../components/landing/StructuredData';
import PrototypeClient from './prototype/hero-cta/PrototypeClient';

export default function HomePage() {
  const landingProps = getLandingProps();

  return (
    <>
      <StructuredData includePlanOffer={true} />
      <PrototypeClient isPrototypePreview={false} {...landingProps} />
    </>
  );
}
