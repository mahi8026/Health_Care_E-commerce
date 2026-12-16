import { generatePageMetadata } from '@/utils/metadata';
import B2BRegisterPage from '@/views/B2BRegisterPage';

export const metadata = generatePageMetadata({
  title: 'B2B Registration',
  description: 'Apply for a B2B account. Selected reagent offers and account terms vary by product and eligibility and are confirmed individually.'
});

export default function B2BRegister() {
  return <B2BRegisterPage />;
}
