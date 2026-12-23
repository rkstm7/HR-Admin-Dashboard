import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Unauthorized() {
  const navigate = useNavigate();
  const { user }  = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <div className="rounded-2xl border border-red-100 bg-white p-10 shadow-sm max-w-md w-full">
        <div className="flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-4xl">
            🔒
          </div>
        </div>
        <h1 className="mt-5 text-2xl font-bold text-gray-900">Access Denied</h1>
        <p className="mt-2 text-gray-500">
          Your role <span className="font-semibold capitalize">({user?.role?.replace('_', ' ')})</span> does not have permission to view this page.
        </p>
        <p className="mt-1 text-sm text-gray-400">Contact your administrator if you need access.</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="mt-6 w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
