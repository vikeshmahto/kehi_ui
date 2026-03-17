import ClientPage from './ClientPage';

export async function generateStaticParams() {
  return [{ formId: 'dummy' }]; 
}

export default function Page() {
  return <ClientPage />;
}
