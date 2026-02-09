
import { redirect } from 'next/navigation';

export default function LinkRedirectPage({ params }: { params: { shortCode: string } }) {
  // Use the backend URL from env, or default to backend port 3000
  // If NEXT_PUBLIC_API_URL is set (e.g. ngrok), use that.
  // If not, use localhost:3000
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  // Construct the backend redirect URL
  const destination = `${apiUrl}/l/${params.shortCode}`;

  // Perform the redirect (307 Temporary Redirect by default for server components)
  redirect(destination);
}
