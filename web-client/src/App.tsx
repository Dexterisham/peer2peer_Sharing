import React, { useState } from 'react';
import HomePage from './components/HomePage';
import HostPage from './components/HostPage';
import GuestPage from './components/GuestPage';

export type Page = 'home' | 'host' | 'guest';

function App() {
  const [page, setPage] = useState<Page>('home');
  const [tableId, setTableId] = useState('');

  const goToHostPage = (id: string) => {
    setTableId(id);
    setPage('host');
  };

  const goToGuestPage = (id: string) => {
    setTableId(id);
    setPage('guest');
  };

  const goToHomePage = () => {
    setTableId('');
    setPage('home');
  };

  const renderPage = () => {
    switch (page) {
      case 'host':
        return <HostPage tableId={tableId} onExit={goToHomePage} />;
      case 'guest':
        return <GuestPage tableId={tableId} onExit={goToHomePage} />;
      case 'home':
      default:
        return <HomePage goToHostPage={goToHostPage} goToGuestPage={goToGuestPage} />;
    }
  };

  return (
    <div className="container mt-4">
      <div className="text-center mb-4">
        <h1>P2P Shared Table</h1>
        <p className="lead">Create a private, real-time shared space for your files.</p>
      </div>
      {renderPage()}
    </div>
  );
}

export default App;