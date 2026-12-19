import { RouterProvider } from 'react-router-dom';
import AppProviders from '../context/AppProviders';
import { router } from './router';

/** Root component: global providers around the router. */
export default function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
