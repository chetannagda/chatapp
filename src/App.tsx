/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { P2PChatProvider, useP2PChat } from './context/P2PChatContext';
import LandingScreen from './components/LandingScreen';
import WaitingScreen from './components/WaitingScreen';
import StatusScreens from './components/StatusScreens';
import Dashboard from './components/Dashboard';

function ChatRouter() {
  const { connectionStatus } = useP2PChat();

  switch (connectionStatus) {
    case 'idle':
    case 'linking':
      return <LandingScreen />;
    case 'waiting':
      return <WaitingScreen />;
    case 'ready':
      return <Dashboard />;
    case 'rejected':
    case 'kicked':
    case 'ended':
    case 'error':
      return <StatusScreens />;
    default:
      return <LandingScreen />;
  }
}

export default function App() {
  return (
    <P2PChatProvider>
      <ChatRouter />
    </P2PChatProvider>
  );
}

