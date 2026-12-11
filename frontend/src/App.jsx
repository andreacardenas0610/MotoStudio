import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { EditorProvider } from './context/EditorContext';
import { router } from './routes/AppRouter';
import { FullPageSpinner } from './components/Spinner';

export default function App() {
  return (
    <AuthProvider>
      <EditorProvider>
        <RouterProvider router={router} fallbackElement={<FullPageSpinner />} />
      </EditorProvider>
    </AuthProvider>
  );
}
