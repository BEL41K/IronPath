import { ApolloProvider } from '@apollo/client/react';
import { setDefaultOptions } from 'date-fns';
import { ru } from 'date-fns/locale';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { AuthProvider } from '@/app/AuthProvider';
import { createApolloClient } from '@/lib/apollo';
import '@fontsource-variable/nunito';
import '@fontsource-variable/onest';
import './index.css';

setDefaultOptions({ locale: ru, weekStartsOn: 1 });

const client = createApolloClient();
const root = document.getElementById('root');
if (!root) throw new Error('#root element is missing in index.html');

createRoot(root).render(
  <StrictMode>
    <ApolloProvider client={client}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ApolloProvider>
  </StrictMode>,
);
