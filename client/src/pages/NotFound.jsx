import { Link } from 'react-router';

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="font-score text-4xl font-bold">Page not found</h1>
      <Link to="/" className="btn-primary mt-4">Go to the home page</Link>
    </div>
  );
}
